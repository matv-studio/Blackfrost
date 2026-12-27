using MediaBrowser.Controller.Entities.Movies;
using MediaBrowser.Controller.Entities.TV;
using MediaBrowser.Controller.Library;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace Jellyfin.Plugin.Blackfrost.Requests;

/// <summary>
/// Watches the library: what arrives comes off the requests within a minute, and at once when somebody looks at the list.
/// </summary>
public sealed class RequestWatcher : IHostedService, IDisposable
{
    private static readonly TimeSpan Tick = TimeSpan.FromMinutes(1);
    private readonly ILibraryManager _library;
    private readonly RequestService _requests;
    private readonly ILogger<RequestWatcher> _logger;
    private readonly CancellationTokenSource _stop = new();
    private Timer? _timer;
    private int _running;
    private int _ticks;

    /// <summary>
    /// Initializes a new instance of the <see cref="RequestWatcher"/> class.
    /// </summary>
    /// <param name="library">Library manager.</param>
    /// <param name="requests">Requests.</param>
    /// <param name="logger">Logger.</param>
    public RequestWatcher(ILibraryManager library, RequestService requests, ILogger<RequestWatcher> logger)
    {
        _library = library;
        _requests = requests;
        _logger = logger;
    }

    /// <inheritdoc />
    public Task StartAsync(CancellationToken cancellationToken)
    {
        _library.ItemAdded += OnChanged;
        _library.ItemUpdated += OnChanged;
        _library.ItemRemoved += OnChanged;
        _timer = new Timer(_ => _ = RunAsync(), null, Tick, Tick);
        return Task.CompletedTask;
    }

    /// <inheritdoc />
    public Task StopAsync(CancellationToken cancellationToken)
    {
        _library.ItemAdded -= OnChanged;
        _library.ItemUpdated -= OnChanged;
        _library.ItemRemoved -= OnChanged;
        _timer?.Change(Timeout.Infinite, Timeout.Infinite);
        _stop.Cancel();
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
        if (e.Item is Movie or Series or Season or Episode)
        {
            _requests.Changed();
        }
    }

    private async Task RunAsync()
    {
        if (Interlocked.Exchange(ref _running, 1) == 1)
        {
            return;
        }

        try
        {
            await _requests.SweepAsync(++_ticks % 360 == 0, _stop.Token).ConfigureAwait(false);   // every six hours whatever happens
        }
        catch (OperationCanceledException)
        {
            // server stopping
        }
        catch (Exception e)
        {
            _logger.LogWarning(e, "Blackfrost: requests not checked");
        }
        finally
        {
            Interlocked.Exchange(ref _running, 0);
        }
    }
}
