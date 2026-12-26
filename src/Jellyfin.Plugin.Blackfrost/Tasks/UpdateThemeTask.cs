using Jellyfin.Plugin.Blackfrost.Theme;
using MediaBrowser.Model.Tasks;

namespace Jellyfin.Plugin.Blackfrost.Tasks;

/// <summary>
/// Every night: the newest theme of the repository, when automatic updates are on.
/// </summary>
public sealed class UpdateThemeTask : IScheduledTask
{
    private readonly ThemeUpdater _updater;

    /// <summary>
    /// Initializes a new instance of the <see cref="UpdateThemeTask"/> class.
    /// </summary>
    /// <param name="updater">Updater.</param>
    public UpdateThemeTask(ThemeUpdater updater)
    {
        _updater = updater;
    }

    /// <inheritdoc />
    public string Name => "Mettre à jour le thème";

    /// <inheritdoc />
    public string Key => "BlackfrostUpdateTheme";

    /// <inheritdoc />
    public string Description => "Installe la dernière version du thème Blackfrost, si les mises à jour automatiques sont activées.";

    /// <inheritdoc />
    public string Category => "Blackfrost";

    /// <inheritdoc />
    public IEnumerable<TaskTriggerInfo> GetDefaultTriggers()
        => [new TaskTriggerInfo { Type = TaskTriggerInfoType.DailyTrigger, TimeOfDayTicks = TimeSpan.FromHours(3.5).Ticks }];

    /// <inheritdoc />
    public async Task ExecuteAsync(IProgress<double> progress, CancellationToken cancellationToken)
    {
        await _updater.RunAsync(Plugin.Instance!.Configuration.AutoUpdate, true, cancellationToken).ConfigureAwait(false);
        progress.Report(100);
    }
}
