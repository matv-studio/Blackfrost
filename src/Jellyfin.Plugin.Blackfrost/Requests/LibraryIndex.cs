using Jellyfin.Data.Enums;
using MediaBrowser.Controller.Entities;
using MediaBrowser.Controller.Entities.TV;
using MediaBrowser.Controller.Library;
using MediaBrowser.Model.Entities;

namespace Jellyfin.Plugin.Blackfrost.Requests;

/// <summary>
/// The films and series the server holds, by identifier. Read once, then again only after the library changed.
/// </summary>
public sealed class LibraryIndex
{
    private readonly ILibraryManager _library;
    private readonly object _one = new();
    private volatile Snapshot? _now;

    /// <summary>
    /// Initializes a new instance of the <see cref="LibraryIndex"/> class.
    /// </summary>
    /// <param name="library">Library manager.</param>
    public LibraryIndex(ILibraryManager library)
    {
        _library = library;
    }

    /// <summary>
    /// Forgets what was read: something changed.
    /// </summary>
    public void Drop() => _now = null;

    /// <summary>
    /// What the library holds of a title.
    /// </summary>
    /// <param name="kind">"movie" or "series".</param>
    /// <param name="tmdb">TMDB id.</param>
    /// <param name="imdb">IMDb id.</param>
    /// <param name="tvdb">TheTVDB id.</param>
    /// <returns>Its items (a title can be in two libraries).</returns>
    public IReadOnlyList<HeldTitle> Find(string kind, int tmdb, string? imdb, string? tvdb)
        => Now().Titles.Where(t => t.Kind == kind && (t.Tmdb == tmdb || Same(t.Imdb, imdb) || (kind == "series" && Same(t.Tvdb, tvdb)))).ToArray();

    /// <summary>
    /// Another entry of the library for the same work: the same IMDb id on the other side (a film also listed as a
    /// series), else the same name and year.
    /// </summary>
    /// <param name="t">A title of TMDB.</param>
    /// <returns>The entry and whether an identifier proves it, or null.</returns>
    public (HeldTitle Title, bool Sure)? Twin(TmdbTitle t)
    {
        var all = Now().Titles;
        var sure = all.FirstOrDefault(x => !(x.Kind == t.Kind && x.Tmdb == t.Id) && Same(x.Imdb, t.Imdb));
        if (sure is not null)
        {
            return (sure, true);
        }

        var like = all.FirstOrDefault(x => !(x.Kind == t.Kind && x.Tmdb == t.Id) && !Differ(x.Imdb, t.Imdb) && Titles.Alike([x.Name, x.Original], x.Year, [t.Name, t.Original], t.Year));
        return like is null ? null : (like, false);
    }

    /// <summary>
    /// How many episodes of each season are here.
    /// </summary>
    /// <param name="held">The series' items.</param>
    /// <returns>Season number → episodes.</returns>
    public IReadOnlyDictionary<int, int> Episodes(IReadOnlyList<HeldTitle> held)
    {
        var now = Now();
        var sum = new Dictionary<int, HashSet<int>>();
        foreach (var h in held)
        {
            foreach (var (season, numbers) in now.Episodes.GetOrAdd(h.Id, Read))
            {
                (sum.TryGetValue(season, out var s) ? s : sum[season] = []).UnionWith(numbers);
            }
        }

        return sum.ToDictionary(x => x.Key, x => x.Value.Count);
    }

    /// <summary>
    /// Whether two identifiers are both known and the same.
    /// </summary>
    /// <param name="a">One.</param>
    /// <param name="b">The other.</param>
    /// <returns>True when they are.</returns>
    public static bool Same(string? a, string? b) => !string.IsNullOrEmpty(a) && string.Equals(a, b, StringComparison.OrdinalIgnoreCase);

    /// <summary>
    /// Whether two identifiers are both known and different: two works, whatever their titles.
    /// </summary>
    /// <param name="a">One.</param>
    /// <param name="b">The other.</param>
    /// <returns>True when they are.</returns>
    public static bool Differ(string? a, string? b) => !string.IsNullOrEmpty(a) && !string.IsNullOrEmpty(b) && !string.Equals(a, b, StringComparison.OrdinalIgnoreCase);

    private Snapshot Now()
    {
        if (_now is { } n)
        {
            return n;
        }

        lock (_one)
        {
            if (_now is { } again)
            {
                return again;
            }

            var s = new Snapshot();
            _now = s;   // first: a change during the reading drops it
            try
            {
                s.Titles = _library.GetItemList(new InternalItemsQuery { IncludeItemTypes = [BaseItemKind.Movie, BaseItemKind.Series], Recursive = true, IsVirtualItem = false })
                    .Select(i => new HeldTitle(
                        i.Id,
                        i is Series ? "series" : "movie",
                        int.TryParse(i.GetProviderId(MetadataProvider.Tmdb), out var id) ? id : 0,
                        i.GetProviderId(MetadataProvider.Imdb),
                        i.GetProviderId(MetadataProvider.Tvdb),
                        i.Name,
                        i.OriginalTitle,
                        i.ProductionYear))
                    .ToArray();
            }
            catch
            {
                Drop();
                throw;
            }
            finally
            {
                s.Ready.Set();
            }

            return s;
        }
    }

    private Dictionary<int, HashSet<int>> Read(Guid series)
    {
        var d = new Dictionary<int, HashSet<int>>();
        foreach (var e in _library.GetItemList(new InternalItemsQuery { IncludeItemTypes = [BaseItemKind.Episode], AncestorIds = [series], Recursive = true, IsVirtualItem = false }).OfType<Episode>())
        {
            if (e.ParentIndexNumber is not { } season || e.IndexNumber is not { } first)
            {
                continue;
            }

            var s = d.TryGetValue(season, out var x) ? x : d[season] = [];
            for (var n = first; n <= Math.Min(first + 50, Math.Max(first, e.IndexNumberEnd ?? first)); n++)   // one file, several episodes
            {
                s.Add(n);
            }
        }

        return d;
    }

    private sealed class Snapshot
    {
        private HeldTitle[] _titles = [];

        public ManualResetEventSlim Ready { get; } = new();

        public HeldTitle[] Titles
        {
            get
            {
                Ready.Wait(TimeSpan.FromSeconds(60));
                return _titles;
            }

            set => _titles = value;
        }

        public System.Collections.Concurrent.ConcurrentDictionary<Guid, Dictionary<int, HashSet<int>>> Episodes { get; } = new();
    }
}

/// <summary>
/// A film or series of the library.
/// </summary>
/// <param name="Id">Item id.</param>
/// <param name="Kind">"movie" or "series".</param>
/// <param name="Tmdb">TMDB id, 0 when unknown.</param>
/// <param name="Imdb">IMDb id.</param>
/// <param name="Tvdb">TheTVDB id.</param>
/// <param name="Name">Title.</param>
/// <param name="Original">Original title.</param>
/// <param name="Year">Year.</param>
public sealed record HeldTitle(Guid Id, string Kind, int Tmdb, string? Imdb, string? Tvdb, string Name, string? Original, int? Year);
