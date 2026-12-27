using System.Text.Json;
using Microsoft.Extensions.Logging;

namespace Jellyfin.Plugin.Blackfrost.Requests;

/// <summary>
/// The titles asked for, in one JSON file of the plugin's data folder.
/// </summary>
public sealed class RequestStore
{
    private static readonly JsonSerializerOptions Json = new() { WriteIndented = true };
    private readonly object _io = new();
    private readonly ILogger<RequestStore> _logger;
    private List<AskedTitle>? _list;

    /// <summary>
    /// Initializes a new instance of the <see cref="RequestStore"/> class.
    /// </summary>
    /// <param name="logger">Logger.</param>
    public RequestStore(ILogger<RequestStore> logger)
    {
        _logger = logger;
    }

    private static string FilePath => Path.Combine(Plugin.Instance!.DataFolderPath, "requests.json");

    /// <summary>
    /// A copy of the list: nothing outside changes the store without <see cref="Change{T}"/>.
    /// </summary>
    /// <returns>The titles.</returns>
    public List<AskedTitle> All()
    {
        lock (_io)
        {
            return Load().ConvertAll(t => t.Copy());
        }
    }

    /// <summary>
    /// Reads and changes the list in one go, then writes it when the function changed something.
    /// </summary>
    /// <typeparam name="T">Result type.</typeparam>
    /// <param name="change">Gets the list; returns whether to write it, and a result.</param>
    /// <returns>The result.</returns>
    public T Change<T>(Func<List<AskedTitle>, (bool Write, T Result)> change)
    {
        lock (_io)
        {
            var copy = Load().ConvertAll(t => t.Copy());
            var (write, result) = change(copy);
            if (write)
            {
                Save(copy);
                _list = copy;   // only once on disk
            }

            return result;
        }
    }

    private static void Save(List<AskedTitle> list)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(FilePath)!);
        var tmp = FilePath + ".tmp";
        File.WriteAllText(tmp, JsonSerializer.Serialize(list, Json));
        File.Move(tmp, FilePath, true);   // never half a file
    }

    private List<AskedTitle> Load()
    {
        if (_list is not null)
        {
            return _list;
        }

        if (!File.Exists(FilePath))
        {
            return _list = [];
        }

        try
        {
            return _list = JsonSerializer.Deserialize<List<AskedTitle>>(File.ReadAllText(FilePath)) ?? [];
        }
        catch (JsonException e)
        {
            var aside = FilePath + ".unreadable";
            File.Move(FilePath, aside, true);
            _logger.LogError("Blackfrost: the requests could not be read, kept as {File}: {Message}", aside, e.Message);
            return _list = [];
        }
    }
}

/// <summary>
/// A title somebody wants.
/// </summary>
public sealed class AskedTitle
{
    /// <summary>Gets or sets "movie" or "series".</summary>
    public string Kind { get; set; } = string.Empty;

    /// <summary>Gets or sets the TMDB id.</summary>
    public int Tmdb { get; set; }

    /// <summary>Gets or sets the IMDb id.</summary>
    public string? Imdb { get; set; }

    /// <summary>Gets or sets the TheTVDB id.</summary>
    public string? Tvdb { get; set; }

    /// <summary>Gets or sets the title in the original language.</summary>
    public string Original { get; set; } = string.Empty;

    /// <summary>Gets or sets the year.</summary>
    public int? Year { get; set; }

    /// <summary>Gets or sets the wide picture's path, empty when TMDB has none, null when nobody asked yet.</summary>
    public string? Backdrop { get; set; }

    /// <summary>Gets or sets the name and poster per language, as far as somebody looked at them.</summary>
    public Dictionary<string, AskedText> Texts { get; set; } = [];

    /// <summary>Gets or sets who wants it. A film has one, a series one per person, each with other seasons.</summary>
    public List<Ask> Asks { get; set; } = [];

    /// <summary>
    /// A copy.
    /// </summary>
    /// <returns>The copy.</returns>
    public AskedTitle Copy() => new()
    {
        Kind = Kind, Tmdb = Tmdb, Imdb = Imdb, Tvdb = Tvdb, Original = Original, Year = Year, Backdrop = Backdrop,
        Texts = new(Texts), Asks = Asks.ConvertAll(a => new Ask { User = a.User, At = a.At, Seasons = [.. a.Seasons] }),
    };
}

/// <summary>
/// What a language shows.
/// </summary>
/// <param name="Name">Title.</param>
/// <param name="Poster">Poster path.</param>
public sealed record AskedText(string Name, string? Poster);

/// <summary>
/// One person's request.
/// </summary>
public sealed class Ask
{
    /// <summary>Gets or sets the account.</summary>
    public Guid User { get; set; }

    /// <summary>Gets or sets when.</summary>
    public DateTime At { get; set; }

    /// <summary>Gets or sets the seasons (series only).</summary>
    public int[] Seasons { get; set; } = [];
}
