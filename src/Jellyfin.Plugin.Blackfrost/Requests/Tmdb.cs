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
public sealed class Tmdb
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
    /// <param name="text">What was typed; a year at the end is understood ("dune 2021").</param>
    /// <param name="lang">Two-letter language of the titles.</param>
    /// <param name="ct">Cancellation token.</param>
    /// <returns>The titles found.</returns>
    public async Task<IReadOnlyList<TmdbTitle>> SearchAsync(string text, string lang, CancellationToken ct)
    {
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
            string[] typed = [Titles.Words(text), Titles.Words(bare)];
            return (names.Intersect(typed).Any() ? 3 : 0)
                + (names.Any(n => typed.Any(w => w.Trim().Length > 0 && n.Contains(w, StringComparison.Ordinal))) ? 2 : 0)
                + (year > 0 && t.Year == year ? 4 : 0) + Math.Log2(1 + Math.Max(0, t.Popularity)) - (rank * .15);
        }

        return (await Task.WhenAll(calls).ConfigureAwait(false))
            .SelectMany(l => l.Select((t, i) => (Title: t, Score: Score(t, i))))
            .GroupBy(x => (x.Title.Kind, x.Title.Id))
            .Select(g => g.MaxBy(x => x.Score))
            .OrderByDescending(x => x.Score)
            .Select(x => x.Title)
            .Take(42)
            .ToArray();
    }

    /// <summary>
    /// One film or series, with its identifiers elsewhere and its seasons.
    /// </summary>
    /// <param name="kind">"movie" or "series".</param>
    /// <param name="id">TMDB id.</param>
    /// <param name="lang">Two-letter language.</param>
    /// <param name="ct">Cancellation token.</param>
    /// <returns>The title, or null when TMDB does not have it.</returns>
    public async Task<TmdbTitle?> GetAsync(string kind, int id, string lang, CancellationToken ct)
    {
        var o = await CallAsync(kind == "movie" ? "GetMovieAsync" : "GetSeriesAsync", Args(lang, ct, ("tmdbId", id))).ConfigureAwait(false);
        if (o is null)
        {
            return null;
        }

        var t = Read(kind, o);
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
            t.Seasons.Add(new TmdbSeason(n, Text(s, "Name") ?? string.Empty, from?.Year, all, aired));
        }

        t.Seasons.Sort((a, b) => (a.Number == 0 ? int.MaxValue : a.Number).CompareTo(b.Number == 0 ? int.MaxValue : b.Number));   // specials last
        return t;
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
            Popularity = Convert.ToDouble(Get(o, "Popularity") ?? 0d, CultureInfo.InvariantCulture),
        };
    }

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

    /// <summary>Gets or sets the popularity.</summary>
    public double Popularity { get; set; }

    /// <summary>Gets or sets the IMDb id.</summary>
    public string? Imdb { get; set; }

    /// <summary>Gets or sets the TheTVDB id.</summary>
    public string? Tvdb { get; set; }

    /// <summary>Gets the seasons.</summary>
    public List<TmdbSeason> Seasons { get; } = [];
}

/// <summary>
/// A season.
/// </summary>
/// <param name="Number">Its number, 0 for the specials.</param>
/// <param name="Name">Its name.</param>
/// <param name="Year">The year it starts.</param>
/// <param name="Episodes">Episodes announced.</param>
/// <param name="Aired">Episodes already out.</param>
public sealed record TmdbSeason(int Number, string Name, int? Year, int Episodes, int Aired);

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
