using Jellyfin.Plugin.Blackfrost.Services;
using Jellyfin.Plugin.Blackfrost.Store;
using MediaBrowser.Controller.Entities;
using MediaBrowser.Controller.Library;
using MediaBrowser.Model.Tasks;
using Microsoft.Extensions.Logging;

namespace Jellyfin.Plugin.Blackfrost.Tasks;

/// <summary>
/// Fetches what is missing or outdated, item by item, for every configured language. The first pass does the
/// whole library (about 20 to 30 minutes for 5 000 items at 4 lookups a second); the next ones only what was
/// added or refreshed since, in seconds.
/// </summary>
public sealed class TranslateLibraryTask : IScheduledTask
{
    private readonly ILibraryManager _libraryManager;
    private readonly Translator _translator;
    private readonly TranslationStore _store;
    private readonly ILogger<TranslateLibraryTask> _logger;

    /// <summary>
    /// Initializes a new instance of the <see cref="TranslateLibraryTask"/> class.
    /// </summary>
    /// <param name="libraryManager">Library manager.</param>
    /// <param name="translator">Translator.</param>
    /// <param name="store">Translation store.</param>
    /// <param name="logger">Logger.</param>
    public TranslateLibraryTask(ILibraryManager libraryManager, Translator translator, TranslationStore store, ILogger<TranslateLibraryTask> logger)
    {
        _libraryManager = libraryManager;
        _translator = translator;
        _store = store;
        _logger = logger;
    }

    /// <inheritdoc />
    public string Name => "Traduire titres et résumés";

    /// <inheritdoc />
    public string Key => "BlackfrostTranslate";

    /// <inheritdoc />
    public string Description => "Récupère les titres et résumés dans les langues choisies (Blackfrost).";

    /// <inheritdoc />
    public string Category => "Blackfrost";

    /// <inheritdoc />
    public IEnumerable<TaskTriggerInfo> GetDefaultTriggers()
    {
        return
        [
            new TaskTriggerInfo { Type = TaskTriggerInfoType.StartupTrigger },
            new TaskTriggerInfo { Type = TaskTriggerInfoType.DailyTrigger, TimeOfDayTicks = TimeSpan.FromHours(3).Ticks },
        ];
    }

    /// <inheritdoc />
    public async Task ExecuteAsync(IProgress<double> progress, CancellationToken cancellationToken)
    {
        var langs = Plugin.ConfiguredLanguages();
        if (langs.Count == 0)
        {
            progress.Report(100);
            return;
        }

        await _translator.Work.WaitAsync(cancellationToken).ConfigureAwait(false);
        try
        {
            var items = _libraryManager.GetItemList(new InternalItemsQuery
            {
                IncludeItemTypes = Translator.Kinds,
                Recursive = true,
                IsVirtualItem = false,
            });

            // drop what left the library
            var alive = new HashSet<Guid>(items.Select(i => i.Id));
            foreach (var lang in langs)
            {
                foreach (var id in _store.Ids(lang))
                {
                    if (!alive.Contains(id))
                    {
                        _store.Remove(id);
                    }
                }
            }

            var todo = new List<(BaseItem Item, string Lang)>();
            foreach (var item in items)
            {
                foreach (var lang in langs)
                {
                    if (_translator.NeedsWork(item, lang))
                    {
                        todo.Add((item, lang));
                    }
                }
            }

            _logger.LogInformation("Blackfrost: {Count} item·languages to fetch ({Items} items, {Langs})", todo.Count, items.Count, string.Join(",", langs));
            for (var i = 0; i < todo.Count; i++)
            {
                cancellationToken.ThrowIfCancellationRequested();
                await _translator.TranslateAsync(todo[i].Item, todo[i].Lang, cancellationToken).ConfigureAwait(false);
                if (i % 50 == 49)
                {
                    _store.Save();
                }

                progress.Report(100.0 * (i + 1) / todo.Count);
            }
        }
        finally
        {
            _store.Save();
            _translator.Work.Release();
        }

        progress.Report(100);
    }
}
