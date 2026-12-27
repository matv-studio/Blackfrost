using MediaBrowser.Controller.Library;
using MediaBrowser.Controller.Entities;
using Microsoft.Extensions.Logging;

namespace Jellyfin.Plugin.Blackfrost.Requests;

/// <summary>
/// What can be asked for, what is asked for, and what has arrived.
/// </summary>
public sealed class RequestService
{
    private const int MaxTitles = 2000;
    private readonly RequestStore _store;
    private readonly LibraryIndex _index;
    private readonly Tmdb _tmdb;
    private readonly ILibraryManager _library;
    private readonly IUserManager _users;
    private readonly ILogger<RequestService> _logger;
    private readonly SemaphoreSlim _sweep = new(1, 1);
    private int _dirty = 1;

    /// <summary>
    /// Initializes a new instance of the <see cref="RequestService"/> class.
    /// </summary>
    /// <param name="store">Store.</param>
    /// <param name="index">Library index.</param>
    /// <param name="tmdb">TMDB.</param>
    /// <param name="library">Library manager.</param>
    /// <param name="users">User manager.</param>
    /// <param name="logger">Logger.</param>
    public RequestService(RequestStore store, LibraryIndex index, Tmdb tmdb, ILibraryManager library, IUserManager users, ILogger<RequestService> logger)
    {
        _store = store;
        _index = index;
        _tmdb = tmdb;
        _library = library;
        _users = users;
        _logger = logger;
    }

    /// <summary>
    /// The library changed: the next look checks what has arrived.
    /// </summary>
    public void Changed()
    {
        _index.Drop();
        Interlocked.Exchange(ref _dirty, 1);
    }

    /// <summary>
    /// Everything asked for, the newest first.
    /// </summary>
    /// <param name="me">The reader.</param>
    /// <param name="admin">Whether the reader is an administrator.</param>
    /// <param name="lang">Language of the titles.</param>
    /// <param name="ct">Cancellation token.</param>
    /// <returns>The list.</returns>
    public async Task<IReadOnlyList<AskedView>> ListAsync(Guid me, bool admin, string lang, CancellationToken ct)
    {
        await SweepAsync(false, ct).ConfigureAwait(false);
        var list = _store.All();
        await NameAsync(list.Where(t => !t.Texts.ContainsKey(lang) || t.Backdrop is null).ToArray(), lang, ct).ConfigureAwait(false);
        return _store.All().OrderByDescending(t => t.Asks.Count == 0 ? DateTime.MinValue : t.Asks.Max(a => a.At)).Select(t => View(t, me, admin, lang)).ToArray();
    }

    /// <summary>
    /// Titles of TMDB, each with where it stands here.
    /// </summary>
    /// <param name="text">What was typed.</param>
    /// <param name="me">The reader.</param>
    /// <param name="lang">Language.</param>
    /// <param name="ct">Cancellation token.</param>
    /// <returns>The titles.</returns>
    public async Task<IReadOnlyList<FoundView>> SearchAsync(string text, Guid me, string lang, CancellationToken ct)
    {
        await SweepAsync(false, ct).ConfigureAwait(false);
        var found = await _tmdb.SearchAsync(text, lang, ct).ConfigureAwait(false);
        var asked = _store.All();
        using var gate = new SemaphoreSlim(6);
        return await Task.WhenAll(found.Select(async t =>
        {
            var held = _index.Find(t.Kind, t.Id, null, null);
            var ask = asked.Find(a => a.Kind == t.Kind && a.Tmdb == t.Id);
            var v = new FoundView(t.Kind, t.Id, t.Name, t.Year, t.Poster, "can", false, Visible(held, me), Backdrop: t.Backdrop);
            if (t.Kind == "movie")
            {
                return v with { State = held.Count > 0 ? "have" : ask is not null ? "asked" : "can" };
            }

            if (held.Count == 0 && ask is null)
            {
                return v;
            }

            // a series known here: which seasons are left to ask for
            await gate.WaitAsync(ct).ConfigureAwait(false);
            try
            {
                var full = await _tmdb.GetAsync(t.Kind, t.Id, lang, ct).ConfigureAwait(false);
                var s = full is null ? [] : Seasons(full, held, ask, me);
                return Stand(v, s);
            }
            catch (TmdbException)
            {
                return v with { Partly = held.Count > 0 };
            }
            finally
            {
                gate.Release();
            }
        })).ConfigureAwait(false);
    }

    /// <summary>
    /// Everything a title's page shows.
    /// </summary>
    /// <param name="kind">"movie" or "series".</param>
    /// <param name="id">TMDB id.</param>
    /// <param name="me">The reader.</param>
    /// <param name="admin">Whether the reader is an administrator.</param>
    /// <param name="lang">Language of the title.</param>
    /// <param name="text">Language of the summary and the rest.</param>
    /// <param name="ct">Cancellation token.</param>
    /// <returns>The title, or null.</returns>
    public async Task<TitleView?> TitleAsync(string kind, int id, Guid me, bool admin, string lang, string text, CancellationToken ct)
    {
        await SweepAsync(false, ct).ConfigureAwait(false);
        var t = await _tmdb.GetAsync(kind, id, lang, ct).ConfigureAwait(false);
        if (t is null || t.Id != id)
        {
            return null;
        }

        var more = t.More;
        if (text != lang && await _tmdb.GetAsync(kind, id, text, ct).ConfigureAwait(false) is { } other)
        {
            more = other.More;
        }

        var held = _index.Find(kind, id, t.Imdb, t.Tvdb);
        var ask = _store.All().Find(a => a.Kind == kind && a.Tmdb == id);
        var seasons = kind == "series" ? Seasons(t, held, ask, me) : [];
        var v = new FoundView(kind, id, t.Name, t.Year, t.Poster, held.Count > 0 ? "have" : ask is not null ? "asked" : "can", false, Visible(held, me), Backdrop: t.Backdrop);
        return new TitleView(kind == "movie" ? v : Stand(v, seasons), t.Original, t.Imdb, more, seasons, ask is null ? null : View(ask, me, admin, lang));
    }

    /// <summary>
    /// Gives somebody's request to another account; its date stays.
    /// </summary>
    /// <param name="kind">"movie" or "series".</param>
    /// <param name="id">TMDB id.</param>
    /// <param name="from">Whose request it is.</param>
    /// <param name="to">Whose it becomes.</param>
    /// <returns>False when there is no such request or account.</returns>
    public bool Assign(string kind, int id, Guid from, Guid to)
        => _users.GetUserById(to) is not null && _store.Change<bool>(list =>
        {
            var t = list.Find(a => a.Kind == kind && a.Tmdb == id);
            var a = t?.Asks.Find(x => x.User == from);
            if (t is null || a is null)
            {
                return (false, false);
            }

            if (from == to)
            {
                return (false, true);
            }

            if (t.Asks.Find(x => x.User == to) is { } b)   // that person already asked for other seasons: one request
            {
                b.Seasons = [.. b.Seasons.Union(a.Seasons).Order()];
                b.At = a.At < b.At ? a.At : b.At;
                t.Asks.Remove(a);
            }
            else
            {
                a.User = to;
            }

            return (true, true);
        });

    /// <summary>
    /// The seasons of a series and where each stands.
    /// </summary>
    /// <param name="id">TMDB id.</param>
    /// <param name="me">The reader.</param>
    /// <param name="lang">Language.</param>
    /// <param name="ct">Cancellation token.</param>
    /// <returns>The series, or null.</returns>
    public async Task<SeriesView?> SeriesAsync(int id, Guid me, string lang, CancellationToken ct)
    {
        var t = await _tmdb.GetAsync("series", id, lang, ct).ConfigureAwait(false);
        if (t is null)
        {
            return null;
        }

        var ask = _store.All().Find(a => a.Kind == "series" && a.Tmdb == id);
        return new SeriesView(t.Id, t.Name, t.Year, t.Poster, Seasons(t, _index.Find("series", id, t.Imdb, t.Tvdb), ask, me));
    }

    /// <summary>
    /// Asks for a title, or changes the seasons one asked for.
    /// </summary>
    /// <param name="kind">"movie" or "series".</param>
    /// <param name="id">TMDB id.</param>
    /// <param name="seasons">Seasons wanted (series).</param>
    /// <param name="anyway">The person has seen that it looks like another title and says it is not.</param>
    /// <param name="me">Who asks.</param>
    /// <param name="lang">Language.</param>
    /// <param name="ct">Cancellation token.</param>
    /// <returns>What happened.</returns>
    public async Task<AskResult> AskAsync(string kind, int id, int[] seasons, bool anyway, Guid me, string lang, CancellationToken ct)
    {
        var t = await _tmdb.GetAsync(kind, id, lang, ct).ConfigureAwait(false);
        if (t is null || t.Id != id)
        {
            return new AskResult("missing");
        }

        var held = _index.Find(kind, id, t.Imdb, t.Tvdb);
        if (kind == "movie" && held.Count > 0)
        {
            return new AskResult("have", Item: Visible(held, me));
        }

        if (held.Count == 0 && _index.Twin(t) is { } twin && (twin.Sure || !anyway))
        {
            return new AskResult(twin.Sure ? "have" : "like", new TwinView(twin.Title.Name, twin.Title.Year, twin.Title.Kind, null, Visible([twin.Title], me), true));
        }

        return _store.Change<AskResult>(list =>
        {
            var here = list.Find(a => a.Kind == kind && a.Tmdb == id);
            if (here is null)
            {
                var same = list.Find(a => (LibraryIndex.Same(a.Imdb, t.Imdb) || (a.Kind == kind && LibraryIndex.Same(a.Tvdb, t.Tvdb))));
                var like = same is not null || anyway ? null : list.Find(a => !LibraryIndex.Differ(a.Imdb, t.Imdb) && Titles.Alike(a.Texts.Values.Select(x => x.Name).Append(a.Original), a.Year, [t.Name, t.Original], t.Year));
                if ((same ?? like) is { } other)
                {
                    var text = Text(other, lang);
                    return (false, new AskResult(same is null ? "like" : "asked", new TwinView(text.Name, other.Year, other.Kind, text.Poster, null, false)));
                }

                if (list.Count >= MaxTitles)
                {
                    return (false, new AskResult("full"));
                }
            }
            else if (kind == "movie")
            {
                return (false, new AskResult("asked"));
            }

            int[] wanted = [];
            if (kind == "series")
            {
                // what is neither here nor asked by somebody else
                var open = Seasons(t, held, here, me).Where(s => s.State is "can" or "part" or "soon" || s.Mine).Select(s => s.Number).ToHashSet();
                wanted = seasons.Distinct().Where(open.Contains).Order().ToArray();
                if (wanted.Length == 0)
                {
                    return (false, new AskResult("none"));
                }
            }

            if (here is null)
            {
                list.Add(here = new AskedTitle { Kind = kind, Tmdb = id });
            }

            here.Imdb = t.Imdb;
            here.Tvdb = t.Tvdb;
            here.Original = t.Original;
            here.Year = t.Year;
            here.Backdrop = t.Backdrop ?? string.Empty;
            here.Texts[lang] = new AskedText(t.Name, t.Poster);
            var mine = here.Asks.Find(a => a.User == me);
            if (mine is null)
            {
                here.Asks.Add(mine = new Ask { User = me, At = DateTime.UtcNow });
            }

            mine.Seasons = wanted;
            return (true, new AskResult("ok"));
        });
    }

    /// <summary>
    /// Takes a request back.
    /// </summary>
    /// <param name="kind">"movie" or "series".</param>
    /// <param name="id">TMDB id.</param>
    /// <param name="me">Who removes: only their own request…</param>
    /// <param name="everyone">…or, for an administrator, the title for everybody.</param>
    /// <returns>Whether something was removed.</returns>
    public bool Remove(string kind, int id, Guid me, bool everyone)
        => _store.Change<bool>(list =>
        {
            var t = list.Find(a => a.Kind == kind && a.Tmdb == id);
            var n = t?.Asks.RemoveAll(a => everyone || a.User == me) ?? 0;
            if (t is { Asks.Count: 0 })
            {
                list.Remove(t);
            }

            return (n > 0, n > 0);
        });

    /// <summary>
    /// Takes off the list what the library now holds.
    /// </summary>
    /// <param name="always">Even when no change was seen (new episodes may have aired).</param>
    /// <param name="ct">Cancellation token.</param>
    /// <returns>A task.</returns>
    public async Task SweepAsync(bool always, CancellationToken ct)
    {
        if (Interlocked.Exchange(ref _dirty, 0) == 0 && !always)
        {
            return;
        }

        await _sweep.WaitAsync(ct).ConfigureAwait(false);
        try
        {
            var done = new List<(string Kind, int Id, int[] Seasons)>();
            foreach (var t in _store.All())
            {
                var held = _index.Find(t.Kind, t.Tmdb, t.Imdb, t.Tvdb);
                if (held.Count == 0)
                {
                    continue;
                }

                if (t.Kind == "movie")
                {
                    done.Add((t.Kind, t.Tmdb, []));
                    continue;
                }

                try
                {
                    if (await _tmdb.GetAsync(t.Kind, t.Tmdb, "en", ct).ConfigureAwait(false) is { } full)
                    {
                        var arrived = Seasons(full, held, null, Guid.Empty).Where(s => s.State == "have").Select(s => s.Number).ToArray();
                        if (arrived.Length > 0)
                        {
                            done.Add((t.Kind, t.Tmdb, arrived));
                        }
                    }
                }
                catch (TmdbException)
                {
                    Interlocked.Exchange(ref _dirty, 1);   // again next time
                }
            }

            if (done.Count > 0)
            {
                _store.Change<int>(list => (Take(list, done) > 0, 0));
            }
        }
        catch
        {
            Interlocked.Exchange(ref _dirty, 1);
            throw;
        }
        finally
        {
            _sweep.Release();
        }
    }

    // where a whole series stands, from its seasons
    private static FoundView Stand(FoundView v, List<SeasonView> s)
    {
        var main = s.Where(x => x.Number > 0).ToArray();
        var open = main.Where(x => x.State is "can" or "part" or "soon").ToArray();   // a season only announced counts: it can be asked for
        return v with
        {
            Next = open.Length == 1 && open[0].Have == 0 && main.Any(x => x.State == "have") ? open[0].Number : null,
            NextSoon = open.Length == 1 && open[0].State == "soon",
            State = open.Length > 0 ? "can" : main.Any(x => x.State == "asked") ? "asked" : main.Length > 0 ? "have" : "can",
            Partly = main.Any(x => x.Have > 0),
        };
    }

    private static AskedText Text(AskedTitle t, string lang)
        => t.Texts.TryGetValue(lang, out var x) || t.Texts.TryGetValue("en", out x) ? x : t.Texts.Values.FirstOrDefault() ?? new AskedText(t.Original, null);

    // a season is here once every episode aired so far is
    private List<SeasonView> Seasons(TmdbTitle t, IReadOnlyList<HeldTitle> held, AskedTitle? ask, Guid me)
    {
        var have = held.Count == 0 ? new Dictionary<int, int>() : _index.Episodes(held);
        return t.Seasons.Where(s => s.Episodes > 0 || s.Number > 0).Select(s =>
        {
            var n = have.GetValueOrDefault(s.Number);
            var by = ask?.Asks.Find(a => a.Seasons.Contains(s.Number));
            var state = s.Aired > 0 && n >= s.Aired ? "have" : by is not null ? "asked" : s.Aired == 0 ? "soon" : n > 0 ? "part" : "can";
            return new SeasonView(s.Number, s.Name, s.Year, s.Episodes, n, state, state == "asked" ? Who(by!) : null, state == "asked" && by!.User == me, s.Poster);
        }).ToList();
    }

    private int Take(List<AskedTitle> list, List<(string Kind, int Id, int[] Seasons)> done)
    {
        var n = 0;
        foreach (var (kind, id, seasons) in done)
        {
            var t = list.Find(a => a.Kind == kind && a.Tmdb == id);
            if (t is null)
            {
                continue;
            }

            foreach (var a in t.Asks.ToArray())
            {
                var left = a.Seasons.Except(seasons).ToArray();
                if (kind == "series" && left.Length == a.Seasons.Length)
                {
                    continue;
                }

                n++;
                a.Seasons = left;
                if (left.Length == 0)
                {
                    t.Asks.Remove(a);
                }
            }

            if (t.Asks.Count == 0)
            {
                list.Remove(t);
                _logger.LogInformation("Blackfrost: {Title} has arrived, off the requests", t.Original);
            }
        }

        return n;
    }

    // a language nobody had looked in yet
    private async Task NameAsync(AskedTitle[] titles, string lang, CancellationToken ct)
    {
        if (titles.Length == 0)
        {
            return;
        }

        using var gate = new SemaphoreSlim(6);
        var texts = await Task.WhenAll(titles.Select(async t =>
        {
            await gate.WaitAsync(ct).ConfigureAwait(false);
            try
            {
                return (t.Kind, t.Tmdb, Full: await _tmdb.GetAsync(t.Kind, t.Tmdb, lang, ct).ConfigureAwait(false));
            }
            catch (TmdbException)
            {
                return (t.Kind, t.Tmdb, null);
            }
            finally
            {
                gate.Release();
            }
        })).ConfigureAwait(false);
        _store.Change<int>(list =>
        {
            var n = 0;
            foreach (var (kind, id, full) in texts)
            {
                if (full is not null && list.Find(a => a.Kind == kind && a.Tmdb == id) is { } t)
                {
                    t.Texts[lang] = new AskedText(full.Name, full.Poster);
                    t.Backdrop = full.Backdrop ?? string.Empty;
                    n++;
                }
            }

            return (n > 0, 0);
        });
    }

    private AskedView View(AskedTitle t, Guid me, bool admin, string lang)
    {
        var x = Text(t, lang);
        var mine = t.Asks.Find(a => a.User == me);
        return new AskedView(t.Kind, t.Tmdb, x.Name, t.Year, x.Poster, t.Asks.SelectMany(a => a.Seasons).Distinct().OrderBy(n => n == 0 ? int.MaxValue : n).ToArray(), t.Asks.ConvertAll(Who), mine is not null, mine?.Seasons ?? [], admin, t.Backdrop);
    }

    private PersonView Who(Ask a)
    {
        var u = _users.GetUserById(a.User);
        return new PersonView(a.User.ToString("N"), u?.Username ?? string.Empty, u?.ProfileImage is null ? null : u.ProfileImage.LastModified.Ticks.ToString("x", System.Globalization.CultureInfo.InvariantCulture), a.At, a.Seasons);
    }

    // the item to open, only when this person may see it
    private string? Visible(IReadOnlyList<HeldTitle> held, Guid me)
    {
        if (held.Count == 0 || _users.GetUserById(me) is not { } user)
        {
            return null;
        }

        var h = held.FirstOrDefault(x => _library.GetItemById<BaseItem>(x.Id, user) is not null);
        return h?.Id.ToString("N");
    }
}

/// <summary>A person who asked.</summary>
/// <param name="Id">Account.</param>
/// <param name="Name">Name, empty when the account is gone.</param>
/// <param name="Image">Mark of the picture, null without one.</param>
/// <param name="At">When.</param>
/// <param name="Seasons">Seasons.</param>
public sealed record PersonView(string Id, string Name, string? Image, DateTime At, int[] Seasons);

/// <summary>A title asked for.</summary>
/// <param name="Kind">"movie" or "series".</param>
/// <param name="Id">TMDB id.</param>
/// <param name="Name">Title.</param>
/// <param name="Year">Year.</param>
/// <param name="Poster">Poster path.</param>
/// <param name="Seasons">Seasons still awaited, all people together.</param>
/// <param name="People">Who asked.</param>
/// <param name="Mine">Whether the reader is one of them.</param>
/// <param name="MySeasons">The reader's seasons.</param>
/// <param name="Admin">Whether the reader may remove it for everybody.</param>
/// <param name="Backdrop">Wide picture's path.</param>
public sealed record AskedView(string Kind, int Id, string Name, int? Year, string? Poster, int[] Seasons, List<PersonView> People, bool Mine, int[] MySeasons, bool Admin, string? Backdrop);

/// <summary>A title found.</summary>
/// <param name="Kind">"movie" or "series".</param>
/// <param name="Id">TMDB id.</param>
/// <param name="Name">Title.</param>
/// <param name="Year">Year.</param>
/// <param name="Poster">Poster path.</param>
/// <param name="State">"can", "asked" or "have".</param>
/// <param name="Partly">Some seasons are here.</param>
/// <param name="Item">The library's item, when the reader may open it.</param>
/// <param name="Next">The only season left to ask for, when the others are here.</param>
/// <param name="NextSoon">It has not started yet.</param>
/// <param name="Backdrop">Wide picture's path.</param>
public sealed record FoundView(string Kind, int Id, string Name, int? Year, string? Poster, string State, bool Partly, string? Item, int? Next = null, bool NextSoon = false, string? Backdrop = null);

/// <summary>A title's page.</summary>
/// <param name="Title">The title and where it stands.</param>
/// <param name="Original">Original title.</param>
/// <param name="Imdb">IMDb id.</param>
/// <param name="More">Summary, people, pictures.</param>
/// <param name="Seasons">Seasons (series).</param>
/// <param name="Asked">The request, if there is one.</param>
public sealed record TitleView(FoundView Title, string Original, string? Imdb, TmdbMore More, List<SeasonView> Seasons, AskedView? Asked);

/// <summary>A series and its seasons.</summary>
/// <param name="Id">TMDB id.</param>
/// <param name="Name">Title.</param>
/// <param name="Year">Year.</param>
/// <param name="Poster">Poster path.</param>
/// <param name="Seasons">Seasons.</param>
public sealed record SeriesView(int Id, string Name, int? Year, string? Poster, List<SeasonView> Seasons);

/// <summary>A season.</summary>
/// <param name="Number">Number, 0 for the specials.</param>
/// <param name="Name">Name.</param>
/// <param name="Year">Year.</param>
/// <param name="Episodes">Episodes.</param>
/// <param name="Have">Episodes here.</param>
/// <param name="State">"have", "asked", "part" (some episodes are here), "soon" (nothing aired yet) or "can".</param>
/// <param name="By">Who asked for it.</param>
/// <param name="Mine">Whether it is the reader.</param>
/// <param name="Poster">Poster path.</param>
public sealed record SeasonView(int Number, string Name, int? Year, int Episodes, int Have, string State, PersonView? By, bool Mine, string? Poster);

/// <summary>The other entry for what looks like the same work.</summary>
/// <param name="Name">Title.</param>
/// <param name="Year">Year.</param>
/// <param name="Kind">"movie" or "series".</param>
/// <param name="Poster">Poster path (requests).</param>
/// <param name="Item">The library's item, when the reader may open it.</param>
/// <param name="Held">In the library; otherwise asked for.</param>
public sealed record TwinView(string Name, int? Year, string Kind, string? Poster, string? Item, bool Held);

/// <summary>What a request became.</summary>
/// <param name="Status">"ok", "have", "asked", "like" (looks like another title: to be confirmed), "none", "missing" or "full".</param>
/// <param name="Twin">The other title.</param>
/// <param name="Item">The library's item.</param>
public sealed record AskResult(string Status, TwinView? Twin = null, string? Item = null);
