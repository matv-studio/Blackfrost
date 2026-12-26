using System.Globalization;
using Jellyfin.Plugin.Blackfrost.Configuration;
using MediaBrowser.Common.Configuration;
using MediaBrowser.Common.Plugins;
using MediaBrowser.Model.Plugins;
using MediaBrowser.Model.Serialization;

namespace Jellyfin.Plugin.Blackfrost;

/// <summary>
/// Blackfrost: a dark theme for Jellyfin with its settings, kept up to date from its repository, and titles and
/// summaries in the language of each device.
/// </summary>
public class Plugin : BasePlugin<PluginConfiguration>, IHasWebPages
{
    /// <summary>
    /// Initializes a new instance of the <see cref="Plugin"/> class.
    /// </summary>
    /// <param name="applicationPaths">Application paths.</param>
    /// <param name="xmlSerializer">XML serializer.</param>
    public Plugin(IApplicationPaths applicationPaths, IXmlSerializer xmlSerializer)
        : base(applicationPaths, xmlSerializer)
    {
        Instance = this;
    }

    /// <summary>
    /// Gets the running instance.
    /// </summary>
    public static Plugin? Instance { get; private set; }

    /// <inheritdoc />
    public override string Name => "Blackfrost";

    /// <inheritdoc />
    public override Guid Id => Guid.Parse("3f0b7c52-6d1e-4a8e-9c57-b1ac4f0572e1");

    /// <inheritdoc />
    public override string Description => "Dark theme with settings, kept up to date, and titles and summaries in the language of each device.";

    /// <summary>
    /// Gets the languages to fetch, normalized to two-letter lower-case codes.
    /// </summary>
    /// <returns>The language codes.</returns>
    public static IReadOnlyList<string> ConfiguredLanguages()
    {
        var raw = Instance?.Configuration.Languages ?? string.Empty;
        return raw.Split([',', ';', ' '], StringSplitOptions.RemoveEmptyEntries)
            .Select(Lang.Normalize)
            .Where(l => l.Length == 2)
            .Distinct(StringComparer.Ordinal)
            .ToArray();
    }

    /// <inheritdoc />
    public IEnumerable<PluginPageInfo> GetPages()
    {
        return
        [
            new PluginPageInfo
            {
                Name = "Blackfrost",
                DisplayName = "Blackfrost",
                EnableInMainMenu = true,   // listed under Plugins in the dashboard side menu
                MenuIcon = "ac_unit",
                EmbeddedResourcePath = string.Format(CultureInfo.InvariantCulture, "{0}.Configuration.configPage.html", GetType().Namespace),
            },
        ];
    }
}

/// <summary>
/// Language code helpers.
/// </summary>
public static class Lang
{
    private static readonly Dictionary<string, string> Countries = new(StringComparer.Ordinal)
    {
        ["fr"] = "FR", ["en"] = "US", ["es"] = "ES", ["de"] = "DE", ["it"] = "IT", ["pt"] = "PT",
        ["nl"] = "NL", ["ja"] = "JP", ["ko"] = "KR", ["zh"] = "CN", ["ru"] = "RU", ["pl"] = "PL",
        ["sv"] = "SE", ["da"] = "DK", ["no"] = "NO", ["fi"] = "FI", ["ar"] = "SA", ["tr"] = "TR",
    };

    /// <summary>
    /// "fr-FR", "FR", "fr_CA" → "fr".
    /// </summary>
    /// <param name="code">A language tag.</param>
    /// <returns>The two-letter code, lower case, or an empty string.</returns>
    public static string Normalize(string? code)
    {
        if (string.IsNullOrWhiteSpace(code))
        {
            return string.Empty;
        }

        var c = code.Trim().ToLowerInvariant();
        var cut = c.IndexOfAny(['-', '_']);
        if (cut > 0)
        {
            c = c[..cut];
        }

        return c;
    }

    /// <summary>
    /// The country TMDb should use with a language (release titles differ by country).
    /// </summary>
    /// <param name="lang">Two-letter code.</param>
    /// <returns>Two-letter country code, or null.</returns>
    public static string? Country(string lang) => Countries.TryGetValue(lang, out var c) ? c : null;
}
