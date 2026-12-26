using System.ComponentModel.DataAnnotations;
using Jellyfin.Plugin.Blackfrost.Services;
using Jellyfin.Plugin.Blackfrost.Store;
using MediaBrowser.Common.Api;
using MediaBrowser.Controller.Devices;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace Jellyfin.Plugin.Blackfrost.Api;

/// <summary>
/// The plugin page (devices, state) and the theme script (each web client reports its display language).
/// </summary>
[ApiController]
[Route("Blackfrost")]
[Authorize]
public class I18nController : ControllerBase
{
    private static readonly Lock _reportLock = new();

    private readonly TranslationStore _store;
    private readonly IDeviceManager _deviceManager;

    /// <summary>
    /// Initializes a new instance of the <see cref="I18nController"/> class.
    /// </summary>
    /// <param name="store">Translation store.</param>
    /// <param name="deviceManager">Device manager.</param>
    public I18nController(TranslationStore store, IDeviceManager deviceManager)
    {
        _store = store;
        _deviceManager = deviceManager;
    }

    /// <summary>
    /// State of the store and every device with its language.
    /// </summary>
    /// <returns>The state.</returns>
    [HttpGet("Status")]
    [Authorize(Policy = Policies.RequiresElevation)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public ActionResult<object> GetStatus()
    {
        var cfg = Plugin.Instance!.Configuration;
        var devices = _deviceManager.GetDevicesForUser(null).Items
            .OrderByDescending(d => d.DateLastActivity)
            .Select(d => new
            {
                id = d.Id,
                name = string.IsNullOrEmpty(d.CustomName) ? d.Name : d.CustomName,
                app = d.AppName,
                user = d.LastUserName,
                lastActivity = d.DateLastActivity,
                language = d.Id is null ? null : DeviceLanguages.Find(cfg.Devices, d.Id),
                reported = d.Id is null ? null : DeviceLanguages.Find(cfg.ReportedDevices, d.Id),
            });
        return Ok(new
        {
            path = _store.ActivePath,
            configuredPath = cfg.StoragePath,
            usingConfiguredPath = _store.UsingConfiguredPath,
            lastError = _store.LastError,
            languages = Plugin.ConfiguredLanguages(),
            counts = _store.Counts(),
            devices,
        });
    }

    /// <summary>
    /// Sets a device's language by hand (wins over the one it reports).
    /// </summary>
    /// <param name="deviceId">Device id.</param>
    /// <param name="language">Two-letter code, "none" for the library's own metadata, empty for automatic.</param>
    /// <returns>No content.</returns>
    [HttpPost("Devices")]
    [Authorize(Policy = Policies.RequiresElevation)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public ActionResult SetDevice([FromQuery, Required] string deviceId, [FromQuery] string? language)
    {
        var plugin = Plugin.Instance!;
        var lang = language == DeviceLanguages.None ? DeviceLanguages.None : Lang.Normalize(language);
        plugin.Configuration.Devices = DeviceLanguages.With(plugin.Configuration.Devices, deviceId, lang);
        plugin.SaveConfiguration();
        return NoContent();
    }

    /// <summary>
    /// A web-based client (browser, desktop, Android and TV web apps) reports its display language for itself.
    /// </summary>
    /// <param name="language">Two-letter code or language tag.</param>
    /// <returns>Whether the language its items are shown in changed: what it already loaded is then out of date.</returns>
    [HttpPost("MyDevice")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public ActionResult<object> ReportMyDevice([FromQuery, Required] string language)
    {
        var (sent, signedIn) = DeviceLanguages.Ids(HttpContext, _deviceManager);
        var id = signedIn ?? sent;   // the one the device list knows, so the report shows there and is not forgotten
        var lang = Lang.Normalize(language);
        if (id is null || lang.Length != 2)
        {
            return BadRequest();
        }

        var plugin = Plugin.Instance!;
        var before = Shown();
        lock (_reportLock)
        {
            var list = plugin.Configuration.ReportedDevices;
            var stray = sent != id && DeviceLanguages.Find(list, sent) is not null;
            if (stray || DeviceLanguages.Find(list, id) != lang)
            {
                // each browser sign-in is a new device: forget the ones the server no longer knows
                var known = new HashSet<string>(_deviceManager.GetDevicesForUser(null).Items.Select(d => d.Id ?? string.Empty), StringComparer.Ordinal);
                var kept = list.Where(d => known.Contains(d.DeviceId) && (!stray || d.DeviceId != sent)).ToArray();
                plugin.Configuration.ReportedDevices = DeviceLanguages.With(kept, id, lang);
                plugin.SaveConfiguration();
            }
        }

        return Ok(new { changed = Shown() != before });
    }

    // a language without translations (the library's own, for one) shows the library's text, as no language does
    private string? Shown()
        => DeviceLanguages.For(HttpContext, _deviceManager) is string l && _store.Has(l) ? l : null;

    /// <summary>
    /// Reads the store again (after its folder changed).
    /// </summary>
    /// <returns>No content.</returns>
    [HttpPost("Reload")]
    [Authorize(Policy = Policies.RequiresElevation)]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public ActionResult Reload()
    {
        _store.Save();
        _store.Reload();
        return NoContent();
    }
}
