using System.Text.RegularExpressions;
using Jellyfin.Data.Enums;
using Jellyfin.Plugin.Blackfrost.Store;
using MediaBrowser.Controller.Configuration;
using MediaBrowser.Controller.Entities;
using MediaBrowser.Controller.Entities.Movies;
using MediaBrowser.Controller.Entities.TV;
using MediaBrowser.Controller.Library;
using MediaBrowser.Controller.Providers;
using MediaBrowser.Model.Entities;
using Microsoft.Extensions.Logging;

namespace Jellyfin.Plugin.Blackfrost.Services;

/// <summary>
/// Fetches an item's title and summary in another language through the metadata provider Jellyfin already
/// uses for it (TheMovieDb, with the server's own key), without touching the item itself.
/// </summary>
public sealed partial class Translator
{
    /// <summary>The kinds of items translated.</summary>
    public static readonly BaseItemKind[] Kinds = [BaseItemKind.Movie, BaseItemKind.Series, BaseItemKind.Season, BaseItemKind.Episode, BaseItemKind.BoxSet];

    private const string Provider = "TheMovieDb";
    private readonly ILibraryManager _libraryManager;
    private readonly IProviderManager _providerManager;
    private readonly IServerConfigurationManager _config;
    private readonly TranslationStore _store;
    private readonly ILogger<Translator> _logger;
    private readonly SemaphoreSlim _pace = new(1, 1);
    private DateTime _next = DateTime.MinValue;

    /// <summary>
    /// Initializes a new instance of the <see cref="Translator"/> class.
    /// </summary>
    /// <param name="libraryManager">Library manager.</param>
    /// <param name="providerManager">Provider manager.</param>
    /// <param name="config">Server configuration.</param>
    /// <param name="store">Translation store.</param>
    /// <param name="logger">Logger.</param>
    public Translator(ILibraryManager libraryManager, IProviderManager providerManager, IServerConfigurationManager config, TranslationStore store, ILogger<Translator> logger)
    {
        _libraryManager = libraryManager;
        _providerManager = providerManager;
        _config = config;
        _store = store;
        _logger = logger;
    }

    /// <summary>Gets the lock held while a pass runs (scheduled task or new items), so two never overlap.</summary>
    public SemaphoreSlim Work { get; } = new(1, 1);

    /// <summary>
    /// The language the item's library downloads its metadata in.
    /// </summary>
    /// <param name="item">The item.</param>
    /// <returns>Two-letter code.</returns>
    public string LibraryLanguage(BaseItem item)
    {
        var lang = item.GetPreferredMetadataLanguage();
        if (string.IsNullOrEmpty(lang))
        {
            lang = _libraryManager.GetLibraryOptions(item)?.PreferredMetadataLanguage;
        }

        if (string.IsNullOrEmpty(lang))
        {
            lang = _config.Configuration.PreferredMetadataLanguage;
        }

        return Lang.Normalize(lang);
    }

    /// <summary>
    /// Whether the item has to be fetched (again) in a language.
    /// </summary>
    /// <param name="item">The item.</param>
    /// <param name="lang">Two-letter code.</param>
    /// <returns>True when nothing is stored, or the item was refreshed since.</returns>
    public bool NeedsWork(BaseItem item, string lang)
    {
        if (item.IsVirtualItem || LibraryLanguage(item) == lang || TmdbId(item) is null)
        {
            return false;
        }

        var t = _store.Get(lang, item.Id);
        return t is null || t.Refreshed < item.DateLastRefreshed.Ticks;
    }

    /// <summary>
    /// Fetches and stores one item in one language.
    /// </summary>
    /// <param name="item">The item.</param>
    /// <param name="lang">Two-letter code.</param>
    /// <param name="cancellationToken">Cancellation token.</param>
    /// <returns>A task.</returns>
    public async Task TranslateAsync(BaseItem item, string lang, CancellationToken cancellationToken)
    {
        await PaceAsync(cancellationToken).ConfigureAwait(false);
        var country = Lang.Country(lang);
        (string? Name, string? Overview)? r;
        try
        {
            r = item switch
            {
                Movie m => await FetchAsync<Movie, MovieInfo>(m, lang, country, cancellationToken).ConfigureAwait(false),
                Series s => await FetchAsync<Series, SeriesInfo>(s, lang, country, cancellationToken).ConfigureAwait(false),
                Season se => await FetchAsync<Season, SeasonInfo>(se, lang, country, cancellationToken).ConfigureAwait(false),
                Episode e => await FetchAsync<Episode, EpisodeInfo>(e, lang, country, cancellationToken).ConfigureAwait(false),
                BoxSet b => await FetchAsync<BoxSet, BoxSetInfo>(b, lang, country, cancellationToken).ConfigureAwait(false),
                _ => null,
            };
        }
        catch (OperationCanceledException)
        {
            throw;
        }
        catch (Exception ex)
        {
            // TMDb down, item gone, etc.: no translation for now, tried again on the next pass
            _logger.LogDebug(ex, "Blackfrost: {Name} ({Lang}) not fetched", item.Name, lang);
            return;
        }

        var name = Clean(r?.Name);
        var overview = Clean(r?.Overview);

        // TMDb answers "Épisode 4" (or the original title) when nobody translated an episode: keep the library's
        if (name is not null && (string.Equals(name, item.Name, StringComparison.Ordinal) || (GenericName().IsMatch(name) && !GenericName().IsMatch(item.Name ?? string.Empty))))
        {
            name = null;
        }

        // TMDb gives no season title: the server names seasons itself ("Season 2", "Specials") in its own language
        if (name is null && item is Season season)
        {
            name = SeasonName(season, lang);
        }

        if (overview is not null && string.Equals(overview, item.Overview, StringComparison.Ordinal))
        {
            overview = null;
        }

        _store.Set(lang, item.Id, new Translation
        {
            Name = name,
            Overview = overview,
            Refreshed = item.DateLastRefreshed.Ticks,
            Fetched = DateTime.UtcNow.Ticks,
        });
    }

    /// <summary>
    /// The TMDb id the lookup relies on (the show's, for a season or an episode).
    /// </summary>
    /// <param name="item">The item.</param>
    /// <returns>The id, or null.</returns>
    public static string? TmdbId(BaseItem item)
    {
        var owner = item switch
        {
            Episode e => (BaseItem?)e.Series,
            Season s => s.Series,
            _ => item,
        };
        var id = owner?.GetProviderId(MetadataProvider.Tmdb);
        return string.IsNullOrWhiteSpace(id) ? null : id;
    }

    private async Task<(string? Name, string? Overview)?> FetchAsync<TItem, TInfo>(TItem item, string lang, string? country, CancellationToken cancellationToken)
        where TItem : BaseItem, IHasLookupInfo<TInfo>
        where TInfo : ItemLookupInfo, new()
    {
        var options = _libraryManager.GetLibraryOptions(item);
        var provider = _providerManager.GetMetadataProviders<TItem>(item, options, true)
            .OfType<IRemoteMetadataProvider<TItem, TInfo>>()
            .FirstOrDefault(p => string.Equals(p.Name, Provider, StringComparison.OrdinalIgnoreCase));
        if (provider is null)
        {
            return null;
        }

        var info = item.GetLookupInfo();
        info.MetadataLanguage = lang;
        info.MetadataCountryCode = country;
        var result = await provider.GetMetadata(info, cancellationToken).ConfigureAwait(false);
        if (result is null || !result.HasMetadata || result.Item is null)
        {
            return (null, null);
        }

        return (result.Item.Name, result.Item.Overview);
    }

    private async Task PaceAsync(CancellationToken cancellationToken)
    {
        var rps = Math.Clamp(Plugin.Instance?.Configuration.RequestsPerSecond ?? 4, 1, 20);
        await _pace.WaitAsync(cancellationToken).ConfigureAwait(false);
        try
        {
            var wait = _next - DateTime.UtcNow;
            if (wait > TimeSpan.Zero)
            {
                await Task.Delay(wait, cancellationToken).ConfigureAwait(false);
            }

            _next = DateTime.UtcNow.AddMilliseconds(1000.0 / rps);
        }
        finally
        {
            _pace.Release();
        }
    }

    /// <summary>
    /// "Season 2" / "Specials" in the device's language, when the server named the season itself.
    /// </summary>
    private static string? SeasonName(Season season, string lang)
    {
        var n = season.IndexNumber;
        if (n is null || !GenericName().IsMatch(season.Name ?? string.Empty) && season.Name is not ("Specials" or "Special"))
        {
            return null;
        }

        if (n == 0)
        {
            return lang switch
            {
                "fr" => "Épisodes spéciaux", "es" => "Especiales", "de" => "Specials", "it" => "Speciali",
                "pt" => "Especiais", "nl" => "Specials", _ => null,
            };
        }

        var word = lang switch
        {
            "fr" => "Saison", "es" => "Temporada", "de" => "Staffel", "it" => "Stagione", "pt" => "Temporada",
            "nl" => "Seizoen", "sv" => "Säsong", "da" => "Sæson", "no" => "Sesong", "fi" => "Kausi", "pl" => "Sezon",
            _ => null,
        };
        return word is null ? null : word + " " + n.Value.ToString(System.Globalization.CultureInfo.InvariantCulture);
    }

    private static string? Clean(string? s)
    {
        s = s?.Trim();
        return string.IsNullOrEmpty(s) ? null : s;
    }

    [GeneratedRegex(@"^\p{L}+\.?\s*\d+$", RegexOptions.CultureInvariant)]
    private static partial Regex GenericName();
}
