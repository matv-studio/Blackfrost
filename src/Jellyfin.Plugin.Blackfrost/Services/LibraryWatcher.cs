using System.Collections.Concurrent;
using Jellyfin.Plugin.Blackfrost.Store;
using MediaBrowser.Controller.Library;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace Jellyfin.Plugin.Blackfrost.Services;

/// <summary>
/// Translates what a library scan adds or refreshes within a couple of minutes, without waiting for the
/// nightly pass; forgets what is removed.
/// </summary>
public sealed class LibraryWatcher : IHostedService, IDisposable
{
    private static readonly TimeSpan Tick = TimeSpan.FromMinutes(2);
    private readonly ILibraryManager _libraryManager;
    private readonly Translator _translator;
    private readonly TranslationStore _store;
    private readonly ILogger<LibraryWatcher> _logger;
    private readonly ConcurrentDictionary<Guid, byte> _queue = new();
    private readonly CancellationTokenSource _stop = new();
    private Timer? _timer;
    private int _running;

    /// <summary>
    /// Initializes a new instance of the <see cref="LibraryWatcher"/> class.
    /// </summary>
    /// <param name="libraryManager">Library manager.</param>
    /// <param name="translator">Translator.</param>
    /// <param name="store">Translation store.</param>
    /// <param name="logger">Logger.</param>
    public LibraryWatcher(ILibraryManager libraryManager, Translator translator, TranslationStore store, ILogger<LibraryWatcher> logger)
    {
        _libraryManager = libraryManager;
        _translator = translator;
        _store = store;
        _logger = logger;
    }

    /// <inheritdoc />
    public Task StartAsync(CancellationToken cancellationToken)
    {
        _libraryManager.ItemAdded += OnChanged;
        _libraryManager.ItemUpdated += OnChanged;
        _libraryManager.ItemRemoved += OnRemoved;
        _timer = new Timer(_ => _ = RunAsync(), null, Tick, Tick);
        return Task.CompletedTask;
    }

    /// <inheritdoc />
    public Task StopAsync(CancellationToken cancellationToken)
    {
        _libraryManager.ItemAdded -= OnChanged;
        _libraryManager.ItemUpdated -= OnChanged;
        _libraryManager.ItemRemoved -= OnRemoved;
        _timer?.Change(Timeout.Infinite, Timeout.Infinite);
        _stop.Cancel();
        _store.Save();
        return Task.CompletedTask;
    }

    /// <inheritdoc />
    public void Dispose()
    {
        _timer?.Dispose();
        _stop.Dispose();
    }

    private void OnChanged(object? sender, ItemChangeEventArgs e)
    {
        if (e.Item is not null && Translator.Kinds.Contains(e.Item.GetBaseItemKind()))
        {
            _queue[e.Item.Id] = 0;
        }
    }

    private void OnRemoved(object? sender, ItemChangeEventArgs e)
    {
        if (e.Item is not null)
        {
            _queue.TryRemove(e.Item.Id, out _);
            _store.Remove(e.Item.Id);
        }
    }

    private async Task RunAsync()
    {
        if (_queue.IsEmpty || Interlocked.Exchange(ref _running, 1) == 1)
        {
            return;
        }

        try
        {
            // the scheduled pass is running: it will see these items, or the next tick will
            if (!await _translator.Work.WaitAsync(0).ConfigureAwait(false))
            {
                return;
            }

            try
            {
                var langs = Plugin.ConfiguredLanguages();
                foreach (var id in _queue.Keys.ToArray())
                {
                    _queue.TryRemove(id, out _);
                    var item = _libraryManager.GetItemById(id);
                    if (item is null)
                    {
                        continue;
                    }

                    foreach (var lang in langs)
                    {
                        if (_translator.NeedsWork(item, lang))
                        {
                            await _translator.TranslateAsync(item, lang, _stop.Token).ConfigureAwait(false);
                        }
                    }
                }
            }
            finally
            {
                _store.Save();
                _translator.Work.Release();
            }
        }
        catch (OperationCanceledException)
        {
            // server stopping
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Blackfrost: new items not translated");
        }
        finally
        {
            Interlocked.Exchange(ref _running, 0);
        }
    }
}
