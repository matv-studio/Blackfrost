using System.ComponentModel.DataAnnotations;
using System.Text;
using System.Text.Json;
using Jellyfin.Plugin.Blackfrost.Theme;
using MediaBrowser.Common.Api;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace Jellyfin.Plugin.Blackfrost.Api;

/// <summary>
/// Serves the theme, its settings and its updates.
/// </summary>
[ApiController]
[Route("Blackfrost")]
public class ThemeController : ControllerBase
{
    private const int MaxLogo = 512 * 1024;
    private readonly ThemeStore _store;
    private readonly ThemeUpdater _updater;

    /// <summary>
    /// Initializes a new instance of the <see cref="ThemeController"/> class.
    /// </summary>
    /// <param name="store">Theme store.</param>
    /// <param name="updater">Theme updater.</param>
    public ThemeController(ThemeStore store, ThemeUpdater updater)
    {
        _store = store;
        _updater = updater;
    }

    private static string LogoPath => Path.Combine(Plugin.Instance!.DataFolderPath, "logo");

    /// <summary>
    /// The loader, with the settings in front (public: the sign-in page has the theme too).
    /// </summary>
    /// <returns>The script.</returns>
    [HttpGet("boot.js")]
    [AllowAnonymous]
    public ActionResult Boot()
    {
        var cfg = Plugin.Instance!.Configuration;
        var theme = _store.Current();
        Response.Headers.CacheControl = "no-store, private";
        if (cfg.Mode is not ("me" or "all"))
        {
            return Content("/* Blackfrost: off */", "text/javascript", Encoding.UTF8);
        }

        // the default encoder escapes <, > and quotes
        var boot = "window.__bfBoot={\"mode\":" + JsonSerializer.Serialize(cfg.Mode) + ",\"id\":" + JsonSerializer.Serialize(theme.Id) + ",\"tz\":" + JsonSerializer.Serialize(TimeZoneInfo.Local.Id) + ",\"req\":true,\"cfg\":" + Clean(cfg.Settings) + "};\n";
        return Content(boot + Encoding.UTF8.GetString(_store.File(theme.Id, "blackfrost-boot.js")!), "text/javascript", Encoding.UTF8);
    }

    /// <summary>
    /// A file of an installed theme. Its address holds the content's hash: kept by the browser for good.
    /// </summary>
    /// <param name="id">Theme id.</param>
    /// <param name="name">File name.</param>
    /// <returns>The file.</returns>
    [HttpGet("theme/{id}/{name}")]
    [AllowAnonymous]
    public ActionResult ThemeFile([FromRoute, Required] string id, [FromRoute, Required] string name)
    {
        var bytes = _store.File(id, name);
        if (bytes is null)
        {
            return NotFound();
        }

        Response.Headers.CacheControl = "public, max-age=31536000, immutable";
        Response.Headers.XContentTypeOptions = "nosniff";
        return File(bytes, Path.GetExtension(name) switch
        {
            ".css" => "text/css; charset=utf-8",
            ".js" => "text/javascript; charset=utf-8",
            ".svg" => "image/svg+xml",
            ".png" => "image/png",
            ".webp" => "image/webp",
            _ => "application/octet-stream",
        });
    }

    /// <summary>
    /// Whether the signed-in account gets the theme.
    /// </summary>
    /// <returns>The answer.</returns>
    [HttpGet("Active")]
    [Authorize]
    public ActionResult<object> Active()
    {
        var cfg = Plugin.Instance!.Configuration;
        return Ok(new { active = cfg.Mode == "all" || (cfg.Mode == "me" && UserId().Length > 0 && UserId() == cfg.OwnerId) });
    }

    /// <summary>
    /// The uploaded logo.
    /// </summary>
    /// <returns>The image.</returns>
    [HttpGet("logo")]
    [AllowAnonymous]
    public ActionResult Logo()
    {
        if (!System.IO.File.Exists(LogoPath))
        {
            return NotFound();
        }

        var bytes = System.IO.File.ReadAllBytes(LogoPath);
        Response.Headers.CacheControl = "public, max-age=31536000";
        Response.Headers.XContentTypeOptions = "nosniff";
        Response.Headers.ContentSecurityPolicy = "default-src 'none'; style-src 'unsafe-inline'; sandbox";   // an SVG opened by itself runs nothing
        return File(bytes, ImageType(bytes) ?? "application/octet-stream");
    }

    /// <summary>
    /// Replaces the logo (PNG, JPEG, WebP or SVG, 512 KB at most), sent as base64.
    /// </summary>
    /// <returns>Its address, relative to the server's.</returns>
    [HttpPost("logo")]
    [Authorize(Policy = Policies.RequiresElevation)]
    [RequestSizeLimit(1024 * 1024)]
    public async Task<ActionResult<object>> SetLogo()
    {
        using var reader = new StreamReader(Request.Body, Encoding.ASCII);
        var text = await reader.ReadToEndAsync().ConfigureAwait(false);
        var bytes = new byte[(text.Length / 4 * 3) + 3];
        if (!Convert.TryFromBase64String(text.Trim(), bytes, out var n) || n is 0 or > MaxLogo || ImageType(bytes[..n]) is null)
        {
            return BadRequest();
        }

        Directory.CreateDirectory(Path.GetDirectoryName(LogoPath)!);
        await System.IO.File.WriteAllBytesAsync(LogoPath, bytes[..n]).ConfigureAwait(false);
        return Ok(new { url = "Blackfrost/logo?v=" + DateTime.UtcNow.Ticks.ToString("x", System.Globalization.CultureInfo.InvariantCulture) });
    }

    /// <summary>
    /// Everything the settings page shows, but the devices.
    /// </summary>
    /// <returns>The state.</returns>
    [HttpGet("Theme")]
    [Authorize(Policy = Policies.RequiresElevation)]
    public ActionResult<object> State()
    {
        var cfg = Plugin.Instance!.Configuration;
        var current = _store.Current();
        return Ok(new
        {
            mode = cfg.Mode,
            settings = JsonDocument.Parse(Clean(cfg.Settings)).RootElement,
            autoUpdate = cfg.AutoUpdate,
            languages = cfg.Languages,
            translateTitles = cfg.TranslateTitles,
            storagePath = cfg.StoragePath,
            requests = true,   // this plugin has the page "Request content": older ones have not
            plugin = Plugin.Instance.Version.ToString(3),
            repository = ThemeUpdater.Repository,
            theme = new { id = current.Id, version = current.Manifest.Version },
            latest = _updater.Latest,
            @checked = _updater.Checked,
            problem = _updater.Problem,
            versions = _store.List().Select(t => new { id = t.Id, version = t.Manifest.Version, date = t.Manifest.Date }),
        });
    }

    /// <summary>
    /// Saves the settings page.
    /// </summary>
    /// <param name="body">What changed.</param>
    /// <returns>No content.</returns>
    [HttpPost("Theme")]
    [Authorize(Policy = Policies.RequiresElevation)]
    [RequestSizeLimit(256 * 1024)]
    public ActionResult Save([FromBody, Required] SaveRequest body)
    {
        if (body.Mode is not (null or "off" or "me" or "all") || (body.Settings is { } s && (s.ValueKind != JsonValueKind.Object || s.GetRawText().Length > 65536)))
        {
            return BadRequest();
        }

        var cfg = Plugin.Instance!.Configuration;
        if (body.Mode is not null)
        {
            cfg.Mode = body.Mode;
            cfg.OwnerId = body.Mode == "me" ? UserId() : string.Empty;
        }

        cfg.Settings = body.Settings?.GetRawText() ?? cfg.Settings;
        cfg.AutoUpdate = body.AutoUpdate ?? cfg.AutoUpdate;
        cfg.Languages = body.Languages ?? cfg.Languages;
        cfg.TranslateTitles = body.TranslateTitles ?? cfg.TranslateTitles;
        cfg.StoragePath = body.StoragePath?.Trim() ?? cfg.StoragePath;
        Plugin.Instance.SaveConfiguration();
        return NoContent();
    }

    /// <summary>
    /// Looks for a newer theme, and installs it when asked.
    /// </summary>
    /// <param name="install">Whether to install it.</param>
    /// <param name="ct">Cancellation token.</param>
    /// <returns>The state.</returns>
    [HttpPost("Theme/Update")]
    [Authorize(Policy = Policies.RequiresElevation)]
    public async Task<ActionResult<object>> Update([FromQuery] bool install, CancellationToken ct)
    {
        await _updater.RunAsync(install, false, ct).ConfigureAwait(false);
        return State();
    }

    /// <summary>
    /// Uses another installed version.
    /// </summary>
    /// <param name="id">Theme id.</param>
    /// <returns>The state.</returns>
    [HttpPost("Theme/Use")]
    [Authorize(Policy = Policies.RequiresElevation)]
    public ActionResult<object> Use([FromQuery, Required] string id)
    {
        var theme = _store.List().FirstOrDefault(t => t.Id == id);
        if (theme is null)
        {
            return NotFound();
        }

        var cfg = Plugin.Instance!.Configuration;
        var newest = _store.List()[0].Manifest.Version;
        if (ThemeStore.Compare(_updater.Latest, newest) > 0)
        {
            newest = _updater.Latest!;
        }

        cfg.ThemeId = theme.Id;
        cfg.HeldVersion = ThemeStore.Compare(theme.Manifest.Version, newest) < 0 ? newest : string.Empty;
        Plugin.Instance.SaveConfiguration();
        return State();
    }

    private static string Clean(string? json)
    {
        try
        {
            using var d = JsonDocument.Parse(string.IsNullOrWhiteSpace(json) ? "{}" : json);
            return d.RootElement.ValueKind == JsonValueKind.Object ? JsonSerializer.Serialize(d.RootElement) : "{}";
        }
        catch (JsonException)
        {
            return "{}";
        }
    }

    private static string? ImageType(ReadOnlySpan<byte> b)
    {
        if (b.StartsWith((ReadOnlySpan<byte>)[0x89, 0x50, 0x4E, 0x47]))
        {
            return "image/png";
        }

        if (b.StartsWith((ReadOnlySpan<byte>)[0xFF, 0xD8, 0xFF]))
        {
            return "image/jpeg";
        }

        if (b.Length > 12 && b.StartsWith("RIFF"u8) && b[8..12].SequenceEqual("WEBP"u8))
        {
            return "image/webp";
        }

        var head = Encoding.UTF8.GetString(b[..Math.Min(b.Length, 1024)]).TrimStart('\uFEFF', ' ', '\r', '\n', '\t');
        return head.StartsWith("<svg", StringComparison.OrdinalIgnoreCase) || (head.StartsWith("<?xml", StringComparison.Ordinal) && head.Contains("<svg", StringComparison.OrdinalIgnoreCase)) ? "image/svg+xml" : null;
    }

    private string UserId() => User.Claims.FirstOrDefault(c => c.Type == "Jellyfin-UserId")?.Value.Replace("-", string.Empty, StringComparison.Ordinal) ?? string.Empty;

    /// <summary>
    /// What the settings page sends; a field left out keeps its value.
    /// </summary>
    public sealed class SaveRequest
    {
        /// <summary>Gets or sets who gets the theme.</summary>
        public string? Mode { get; set; }

        /// <summary>Gets or sets the theme's settings.</summary>
        public JsonElement? Settings { get; set; }

        /// <summary>Gets or sets a value indicating whether updates are automatic.</summary>
        public bool? AutoUpdate { get; set; }

        /// <summary>Gets or sets the languages to fetch.</summary>
        public string? Languages { get; set; }

        /// <summary>Gets or sets a value indicating whether titles are translated.</summary>
        public bool? TranslateTitles { get; set; }

        /// <summary>Gets or sets the translations folder.</summary>
        public string? StoragePath { get; set; }
    }
}
