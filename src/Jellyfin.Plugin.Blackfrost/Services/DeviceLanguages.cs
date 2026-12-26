using Jellyfin.Data.Queries;
using Jellyfin.Plugin.Blackfrost.Configuration;
using MediaBrowser.Controller.Devices;
using Microsoft.AspNetCore.Http;

namespace Jellyfin.Plugin.Blackfrost.Services;

/// <summary>
/// Which language a request's device wants: the one set by hand in the plugin page, else the display language
/// the theme script reported for that device (web, desktop and Android apps), else none (library's own).
/// </summary>
public static class DeviceLanguages
{
    /// <summary>"No translation" (the library's own metadata), as stored for a device.</summary>
    public const string None = "none";

    private const string DeviceClaim = "Jellyfin-DeviceId";

    private const string TokenClaim = "Jellyfin-Token";

    /// <summary>
    /// The ids a request's device goes by. An app can send another device id than the one it signed in with
    /// (LG webOS after its storage was reset, for one): Jellyfin puts the sent one on the request, but its device
    /// list, so the plugin page, keeps the one of the sign-in. The access token ties the two together.
    /// </summary>
    /// <param name="context">The request.</param>
    /// <param name="devices">Device manager.</param>
    /// <returns>The id sent with the request and the id of the sign-in; either can be null.</returns>
    public static (string? Sent, string? SignedIn) Ids(HttpContext context, IDeviceManager devices)
    {
        var sent = context.User?.FindFirst(DeviceClaim)?.Value;
        var token = context.User?.FindFirst(TokenClaim)?.Value;
        var signedIn = string.IsNullOrEmpty(token)
            ? null
            : devices.GetDevices(new DeviceQuery { AccessToken = token }).Items.FirstOrDefault()?.DeviceId;
        return (string.IsNullOrEmpty(sent) ? null : sent, string.IsNullOrEmpty(signedIn) ? null : signedIn);
    }

    /// <summary>
    /// The language to show this request's items in. A choice made by hand wins under either id.
    /// </summary>
    /// <param name="context">The request.</param>
    /// <param name="devices">Device manager.</param>
    /// <returns>Two-letter code, or null for the library's own metadata.</returns>
    public static string? For(HttpContext context, IDeviceManager devices)
    {
        var cfg = Plugin.Instance?.Configuration;
        if (cfg is null || (cfg.Devices.Length == 0 && cfg.ReportedDevices.Length == 0))
        {
            return null;
        }

        var (sent, signedIn) = Ids(context, devices);
        var lang = Find(cfg.Devices, sent) ?? Find(cfg.Devices, signedIn)
            ?? Find(cfg.ReportedDevices, sent) ?? Find(cfg.ReportedDevices, signedIn);
        return lang is null || lang == None ? null : lang;
    }

    /// <summary>
    /// Sets (or clears, with an empty language) a device's language in a list.
    /// </summary>
    /// <param name="list">The list.</param>
    /// <param name="deviceId">Device id.</param>
    /// <param name="lang">Two-letter code, "none", or empty to clear.</param>
    /// <returns>The new list.</returns>
    public static DeviceLanguage[] With(DeviceLanguage[] list, string deviceId, string? lang)
    {
        var rest = list.Where(d => !string.Equals(d.DeviceId, deviceId, StringComparison.Ordinal));
        return string.IsNullOrEmpty(lang)
            ? rest.ToArray()
            : rest.Append(new DeviceLanguage { DeviceId = deviceId, Language = lang }).ToArray();
    }

    /// <summary>
    /// A device's language in a list.
    /// </summary>
    /// <param name="list">The list.</param>
    /// <param name="deviceId">Device id.</param>
    /// <returns>The language, or null.</returns>
    public static string? Find(DeviceLanguage[]? list, string? deviceId)
    {
        if (list is null || deviceId is null)
        {
            return null;
        }

        foreach (var d in list)
        {
            if (string.Equals(d.DeviceId, deviceId, StringComparison.Ordinal))
            {
                return d.Language;
            }
        }

        return null;
    }
}
