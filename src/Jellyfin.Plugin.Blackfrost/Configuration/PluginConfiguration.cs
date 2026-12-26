using MediaBrowser.Model.Plugins;

namespace Jellyfin.Plugin.Blackfrost.Configuration;

/// <summary>
/// Settings of the plugin, kept by Jellyfin in its plugin configuration XML.
/// </summary>
public class PluginConfiguration : BasePluginConfiguration
{
    /// <summary>
    /// Gets or sets who gets the theme: "off", "me" (<see cref="OwnerId"/> only) or "all".
    /// </summary>
    public string Mode { get; set; } = "off";

    /// <summary>
    /// Gets or sets the account that tries the theme alone (mode "me").
    /// </summary>
    public string OwnerId { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the theme's settings, one JSON object. Its content belongs to the theme (its settings page
    /// writes it, its scripts read it), so a theme update can add a setting without a new plugin.
    /// </summary>
    public string Settings { get; set; } = "{}";

    /// <summary>
    /// Gets or sets a value indicating whether new versions of the theme are installed every night.
    /// </summary>
    public bool AutoUpdate { get; set; } = true;

    /// <summary>
    /// Gets or sets the installed theme in use (empty: the one built in the plugin).
    /// </summary>
    public string ThemeId { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the version left by going back to an earlier one: the nightly update waits for a newer one.
    /// </summary>
    public string HeldVersion { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets a value indicating whether the settings of the earlier languages plugin were looked for.
    /// </summary>
    public bool Imported { get; set; }

    /// <summary>
    /// Gets or sets the folder that holds the translations (one JSON file per language). When it cannot be
    /// written (volume not mounted, no write access), the plugin's own data folder is used instead.
    /// </summary>
    public string StoragePath { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the languages to fetch, two-letter codes separated by commas (e.g. "fr" or "fr,es").
    /// The language of a library itself is never fetched: its own metadata is already in it.
    /// </summary>
    public string Languages { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets a value indicating whether titles are translated too (otherwise only the summaries).
    /// </summary>
    public bool TranslateTitles { get; set; } = true;

    /// <summary>
    /// Gets or sets the most metadata lookups per second while filling the store (TMDb allows far more;
    /// this keeps the server and the shared key quiet).
    /// </summary>
    public int RequestsPerSecond { get; set; } = 4;

    /// <summary>
    /// Gets or sets the language chosen by hand for a device (wins over the automatic one).
    /// </summary>
    public DeviceLanguage[] Devices { get; set; } = [];

    /// <summary>
    /// Gets or sets the display language reported by a web-based client itself (browser, desktop app,
    /// Android app) through the theme script.
    /// </summary>
    public DeviceLanguage[] ReportedDevices { get; set; } = [];
}

/// <summary>
/// A device and the language its metadata is shown in.
/// </summary>
public class DeviceLanguage
{
    /// <summary>
    /// Gets or sets the device id Jellyfin gives the client.
    /// </summary>
    public string DeviceId { get; set; } = string.Empty;

    /// <summary>
    /// Gets or sets the two-letter language code, or "none" for the library's own metadata.
    /// </summary>
    public string Language { get; set; } = string.Empty;
}
