using System.Collections;
using System.Globalization;
using System.Reflection;
using Microsoft.Extensions.Logging;

namespace Jellyfin.Plugin.Blackfrost.Requests;

/// <summary>
/// TMDB through the client Jellyfin already has (its key or the administrator's, its cache of one hour).
/// That class is not in the packages a plugin compiles against: it is called by name, and each argument is matched by
/// its parameter's name, so that one more parameter in a later Jellyfin breaks nothing.
/// </summary>
public sealed partial class Tmdb
{
    private const string TypeName = "MediaBrowser.Providers.Plugins.Tmdb.TmdbClientManager, MediaBrowser.Providers";
    private readonly IServiceProvider _services;
    private readonly ILogger<Tmdb> _logger;

    /// <summary>
    /// Initializes a new instance of the <see cref="Tmdb"/> class.
    /// </summary>
    /// <param name="services">The server's services.</param>
    /// <param name="logger">Logger.</param>
    public Tmdb(IServiceProvider services, ILogger<Tmdb> logger)
    {
        _services = services;
        _logger = logger;
    }

    /// <summary>
    /// Films and series whose title matches, the closest first.
    /// </summary>
    /// <param name="typed">What was typed; a year at the end is understood ("dune 2021"), and between brackets it is the
    /// only one wanted ("dune (2021)").</param>
    /// <param name="lang">Two-letter language of the titles.</param>
    /// <param name="ct">Cancellation token.</param>
    /// <returns>The titles found.</returns>
    public async Task<IReadOnlyList<TmdbTitle>> SearchAsync(string typed, string lang, CancellationToken ct)
    {
        // "(2021)": only that year. A bracket still being typed counts for nothing
        var only = OnlyYear().Match(typed);
        var text = only.Success ? typed[..only.Index].Trim() + " " + only.Groups[1].Value : OpenBracket().Replace(typed, string.Empty).Trim();
        if (text.Length == 0 || (only.Success && only.Index == 0))
        {
            return [];
        }

        var calls = new List<Task<IReadOnlyList<TmdbTitle>>> { FindAsync("movie", text, 0, lang, ct), FindAsync("series", text, 0, lang, ct) };
        var cut = text.LastIndexOf(' ');
        var bare = text;
        if (cut > 0 && text.Length - cut == 5 && int.TryParse(text.AsSpan(cut + 1), NumberStyles.None, CultureInfo.InvariantCulture, out var year) && year is > 1880 and < 2100)
        {
            bare = text[..cut].Trim();
            calls.Add(FindAsync("movie", bare, year, lang, ct));
            calls.Add(FindAsync("series", bare, year, lang, ct));
        }
        else
        {
            year = 0;
        }

        // TMDB answers films and series apart, in its own order. One list: the exact title, the right year and the words
        // as typed count, then how well known the title is, then TMDB's order
        double Score(TmdbTitle t, int rank)
        {
            string[] names = [Titles.Words(t.Name), Titles.Words(t.Original)];
            string[] wanted = [Titles.Words(text), Titles.Words(bare)];
            return (names.Intersect(wanted).Any() ? 3 : 0)
                + (names.Any(n => wanted.Any(w => w.Trim().Length > 0 && n.Contains(w, StringComparison.Ordinal))) ? 2 : 0)
                + (year > 0 && t.Year == year ? 4 : 0) + Math.Log2(1 + Math.Max(0, t.Popularity)) - (rank * .15);
        }

        var found = (await Task.WhenAll(calls).ConfigureAwait(false))
            .SelectMany(l => l.Select((t, i) => (Title: t, Score: Score(t, i))))
            .GroupBy(x => (x.Title.Kind, x.Title.Id))
            .Select(g => g.MaxBy(x => x.Score))
            .Where(x => (!only.Success || x.Title.Year == year) && !Broken(x.Title, bare))
            .OrderByDescending(x => x.Score)
            .Select(x => x.Title)
            .Take(42)
            .ToArray();

        // no title in this language: TMDB gives the original one, unreadable when it is in another alphabet. The
        // English one then
        if (found.Any(t => Foreign(t.Name, lang)))
        {
            try
            {
                var english = await Task.WhenAll(FindAsync("movie", bare, year, "en", ct), FindAsync("series", bare, year, "en", ct)).ConfigureAwait(false);
                foreach (var t in found.Where(t => Foreign(t.Name, lang)))
                {
                    t.Name = english.SelectMany(l => l).FirstOrDefault(e => e.Kind == t.Kind && e.Id == t.Id && !Foreign(e.Name, lang))?.Name ?? t.Name;
                }
            }
            catch (TmdbException)
            {
                // the original titles stay
            }
        }

        return found;
    }

    /// <summary>
    /// One film or series in a language, completed in English where TMDB has no text in it.
    /// </summary>
    /// <param name="kind">"movie" or "series".</param>
    /// <param name="id">TMDB id.</param>
    /// <param name="lang">Two-letter language.</param>
    /// <param name="ct">Cancellation token.</param>
    /// <returns>The title, or null when TMDB does not have it.</returns>
    public async Task<TmdbTitle?> GetAsync(string kind, int id, string lang, CancellationToken ct)
    {
        var t = await ReadAsync(kind, id, lang, ct).ConfigureAwait(false);
        if (t is null || lang == "en" || (t.More.Overview is not null && !Foreign(t.Name, lang)))
        {
            return t;
        }

        try
        {
            if (await ReadAsync(kind, id, "en", ct).ConfigureAwait(false) is { } e)
            {
                t.More.Overview ??= e.More.Overview;
                t.Name = Foreign(t.Name, lang) && !Foreign(e.Name, lang) ? e.Name : t.Name;
            }
        }
        catch (TmdbException)
        {
            // what there is
        }

        return t;
    }

    /// <summary>
    /// Whether a title is written in another alphabet than the language's: letters outside Latin, for a language in Latin.
    /// </summary>
    /// <param name="name">A title.</param>
    /// <param name="lang">Two-letter language.</param>
    /// <returns>True when it is.</returns>
    public static bool Foreign(string name, string lang)
        => lang is not ("ja" or "ko" or "zh" or "ru" or "uk" or "bg" or "sr" or "mk" or "be" or "kk" or "mn" or "el" or "ar" or "fa" or "ur" or "he" or "hi" or "mr" or "bn" or "ta" or "te" or "ml" or "kn" or "gu" or "pa" or "th" or "ka" or "hy")
            && name.Any(c => char.IsLetter(c) && c > '\u024F' && c is not (>= '\u1E00' and <= '\u1EFF'));

    // one film or series, with its identifiers elsewhere and its seasons
    private async Task<TmdbTitle?> ReadAsync(string kind, int id, string lang, CancellationToken ct)
    {
        var o = await CallAsync(kind == "movie" ? "GetMovieAsync" : "GetSeriesAsync", Args(lang, ct, ("tmdbId", id))).ConfigureAwait(false);
        if (o is null)
        {
            return null;
        }

        var t = Read(kind, o);
        More(t, o, lang);
        if (kind == "movie")
        {
            t.Imdb = Text(o, "ImdbId");
            return t;
        }

        var ids = Get(o, "ExternalIds");
        t.Imdb = Text(ids, "ImdbId");
        t.Tvdb = Text(ids, "TvdbId");
        var last = Get(o, "LastEpisodeToAir");
        int lastSeason = Number(last, "SeasonNumber"), lastEpisode = Number(last, "EpisodeNumber");
        foreach (var s in Get(o, "Seasons") as IEnumerable ?? Array.Empty<object>())
        {
            var n = Number(s, "SeasonNumber");
            var all = Number(s, "EpisodeCount");
            var from = Get(s, "AirDate") as DateTime?;

            // how many are out: every one of an earlier season, up to the last one aired in the running season
            var known = n > 0 && last is not null && lastSeason > 0;
            var aired = known ? (n < lastSeason ? all : n == lastSeason ? Math.Min(all, lastEpisode) : 0) : (from <= DateTime.UtcNow ? all : 0);
            t.Seasons.Add(new TmdbSeason(n, Text(s, "Name") ?? string.Empty, from?.Year, all, aired, Text(s, "PosterPath")));
        }

        t.Seasons.Sort((a, b) => (a.Number == 0 ? int.MaxValue : a.Number).CompareTo(b.Number == 0 ? int.MaxValue : b.Number));   // specials last
        return t;
    }

    [System.Text.RegularExpressions.GeneratedRegex(@"\(\s*((?:18|19|20)\d\d)\s*\)\s*$")]
    private static partial System.Text.RegularExpressions.Regex OnlyYear();

    [System.Text.RegularExpressions.GeneratedRegex(@"\(\s*\d{0,4}\s*$")]
    private static partial System.Text.RegularExpressions.Regex OpenBracket();

    // the letters are there but across words: "dune" in "Voyage d'une main"
    private static bool Broken(TmdbTitle t, string typed)
    {
        string word = Titles.Words(typed).TrimEnd(), key = Titles.Key(typed);
        string[] names = [t.Name, t.Original];
        return key.Length > 0 && names.Any(n => Titles.Key(n).Contains(key, StringComparison.Ordinal)) && !names.Any(n => Titles.Words(n).Contains(word, StringComparison.Ordinal));
    }

    private static Dictionary<string, object?> Args(string lang, CancellationToken ct, params (string Name, object? Value)[] more)
    {
        var d = new Dictionary<string, object?>(StringComparer.OrdinalIgnoreCase)
        {
            ["language"] = lang,
            ["imageLanguages"] = lang + ",null,en",
            ["countryCode"] = Lang.Country(lang),
            ["cancellationToken"] = ct,
        };
        foreach (var (n, v) in more)
        {
            d[n] = v;
        }

        return d;
    }

    private static TmdbTitle Read(string kind, object o)
    {
        var date = Get(o, kind == "movie" ? "ReleaseDate" : "FirstAirDate") as DateTime?;
        var original = Text(o, kind == "movie" ? "OriginalTitle" : "OriginalName");
        return new TmdbTitle
        {
            Kind = kind,
            Id = Number(o, "Id"),
            Name = Text(o, kind == "movie" ? "Title" : "Name") ?? original ?? string.Empty,
            Original = original ?? string.Empty,
            Year = date?.Year,
            Poster = Text(o, "PosterPath"),
            Backdrop = Text(o, "BackdropPath"),
            Popularity = Convert.ToDouble(Get(o, "Popularity") ?? 0d, CultureInfo.InvariantCulture),
        };
    }

    // what a title's page shows
    private static void More(TmdbTitle t, object o, string lang)
    {
        var film = t.Kind == "movie";
        var m = t.More;
        m.Overview = Text(o, "Overview");
        m.Tagline = Text(o, "Tagline");
        m.Vote = Number(o, "VoteCount") > 0 ? Math.Round(Convert.ToDouble(Get(o, "VoteAverage") ?? 0d, CultureInfo.InvariantCulture), 1) : null;
        m.Minutes = film ? Number(o, "Runtime") : List(o, "EpisodeRunTime").Select(x => Convert.ToInt32(x, CultureInfo.InvariantCulture)).FirstOrDefault();
        m.Ended = !film && Text(o, "Status") is "Ended" or "Canceled" ? (Get(o, "LastAirDate") as DateTime?)?.Year : null;
        m.Genres = Names(o, "Genres");
        m.Studios = Names(o, film ? "ProductionCompanies" : "Networks").Take(4).ToArray();
        var crew = List(Get(o, "Credits"), "Crew").ToArray();
        string[] By(Func<object, bool> which) => crew.Where(which).Select(x => Text(x, "Name")).OfType<string>().Distinct().Take(4).ToArray();
        m.Directors = film ? By(x => Text(x, "Job") == "Director") : Names(o, "CreatedBy");
        m.Writers = film ? By(x => Text(x, "Department") == "Writing") : [];
        var country = Lang.Country(lang);
        var ratings = (film ? List(Get(o, "Releases"), "Countries") : List(Get(o, "ContentRatings"), "Results"))
            .Select(x => (Country: Text(x, "Iso_3166_1"), Rating: Text(x, film ? "Certification" : "Rating"))).Where(x => x.Rating is not null).ToArray();
        m.Rating = ratings.FirstOrDefault(x => x.Country == country).Rating ?? ratings.FirstOrDefault(x => x.Country == "US").Rating;
        m.Trailer = List(Get(o, "Videos"), "Results").Where(x => Text(x, "Site") == "YouTube" && Text(x, "Type") == "Trailer")
            .OrderBy(x => Text(x, "Iso_639_1") == lang ? 0 : 1).Select(x => Text(x, "Key")).FirstOrDefault(k => k is not null && k.All(c => char.IsAsciiLetterOrDigit(c) || c is '-' or '_'));
        m.Cast = List(Get(o, "Credits"), "Cast").Take(20).Select(x => new TmdbPerson(Text(x, "Name") ?? string.Empty, Text(x, "Character"), Text(x, "ProfilePath"))).Where(x => x.Name.Length > 0).ToArray();
    }

    private static IEnumerable<object> List(object? o, string name) => (Get(o, name) as IEnumerable)?.Cast<object>() ?? [];

    private static string[] Names(object? o, string name) => List(o, name).Select(x => Text(x, "Name")).OfType<string>().Distinct().ToArray();

    private static object? Get(object? o, string name) => o?.GetType().GetProperty(name, BindingFlags.Public | BindingFlags.Instance)?.GetValue(o);

    private static int Number(object? o, string name) => Get(o, name) is { } v ? Convert.ToInt32(v, CultureInfo.InvariantCulture) : 0;

    private static string? Text(object? o, string name) => Convert.ToString(Get(o, name), CultureInfo.InvariantCulture) is { Length: > 0 } s ? s : null;

    private async Task<IReadOnlyList<TmdbTitle>> FindAsync(string kind, string text, int year, string lang, CancellationToken ct)
    {
        var o = await CallAsync(kind == "movie" ? "SearchMovieAsync" : "SearchSeriesAsync", Args(lang, ct, ("name", text), ("year", year))).ConfigureAwait(false);
        return o is IEnumerable list ? list.Cast<object>().Select(x => Read(kind, x)).Where(t => t.Id > 0 && t.Name.Length > 0).ToArray() : throw new TmdbException("No answer from TMDB");
    }

    private async Task<object?> CallAsync(string method, Dictionary<string, object?> args)
    {
        try
        {
            var type = Type.GetType(TypeName) ?? throw new MissingMemberException(TypeName);
            var client = _services.GetService(type) ?? throw new MissingMemberException(type.FullName);

            // the overload that takes the most of what is known here
            var m = type.GetMethods().Where(x => x.Name == method).OrderByDescending(x => x.GetParameters().Count(p => args.ContainsKey(p.Name!))).FirstOrDefault()
                ?? throw new MissingMethodException(type.FullName, method);
            var values = m.GetParameters().Select(p => args.TryGetValue(p.Name!, out var v) ? v : p.HasDefaultValue ? p.DefaultValue : p.ParameterType.IsValueType ? Activator.CreateInstance(p.ParameterType) : null).ToArray();
            var task = (Task)m.Invoke(client, values)!;
            await task.ConfigureAwait(false);
            return Get(task, "Result");
        }
        catch (OperationCanceledException) when (args["cancellationToken"] is CancellationToken { IsCancellationRequested: true })
        {
            throw;
        }
        catch (Exception e)
        {
            var x = e is TargetInvocationException { InnerException: { } inner } ? inner : e;
            _logger.LogWarning("Blackfrost: TMDB, {Method}: {Message}", method, x.Message);
            throw new TmdbException(x.Message, x);
        }
    }
}

/// <summary>
/// TMDB did not answer, or not as expected.
/// </summary>
public sealed class TmdbException : Exception
{
    /// <summary>
    /// Initializes a new instance of the <see cref="TmdbException"/> class.
    /// </summary>
    /// <param name="message">Message.</param>
    /// <param name="inner">Cause.</param>
    public TmdbException(string message, Exception? inner = null)
        : base(message, inner)
    {
    }
}

/// <summary>
/// A film or a series of TMDB.
/// </summary>
public sealed class TmdbTitle
{
    /// <summary>Gets or sets "movie" or "series": TMDB numbers them apart, the same number is two different titles.</summary>
    public string Kind { get; set; } = string.Empty;

    /// <summary>Gets or sets the TMDB id.</summary>
    public int Id { get; set; }

    /// <summary>Gets or sets the title.</summary>
    public string Name { get; set; } = string.Empty;

    /// <summary>Gets or sets the title in the original language.</summary>
    public string Original { get; set; } = string.Empty;

    /// <summary>Gets or sets the year.</summary>
    public int? Year { get; set; }

    /// <summary>Gets or sets the poster's path on TMDB.</summary>
    public string? Poster { get; set; }

    /// <summary>Gets or sets the backdrop's path on TMDB.</summary>
    public string? Backdrop { get; set; }

    /// <summary>Gets or sets the popularity.</summary>
    public double Popularity { get; set; }

    /// <summary>Gets or sets the IMDb id.</summary>
    public string? Imdb { get; set; }

    /// <summary>Gets or sets the TheTVDB id.</summary>
    public string? Tvdb { get; set; }

    /// <summary>Gets the seasons.</summary>
    public List<TmdbSeason> Seasons { get; } = [];

    /// <summary>Gets what the title's page shows.</summary>
    public TmdbMore More { get; } = new();
}

/// <summary>
/// The rest of what TMDB knows of a title.
/// </summary>
public sealed class TmdbMore
{
    /// <summary>Gets or sets the summary.</summary>
    public string? Overview { get; set; }

    /// <summary>Gets or sets the tagline.</summary>
    public string? Tagline { get; set; }

    /// <summary>Gets or sets the average vote, out of ten.</summary>
    public double? Vote { get; set; }

    /// <summary>Gets or sets the length, or an episode's.</summary>
    public int Minutes { get; set; }

    /// <summary>Gets or sets the year a finished series ended.</summary>
    public int? Ended { get; set; }

    /// <summary>Gets or sets the parental rating.</summary>
    public string? Rating { get; set; }

    /// <summary>Gets or sets the trailer's YouTube id.</summary>
    public string? Trailer { get; set; }

    /// <summary>Gets or sets the genres.</summary>
    public string[] Genres { get; set; } = [];

    /// <summary>Gets or sets the studios, or a series' networks.</summary>
    public string[] Studios { get; set; } = [];

    /// <summary>Gets or sets the directors, or a series' creators.</summary>
    public string[] Directors { get; set; } = [];

    /// <summary>Gets or sets the writers.</summary>
    public string[] Writers { get; set; } = [];

    /// <summary>Gets or sets the main cast.</summary>
    public TmdbPerson[] Cast { get; set; } = [];
}

/// <summary>
/// Somebody of the cast.
/// </summary>
/// <param name="Name">Name.</param>
/// <param name="Role">Role.</param>
/// <param name="Photo">Picture path.</param>
public sealed record TmdbPerson(string Name, string? Role, string? Photo);

/// <summary>
/// A season.
/// </summary>
/// <param name="Number">Its number, 0 for the specials.</param>
/// <param name="Name">Its name.</param>
/// <param name="Year">The year it starts.</param>
/// <param name="Episodes">Episodes announced.</param>
/// <param name="Aired">Episodes already out.</param>
/// <param name="Poster">Poster path.</param>
public sealed record TmdbSeason(int Number, string Name, int? Year, int Episodes, int Aired, string? Poster);

/// <summary>
/// Comparing titles.
/// </summary>
public static class Titles
{
    /// <summary>
    /// A title without case, accents, punctuation or spaces.
    /// </summary>
    /// <param name="s">A title.</param>
    /// <returns>What is left.</returns>
    public static string Key(string? s)
        => string.Concat((s ?? string.Empty).Replace("&", "and", StringComparison.Ordinal).Normalize(System.Text.NormalizationForm.FormD)
            .Where(c => char.IsLetterOrDigit(c)).Select(char.ToLowerInvariant));

    /// <summary>
    /// The words of a title, without case nor accents, between spaces: " l etoile du nord ".
    /// </summary>
    /// <param name="s">A title.</param>
    /// <returns>The words.</returns>
    public static string Words(string? s)
    {
        var plain = (s ?? string.Empty).Normalize(System.Text.NormalizationForm.FormD).Where(c => char.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark).Select(c => char.IsLetterOrDigit(c) ? char.ToLowerInvariant(c) : ' ');
        return " " + string.Join(' ', string.Concat(plain).Split(' ', StringSplitOptions.RemoveEmptyEntries)) + " ";
    }

    /// <summary>
    /// Whether two titles look like the same work: the same name, original or shown, and years at most one apart.
    /// </summary>
    /// <param name="a">Names of the first.</param>
    /// <param name="yearA">Its year.</param>
    /// <param name="b">Names of the second.</param>
    /// <param name="yearB">Its year.</param>
    /// <returns>True when they do.</returns>
    public static bool Alike(IEnumerable<string?> a, int? yearA, IEnumerable<string?> b, int? yearB)
        => yearA is { } x && yearB is { } y && Math.Abs(x - y) <= 1 && a.Select(Key).Where(k => k.Length > 0).Intersect(b.Select(Key)).Any();
}
