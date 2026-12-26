using System.Net;
using System.Net.Http.Headers;
using System.Text.Json;
using MediaBrowser.Common.Net;
using Microsoft.Extensions.Logging;

namespace Jellyfin.Plugin.Blackfrost.Theme;

/// <summary>
/// Reads the theme from the main branch of its repository. The branch is first resolved to a commit, and every
/// file is read at that commit: a push in the middle of a download cannot mix two versions.
/// </summary>
public sealed class ThemeUpdater
{
    /// <summary>The repository.</summary>
    public const string Repository = "matv-studio/Blackfrost";

    private const int MaxFile = 4 * 1024 * 1024;

    // tests only: a server that answers like GitHub
    private static readonly string? TestSource = Environment.GetEnvironmentVariable("BLACKFROST_SOURCE");

    private readonly IHttpClientFactory _http;
    private readonly ThemeStore _store;
    private readonly ILogger<ThemeUpdater> _logger;
    private readonly SemaphoreSlim _one = new(1, 1);

    /// <summary>
    /// Initializes a new instance of the <see cref="ThemeUpdater"/> class.
    /// </summary>
    /// <param name="http">HTTP client factory.</param>
    /// <param name="store">Theme store.</param>
    /// <param name="logger">Logger.</param>
    public ThemeUpdater(IHttpClientFactory http, ThemeStore store, ILogger<ThemeUpdater> logger)
    {
        _http = http;
        _store = store;
        _logger = logger;
    }

    /// <summary>Gets the newest version seen on the repository.</summary>
    public string? Latest { get; private set; }

    /// <summary>Gets when the repository was last read.</summary>
    public DateTime? Checked { get; private set; }

    /// <summary>Gets the last problem: "network", "missing", "plugin", "invalid", or null.</summary>
    public string? Problem { get; private set; }

    /// <summary>
    /// Reads the version on the repository, and installs it when asked and newer than the one in use.
    /// </summary>
    /// <param name="install">Whether to install.</param>
    /// <param name="nightly">Whether nobody asked: a version the administrator went back from is left alone.</param>
    /// <param name="ct">Cancellation token.</param>
    /// <returns>A task.</returns>
    public async Task RunAsync(bool install, bool nightly, CancellationToken ct)
    {
        await _one.WaitAsync(ct).ConfigureAwait(false);
        try
        {
            var client = _http.CreateClient(NamedClient.Default);
            var commit = (await GetAsync(client, TestSource is null ? $"https://api.github.com/repos/{Repository}/commits/main" : TestSource + "/commit", "application/vnd.github.sha", 200, ct).ConfigureAwait(false)).AsText().Trim();
            if (commit.Length is < 7 or > 64 || !commit.All(char.IsAsciiHexDigit))
            {
                throw new InvalidDataException("Unexpected commit id");
            }

            var root = TestSource is null ? $"https://raw.githubusercontent.com/{Repository}/{commit}/theme/" : $"{TestSource}/{commit}/theme/";
            var manifest = JsonSerializer.Deserialize<ThemeManifest>(await GetAsync(client, root + "theme.json", null, 65536, ct).ConfigureAwait(false)) ?? throw new InvalidDataException("Empty theme.json");
            Latest = manifest.Version;
            Checked = DateTime.UtcNow;
            ThemeStore.Check(manifest);
            Problem = null;

            var cfg = Plugin.Instance!.Configuration;
            if (!install || ThemeStore.Compare(manifest.Version, _store.Current().Manifest.Version) <= 0 || (nightly && ThemeStore.Compare(manifest.Version, cfg.HeldVersion) <= 0))
            {
                return;
            }

            var files = new Dictionary<string, byte[]>(StringComparer.Ordinal);
            foreach (var name in manifest.Files.Keys)
            {
                files[name] = await GetAsync(client, root + name, null, MaxFile, ct).ConfigureAwait(false);
            }

            var theme = _store.Install(manifest, files);
            cfg.ThemeId = theme.Id;
            cfg.HeldVersion = string.Empty;
            Plugin.Instance.SaveConfiguration();
            _logger.LogInformation("Blackfrost: theme {Version} installed (commit {Commit})", manifest.Version, commit[..7]);
        }
        catch (Exception e) when (e is HttpRequestException or TaskCanceledException or InvalidDataException or JsonException or NotSupportedException or IOException)
        {
            ct.ThrowIfCancellationRequested();
            Problem = e switch
            {
                HttpRequestException { StatusCode: HttpStatusCode.NotFound } => "missing",
                NotSupportedException => "plugin",
                InvalidDataException or JsonException => "invalid",
                _ => "network",
            };
            _logger.LogWarning("Blackfrost: theme not updated ({Problem}): {Message}", Problem, e.Message);
        }
        finally
        {
            _one.Release();
        }
    }

    private static async Task<byte[]> GetAsync(HttpClient client, string url, string? accept, int max, CancellationToken ct)
    {
        using var req = new HttpRequestMessage(HttpMethod.Get, url);
        if (accept is not null)
        {
            req.Headers.Accept.Clear();
            req.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue(accept));
        }

        using var limit = CancellationTokenSource.CreateLinkedTokenSource(ct);
        limit.CancelAfter(TimeSpan.FromSeconds(30));
        using var res = await client.SendAsync(req, HttpCompletionOption.ResponseHeadersRead, limit.Token).ConfigureAwait(false);
        res.EnsureSuccessStatusCode();
        using var body = await res.Content.ReadAsStreamAsync(limit.Token).ConfigureAwait(false);
        using var ms = new MemoryStream();
        var buf = new byte[81920];
        int n;
        while ((n = await body.ReadAsync(buf, limit.Token).ConfigureAwait(false)) > 0)
        {
            ms.Write(buf, 0, n);
            if (ms.Length > max)
            {
                throw new InvalidDataException("Too large: " + url);
            }
        }

        return ms.ToArray();
    }
}

/// <summary>
/// Small helper.
/// </summary>
internal static class Bytes
{
    /// <summary>UTF-8 text.</summary>
    /// <param name="b">Bytes.</param>
    /// <returns>The text.</returns>
    public static string AsText(this byte[] b) => System.Text.Encoding.UTF8.GetString(b);
}
