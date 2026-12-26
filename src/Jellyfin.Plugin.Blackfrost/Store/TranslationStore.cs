using System.Collections.Concurrent;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.Extensions.Logging;

namespace Jellyfin.Plugin.Blackfrost.Store;

/// <summary>
/// One item in one language: what TMDb gave, and the item's refresh date it was fetched for.
/// </summary>
public sealed class Translation
{
    /// <summary>Gets or sets the translated title (null: none, keep the library's).</summary>
    [JsonPropertyName("n")]
    public string? Name { get; set; }

    /// <summary>Gets or sets the translated summary (null: none, keep the library's).</summary>
    [JsonPropertyName("o")]
    public string? Overview { get; set; }

    /// <summary>Gets or sets the item's DateLastRefreshed (ticks) when this was fetched.</summary>
    [JsonPropertyName("r")]
    public long Refreshed { get; set; }

    /// <summary>Gets or sets when this was fetched (UTC ticks).</summary>
    [JsonPropertyName("f")]
    public long Fetched { get; set; }
}

/// <summary>
/// The translations, all in memory (a few MB) for the response filter, saved as one JSON file per language
/// in the configured folder (empty: the plugin's data folder). When that folder cannot be
/// used — its volume is not mounted, or the server may not write there — the plugin's data folder is used,
/// and the configured folder again as soon as it can be written.
/// </summary>
public sealed class TranslationStore
{
    private static readonly JsonSerializerOptions Json = new() { WriteIndented = false };
    private readonly ConcurrentDictionary<string, ConcurrentDictionary<Guid, Translation>> _langs = new(StringComparer.Ordinal);
    private readonly ConcurrentDictionary<string, bool> _dirty = new(StringComparer.Ordinal);
    private readonly ILogger<TranslationStore> _logger;
    private readonly object _io = new();
    private bool _loaded;

    /// <summary>
    /// Initializes a new instance of the <see cref="TranslationStore"/> class.
    /// </summary>
    /// <param name="logger">Logger.</param>
    public TranslationStore(ILogger<TranslationStore> logger)
    {
        _logger = logger;
    }

    /// <summary>Gets the folder last written or read.</summary>
    public string ActivePath { get; private set; } = string.Empty;

    /// <summary>Gets a value indicating whether the configured folder is in use (false: fallback folder).</summary>
    public bool UsingConfiguredPath { get; private set; }

    /// <summary>Gets the last storage problem, if any.</summary>
    public string? LastError { get; private set; }

    /// <summary>
    /// Gets a translation.
    /// </summary>
    /// <param name="lang">Two-letter code.</param>
    /// <param name="id">Item id.</param>
    /// <returns>The translation, or null.</returns>
    public Translation? Get(string lang, Guid id)
    {
        EnsureLoaded();
        return _langs.TryGetValue(lang, out var d) && d.TryGetValue(id, out var t) ? t : null;
    }

    /// <summary>
    /// Gets a value indicating whether a language has any translation.
    /// </summary>
    /// <param name="lang">Two-letter code.</param>
    /// <returns>True when the store holds that language.</returns>
    public bool Has(string lang)
    {
        EnsureLoaded();
        return _langs.TryGetValue(lang, out var d) && !d.IsEmpty;
    }

    /// <summary>
    /// Every language held, with its number of items.
    /// </summary>
    /// <returns>Language → count.</returns>
    public IReadOnlyDictionary<string, int> Counts()
    {
        EnsureLoaded();
        return _langs.ToDictionary(p => p.Key, p => p.Value.Count(t => t.Value.Name is not null || t.Value.Overview is not null), StringComparer.Ordinal);
    }

    /// <summary>
    /// The ids held in a language.
    /// </summary>
    /// <param name="lang">Two-letter code.</param>
    /// <returns>A copy of the ids.</returns>
    public Guid[] Ids(string lang)
    {
        EnsureLoaded();
        return _langs.TryGetValue(lang, out var d) ? d.Keys.ToArray() : [];
    }

    /// <summary>
    /// Every language's translation of an item.
    /// </summary>
    /// <param name="id">Item id.</param>
    /// <returns>The translations.</returns>
    public IEnumerable<Translation> AllFor(Guid id)
    {
        EnsureLoaded();
        foreach (var d in _langs.Values)
        {
            if (d.TryGetValue(id, out var t))
            {
                yield return t;
            }
        }
    }

    /// <summary>
    /// Stores a translation (saved by <see cref="Save"/>).
    /// </summary>
    /// <param name="lang">Two-letter code.</param>
    /// <param name="id">Item id.</param>
    /// <param name="t">The translation.</param>
    public void Set(string lang, Guid id, Translation t)
    {
        EnsureLoaded();
        _langs.GetOrAdd(lang, _ => new ConcurrentDictionary<Guid, Translation>())[id] = t;
        _dirty[lang] = true;
    }

    /// <summary>
    /// Forgets an item (removed from the library).
    /// </summary>
    /// <param name="id">Item id.</param>
    public void Remove(Guid id)
    {
        EnsureLoaded();
        foreach (var p in _langs)
        {
            if (p.Value.TryRemove(id, out _))
            {
                _dirty[p.Key] = true;
            }
        }
    }

    /// <summary>
    /// Writes the languages that changed. Each file is written next to itself then moved over the old one,
    /// so a crash never leaves half a file.
    /// </summary>
    public void Save()
    {
        lock (_io)
        {
            var changed = _dirty.Keys.ToArray();
            if (changed.Length == 0)
            {
                return;
            }

            var dir = PickFolder(forWrite: true);
            if (dir is null)
            {
                return;
            }

            foreach (var lang in changed)
            {
                if (!_langs.TryGetValue(lang, out var d))
                {
                    continue;
                }

                try
                {
                    var file = Path.Combine(dir, lang + ".json");
                    var tmp = file + ".tmp";
                    var snapshot = d.ToDictionary(p => p.Key.ToString("N"), p => p.Value, StringComparer.Ordinal);
                    File.WriteAllText(tmp, JsonSerializer.Serialize(new StoreFile { Version = 1, Language = lang, Items = snapshot }, Json));
                    File.Move(tmp, file, overwrite: true);
                    _dirty.TryRemove(lang, out _);
                }
                catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
                {
                    LastError = ex.Message;
                    _logger.LogWarning(ex, "Blackfrost: could not write {Lang}.json in {Dir}", lang, dir);
                }
            }
        }
    }

    /// <summary>
    /// Reads the files again (after the folder changed in the settings).
    /// </summary>
    public void Reload()
    {
        lock (_io)
        {
            _loaded = false;
            _langs.Clear();
            _dirty.Clear();
            EnsureLoaded();
        }
    }

    private void EnsureLoaded()
    {
        if (_loaded)
        {
            return;
        }

        lock (_io)
        {
            if (_loaded)
            {
                return;
            }

            _loaded = true;
            var dir = PickFolder(forWrite: false);
            if (dir is null)
            {
                return;
            }

            foreach (var file in Directory.EnumerateFiles(dir, "*.json"))
            {
                try
                {
                    var data = JsonSerializer.Deserialize<StoreFile>(File.ReadAllText(file), Json);
                    if (data?.Items is null || string.IsNullOrEmpty(data.Language))
                    {
                        continue;
                    }

                    var d = _langs.GetOrAdd(data.Language, _ => new ConcurrentDictionary<Guid, Translation>());
                    foreach (var p in data.Items)
                    {
                        if (Guid.TryParseExact(p.Key, "N", out var id))
                        {
                            d[id] = p.Value;
                        }
                    }
                }
                catch (Exception ex) when (ex is IOException or JsonException or UnauthorizedAccessException)
                {
                    LastError = ex.Message;
                    _logger.LogWarning(ex, "Blackfrost: could not read {File}", file);
                }
            }

            _logger.LogInformation("Blackfrost: {Count} translations read from {Dir}", _langs.Values.Sum(d => d.Count), dir);
        }
    }

    /// <summary>
    /// The configured folder when its volume is there and it can be written; otherwise the fallback.
    /// Reading prefers the configured folder when it holds files, else the fallback.
    /// </summary>
    private string? PickFolder(bool forWrite)
    {
        var fallback = Path.Combine(Plugin.Instance?.DataFolderPath ?? Path.GetTempPath(), "translations");
        var configured = Plugin.Instance?.Configuration.StoragePath?.Trim();
        if (!string.IsNullOrEmpty(configured) && Usable(configured, forWrite))
        {
            if (forWrite || Directory.EnumerateFiles(configured, "*.json").Any() || !Directory.Exists(fallback) || !Directory.EnumerateFiles(fallback, "*.json").Any())
            {
                ActivePath = configured;
                UsingConfiguredPath = true;
                return configured;
            }
        }

        try
        {
            Directory.CreateDirectory(fallback);
            ActivePath = fallback;
            UsingConfiguredPath = false;
            return fallback;
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            LastError = ex.Message;
            _logger.LogError(ex, "Blackfrost: no folder to keep translations in");
            return null;
        }
    }

    private bool Usable(string dir, bool forWrite)
    {
        try
        {
            if (!MountedVolume(dir))
            {
                LastError = "Volume non monté : " + dir;
                return false;
            }

            if (!forWrite)
            {
                return Directory.Exists(dir);
            }

            Directory.CreateDirectory(dir);
            var probe = Path.Combine(dir, ".write-test");
            File.WriteAllText(probe, "ok");
            File.Delete(probe);
            return true;
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            LastError = ex.Message;
            return false;
        }
    }

    /// <summary>
    /// On Linux, a folder under /media or /mnt must sit on its own mounted volume: when the disk is not
    /// mounted, its empty mount point belongs to the system disk and nothing should be written there.
    /// </summary>
    private static bool MountedVolume(string dir)
    {
        if (!OperatingSystem.IsLinux() || !File.Exists("/proc/mounts"))
        {
            return true;
        }

        var full = Path.GetFullPath(dir);
        if (!full.StartsWith("/media/", StringComparison.Ordinal) && !full.StartsWith("/mnt/", StringComparison.Ordinal))
        {
            return true;
        }

        var best = "/";
        foreach (var line in File.ReadLines("/proc/mounts"))
        {
            var parts = line.Split(' ');
            if (parts.Length < 2)
            {
                continue;
            }

            var mp = parts[1].Replace("\\040", " ", StringComparison.Ordinal);
            if ((full == mp || full.StartsWith(mp.TrimEnd('/') + "/", StringComparison.Ordinal)) && mp.Length > best.Length)
            {
                best = mp;
            }
        }

        return best != "/";
    }

    private sealed class StoreFile
    {
        [JsonPropertyName("version")]
        public int Version { get; set; }

        [JsonPropertyName("language")]
        public string Language { get; set; } = string.Empty;

        [JsonPropertyName("items")]
        public Dictionary<string, Translation>? Items { get; set; }
    }
}
