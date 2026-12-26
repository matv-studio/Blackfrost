using System.Xml.Linq;
using Jellyfin.Plugin.Blackfrost.Configuration;
using MediaBrowser.Common.Configuration;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace Jellyfin.Plugin.Blackfrost.Theme;

/// <summary>
/// Once, at the first start: takes over the settings and the translations of the earlier languages plugin
/// (Jellyfin.Plugin.BoaredflixI18n), so no language has to be chosen or fetched again. Nothing of it is removed.
/// </summary>
public sealed class LegacyImport : IHostedService
{
    private const string Old = "Jellyfin.Plugin.BoaredflixI18n";
    private readonly IApplicationPaths _paths;
    private readonly ILogger<LegacyImport> _logger;

    /// <summary>
    /// Initializes a new instance of the <see cref="LegacyImport"/> class.
    /// </summary>
    /// <param name="paths">Application paths.</param>
    /// <param name="logger">Logger.</param>
    public LegacyImport(IApplicationPaths paths, ILogger<LegacyImport> logger)
    {
        _paths = paths;
        _logger = logger;
    }

    /// <inheritdoc />
    public Task StartAsync(CancellationToken cancellationToken)
    {
        var plugin = Plugin.Instance;
        if (plugin is null || plugin.Configuration.Imported)
        {
            return Task.CompletedTask;
        }

        try
        {
            var file = Path.Combine(_paths.PluginConfigurationsPath, Old + ".xml");
            if (File.Exists(file))
            {
                Import(plugin, XDocument.Load(file).Root!);
            }

            plugin.Configuration.Imported = true;
            plugin.SaveConfiguration();
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException or System.Xml.XmlException)
        {
            _logger.LogWarning(e, "Blackfrost: settings of the earlier languages plugin not taken over");
        }

        return Task.CompletedTask;
    }

    /// <inheritdoc />
    public Task StopAsync(CancellationToken cancellationToken) => Task.CompletedTask;

    private static DeviceLanguage[] Devices(XElement? list)
        => list?.Elements().Select(d => new DeviceLanguage { DeviceId = (string?)d.Element("DeviceId") ?? string.Empty, Language = (string?)d.Element("Language") ?? string.Empty })
            .Where(d => d.DeviceId.Length > 0 && d.Language.Length > 0).ToArray() ?? [];

    private void Import(Plugin plugin, XElement x)
    {
        var c = plugin.Configuration;
        c.Languages = (string?)x.Element("Languages") ?? c.Languages;
        c.StoragePath = (string?)x.Element("StoragePath") ?? c.StoragePath;
        c.TranslateTitles = (string?)x.Element("TranslateTitles") != "false";
        c.RequestsPerSecond = int.TryParse((string?)x.Element("RequestsPerSecond"), out var n) ? n : c.RequestsPerSecond;
        c.Devices = Devices(x.Element("Devices"));
        c.ReportedDevices = Devices(x.Element("ReportedDevices"));

        var from = Path.Combine(_paths.PluginsPath, Old, "translations");
        var to = Path.Combine(plugin.DataFolderPath, "translations");
        var count = 0;
        if (Directory.Exists(from) && !Directory.Exists(to))
        {
            Directory.CreateDirectory(to);
            foreach (var f in Directory.EnumerateFiles(from, "*.json"))
            {
                File.Copy(f, Path.Combine(to, Path.GetFileName(f)));
                count++;
            }
        }

        _logger.LogInformation("Blackfrost: languages plugin taken over ({Devices} devices, {Files} translation files)", c.Devices.Length, count);
    }
}
