using System.Collections.Concurrent;
using System.Reflection;
using System.Security.Cryptography;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Text.RegularExpressions;
using Microsoft.Extensions.Logging;

namespace Jellyfin.Plugin.Blackfrost.Theme;

/// <summary>
/// theme.json: what a theme package holds.
/// </summary>
public sealed class ThemeManifest
{
    /// <summary>Gets or sets the theme's version.</summary>
    [JsonPropertyName("version")]
    public string Version { get; set; } = "0.0.0";

    /// <summary>Gets or sets its date (yyyy-MM-dd).</summary>
    [JsonPropertyName("date")]
    public string Date { get; set; } = string.Empty;

    /// <summary>Gets or sets the oldest plugin that can serve it.</summary>
    [JsonPropertyName("minPlugin")]
    public string MinPlugin { get; set; } = "1.0.0.0";

    /// <summary>Gets or sets the files, with the SHA-256 of each.</summary>
    [JsonPropertyName("files")]
    public Dictionary<string, string> Files { get; set; } = new(StringComparer.Ordinal);
}

/// <summary>
/// An installed theme.
/// </summary>
/// <param name="Id">Folder name: version and content hash.</param>
/// <param name="Manifest">Its manifest.</param>
public sealed record InstalledTheme(string Id, ThemeManifest Manifest);

/// <summary>
/// The themes kept on this server (plugin data folder, "themes"), one folder per version, and the one in use.
/// A theme enters only whole and with every checksum right; the one built in the plugin is always there.
/// </summary>
public sealed partial class ThemeStore
{
    private const int Kept = 5;
    private static readonly string[] Required = ["blackfrost-boot.js", "blackfrost.css", "blackfrost.js", "settings.js"];
    private readonly ConcurrentDictionary<string, byte[]> _cache = new(StringComparer.Ordinal);
    private readonly ILogger<ThemeStore> _logger;
    private readonly Lock _io = new();
    private List<InstalledTheme>? _list;
    private string _builtIn = string.Empty;

    /// <summary>
    /// Initializes a new instance of the <see cref="ThemeStore"/> class.
    /// </summary>
    /// <param name="logger">Logger.</param>
    public ThemeStore(ILogger<ThemeStore> logger)
    {
        _logger = logger;
    }

    private static string Root => Path.Combine(Plugin.Instance?.DataFolderPath ?? Path.GetTempPath(), "themes");

    /// <summary>
    /// The installed themes, newest first.
    /// </summary>
    /// <returns>The themes.</returns>
    public IReadOnlyList<InstalledTheme> List()
    {
        lock (_io)
        {
            return Load().ToArray();
        }
    }

    /// <summary>
    /// The theme in use: the one chosen, or the built-in one when none is or when the plugin brought a newer one.
    /// </summary>
    /// <returns>The theme.</returns>
    public InstalledTheme Current()
    {
        lock (_io)
        {
            var list = Load();
            var id = Plugin.Instance?.Configuration.ThemeId;
            return list.Find(t => t.Id == id) ?? list.Find(t => t.Id == _builtIn) ?? list[0];
        }
    }

    /// <summary>
    /// A file of an installed theme.
    /// </summary>
    /// <param name="id">Theme id.</param>
    /// <param name="name">File name.</param>
    /// <returns>Its bytes, or null.</returns>
    public byte[]? File(string id, string name)
    {
        InstalledTheme? theme;
        lock (_io)
        {
            theme = Load().Find(t => t.Id == id);
        }

        // only names the manifest lists: nothing of the request reaches the disk
        if (theme is null || !theme.Manifest.Files.ContainsKey(name))
        {
            return null;
        }

        return _cache.GetOrAdd(id + "/" + name, _ => System.IO.File.ReadAllBytes(Path.Combine(Root, theme.Id, name)));
    }

    /// <summary>
    /// Checks a package and keeps it.
    /// </summary>
    /// <param name="manifest">Its manifest.</param>
    /// <param name="files">Its files.</param>
    /// <returns>The installed theme.</returns>
    public InstalledTheme Install(ThemeManifest manifest, IReadOnlyDictionary<string, byte[]> files)
    {
        Check(manifest);
        foreach (var (name, sha) in manifest.Files)
        {
            if (!files.TryGetValue(name, out var bytes) || !string.Equals(Hash(bytes), sha, StringComparison.OrdinalIgnoreCase))
            {
                throw new InvalidDataException("Checksum mismatch: " + name);
            }
        }

        var id = IdOf(manifest);
        lock (_io)
        {
            var list = Load();
            var known = list.Find(t => t.Id == id);
            if (known is not null)
            {
                return known;
            }

            var theme = Write(id, manifest, files);
            list.Add(theme);
            Sort(list);
            Prune(list, id);
            return theme;
        }
    }

    /// <summary>
    /// Compares two versions ("1.2.0"); text that is no version is the oldest.
    /// </summary>
    /// <param name="a">A version.</param>
    /// <param name="b">Another.</param>
    /// <returns>Their order.</returns>
    public static int Compare(string? a, string? b)
        => (Version.TryParse(a, out var x) ? x : new Version(0, 0)).CompareTo(Version.TryParse(b, out var y) ? y : new Version(0, 0));

    /// <summary>
    /// Refuses a manifest with a missing file, a name that is not a plain file name or a plugin too old for it.
    /// </summary>
    /// <param name="m">The manifest.</param>
    public static void Check(ThemeManifest m)
    {
        if (!VersionText().IsMatch(m.Version) || m.Files.Count is 0 or > 40 || !Required.All(m.Files.ContainsKey) || !m.Files.Keys.All(n => FileName().IsMatch(n)))
        {
            throw new InvalidDataException("Not a Blackfrost theme");
        }

        if (Compare(m.MinPlugin, Plugin.Instance?.Version.ToString()) > 0)
        {
            throw new NotSupportedException(m.MinPlugin);
        }
    }

    private static string IdOf(ThemeManifest m)
        => m.Version + "-" + Hash(System.Text.Encoding.UTF8.GetBytes(string.Join('\n', m.Files.OrderBy(f => f.Key, StringComparer.Ordinal).Select(f => f.Key + ":" + f.Value.ToLowerInvariant()))))[..8];

    private static string Hash(byte[] b) => Convert.ToHexStringLower(SHA256.HashData(b));

    private static void Sort(List<InstalledTheme> l) => l.Sort((a, b) => Compare(b.Manifest.Version, a.Manifest.Version));

    private static InstalledTheme Write(string id, ThemeManifest manifest, IReadOnlyDictionary<string, byte[]> files)
    {
        // written beside, then moved: a half-written theme is never seen
        var tmp = Path.Combine(Root, "." + id);
        var dir = Path.Combine(Root, id);
        if (Directory.Exists(tmp))
        {
            Directory.Delete(tmp, true);
        }

        Directory.CreateDirectory(tmp);
        foreach (var name in manifest.Files.Keys)
        {
            System.IO.File.WriteAllBytes(Path.Combine(tmp, name), files[name]);
        }

        System.IO.File.WriteAllText(Path.Combine(tmp, "theme.json"), JsonSerializer.Serialize(manifest));
        if (Directory.Exists(dir))
        {
            Directory.Delete(dir, true);
        }

        Directory.Move(tmp, dir);
        return new InstalledTheme(id, manifest);
    }

    private void Prune(List<InstalledTheme> list, string justIn)
    {
        var used = Plugin.Instance?.Configuration.ThemeId;
        foreach (var old in list.Where(t => t.Id != justIn && t.Id != used && t.Id != _builtIn).Skip(Kept - 2).ToArray())
        {
            try
            {
                Directory.Delete(Path.Combine(Root, old.Id), true);
                list.Remove(old);
            }
            catch (IOException e)
            {
                _logger.LogWarning(e, "Blackfrost: old theme {Id} not removed", old.Id);
            }
        }
    }

    private List<InstalledTheme> Load()
    {
        if (_list is not null)
        {
            return _list;
        }

        var list = new List<InstalledTheme>();
        Directory.CreateDirectory(Root);
        foreach (var dir in Directory.EnumerateDirectories(Root))
        {
            try
            {
                var m = JsonSerializer.Deserialize<ThemeManifest>(System.IO.File.ReadAllText(Path.Combine(dir, "theme.json")));
                if (m is not null && IdOf(m) == Path.GetFileName(dir) && m.Files.Keys.All(f => System.IO.File.Exists(Path.Combine(dir, f))))
                {
                    list.Add(new InstalledTheme(Path.GetFileName(dir), m));
                }
            }
            catch (Exception e) when (e is IOException or JsonException or UnauthorizedAccessException)
            {
                _logger.LogWarning(e, "Blackfrost: theme folder {Dir} skipped", dir);
            }
        }

        var (manifest, files) = BuiltIn();
        _builtIn = IdOf(manifest);
        if (list.TrueForAll(t => t.Id != _builtIn))
        {
            list.Add(Write(_builtIn, manifest, files));
        }

        Sort(list);

        // a plugin update that brings a newer theme than the one in use: use it
        var cfg = Plugin.Instance?.Configuration;
        var current = list.Find(t => t.Id == cfg?.ThemeId);
        if (cfg is not null && cfg.ThemeId.Length > 0 && Compare(manifest.Version, current?.Manifest.Version) > 0 && Compare(manifest.Version, cfg.HeldVersion) > 0)
        {
            cfg.ThemeId = string.Empty;
            Plugin.Instance!.SaveConfiguration();
        }

        return _list = list;
    }

    private static (ThemeManifest Manifest, Dictionary<string, byte[]> Files) BuiltIn()
    {
        var asm = Assembly.GetExecutingAssembly();
        byte[] Read(string n)
        {
            using var s = asm.GetManifestResourceStream("theme/" + n) ?? throw new InvalidOperationException("Built-in theme file missing: " + n);
            using var ms = new MemoryStream();
            s.CopyTo(ms);
            return ms.ToArray();
        }

        var m = JsonSerializer.Deserialize<ThemeManifest>(Read("theme.json"))!;
        return (m, m.Files.Keys.ToDictionary(n => n, Read, StringComparer.Ordinal));
    }

    [GeneratedRegex(@"^[a-z0-9][a-z0-9-]{0,60}\.(css|js|svg|png|webp|woff2)$")]
    private static partial Regex FileName();

    [GeneratedRegex(@"^\d{1,4}\.\d{1,4}\.\d{1,4}$")]
    private static partial Regex VersionText();
}
