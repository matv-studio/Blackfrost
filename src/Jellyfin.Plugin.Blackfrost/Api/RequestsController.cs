using System.ComponentModel.DataAnnotations;
using Jellyfin.Plugin.Blackfrost.Requests;
using Jellyfin.Plugin.Blackfrost.Services;
using MediaBrowser.Controller.Configuration;
using MediaBrowser.Controller.Devices;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace Jellyfin.Plugin.Blackfrost.Api;

/// <summary>
/// The titles people would like to see on the server.
/// </summary>
[ApiController]
[Authorize]
[Route("Blackfrost/Requests")]
public class RequestsController : ControllerBase
{
    private readonly RequestService _requests;
    private readonly IDeviceManager _devices;
    private readonly IServerConfigurationManager _config;

    /// <summary>
    /// Initializes a new instance of the <see cref="RequestsController"/> class.
    /// </summary>
    /// <param name="requests">Requests.</param>
    /// <param name="devices">Device manager.</param>
    /// <param name="config">Server configuration.</param>
    public RequestsController(RequestService requests, IDeviceManager devices, IServerConfigurationManager config)
    {
        _requests = requests;
        _devices = devices;
        _config = config;
    }

    private bool IsAdmin => User.IsInRole("Administrator");

    /// <summary>Everything asked for.</summary>
    /// <param name="lang">Language of the titles.</param>
    /// <param name="ct">Cancellation token.</param>
    /// <returns>The list.</returns>
    [HttpGet]
    public async Task<ActionResult> List([FromQuery] string? lang, CancellationToken ct)
        => Me() is { } me ? Ok(await _requests.ListAsync(me, IsAdmin, Name(lang), ct).ConfigureAwait(false)) : Forbid();

    /// <summary>Titles of TMDB.</summary>
    /// <param name="q">What was typed.</param>
    /// <param name="lang">Language of the titles.</param>
    /// <param name="ct">Cancellation token.</param>
    /// <returns>The titles.</returns>
    [HttpGet("Search")]
    public Task<ActionResult> Search([FromQuery, Required, StringLength(200, MinimumLength = 1)] string q, [FromQuery] string? lang, CancellationToken ct)
        => Tell(async me => Ok(await _requests.SearchAsync(q.Trim(), me, Name(lang), ct).ConfigureAwait(false)));

    /// <summary>The seasons of a series.</summary>
    /// <param name="id">TMDB id.</param>
    /// <param name="lang">Language of the titles.</param>
    /// <param name="ct">Cancellation token.</param>
    /// <returns>The seasons.</returns>
    [HttpGet("Series/{id:int:min(1)}")]
    public Task<ActionResult> Series([FromRoute] int id, [FromQuery] string? lang, CancellationToken ct)
        => Tell(async me => await _requests.SeriesAsync(id, me, Name(lang), ct).ConfigureAwait(false) is { } s ? Ok(s) : NotFound());

    /// <summary>Everything a title's page shows.</summary>
    /// <param name="kind">"movie" or "series".</param>
    /// <param name="id">TMDB id.</param>
    /// <param name="lang">Language.</param>
    /// <param name="ct">Cancellation token.</param>
    /// <returns>The title.</returns>
    [HttpGet("Title/{kind:regex(^(movie|series)$)}/{id:int:min(1)}")]
    public Task<ActionResult> Title([FromRoute] string kind, [FromRoute] int id, [FromQuery] string? lang, CancellationToken ct)
        => Tell(async me => await _requests.TitleAsync(kind, id, me, IsAdmin, Name(lang), Text(lang), ct).ConfigureAwait(false) is { } t ? Ok(t) : NotFound());

    /// <summary>Gives somebody's request to another account (administrators).</summary>
    /// <param name="kind">"movie" or "series".</param>
    /// <param name="id">TMDB id.</param>
    /// <param name="from">Whose request it is.</param>
    /// <param name="to">Whose it becomes.</param>
    /// <returns>No content, 404 without such a request or account.</returns>
    [HttpPost("{kind:regex(^(movie|series)$)}/{id:int:min(1)}/Assign")]
    [Authorize(Policy = MediaBrowser.Common.Api.Policies.RequiresElevation)]
    public ActionResult Assign([FromRoute] string kind, [FromRoute] int id, [FromQuery, Required] Guid from, [FromQuery, Required] Guid to)
        => _requests.Assign(kind, id, from, to) ? NoContent() : NotFound();

    /// <summary>Asks for a title, or changes the seasons asked for.</summary>
    /// <param name="body">The title.</param>
    /// <param name="ct">Cancellation token.</param>
    /// <returns>What happened: see <see cref="AskResult"/>.</returns>
    [HttpPost]
    [RequestSizeLimit(16 * 1024)]
    public Task<ActionResult> Ask([FromBody, Required] AskBody body, CancellationToken ct)
        => Tell(async me => Ok(await _requests.AskAsync(body.Kind, body.Id, body.Seasons ?? [], body.Anyway, me, Name(body.Lang), ct).ConfigureAwait(false)));

    /// <summary>Takes a request back: one's own, or for an administrator the title for everybody.</summary>
    /// <param name="kind">"movie" or "series".</param>
    /// <param name="id">TMDB id.</param>
    /// <param name="everyone">For everybody.</param>
    /// <returns>No content, 404 when there was nothing to remove.</returns>
    [HttpDelete("{kind:regex(^(movie|series)$)}/{id:int:min(1)}")]
    public ActionResult Remove([FromRoute] string kind, [FromRoute] int id, [FromQuery] bool everyone)
        => Me() is not { } me || (everyone && !IsAdmin) ? Forbid() : _requests.Remove(kind, id, me, everyone) ? NoContent() : NotFound();

    // the same language as the library's items get: the one chosen by hand for this device on the plugin page, else
    // the display language the page sends
    private string Text(string? lang)
    {
        var cfg = Plugin.Instance!.Configuration;
        var (sent, signedIn) = DeviceLanguages.Ids(HttpContext, _devices);
        var set = DeviceLanguages.Find(cfg.Devices, sent) ?? DeviceLanguages.Find(cfg.Devices, signedIn);
        return set == DeviceLanguages.None ? Two(_config.Configuration.PreferredMetadataLanguage) : Two(set ?? lang);
    }

    // titles stay in the server's metadata language when the plugin is set not to translate them
    private string Name(string? lang) => Plugin.Instance!.Configuration.TranslateTitles ? Text(lang) : Two(_config.Configuration.PreferredMetadataLanguage);

    private static string Two(string? lang) => Lang.Normalize(lang) is { Length: 2 } l && l.All(char.IsAsciiLetterLower) ? l : "en";

    // an API key has no account behind it: nobody to ask in the name of
    private Guid? Me() => Guid.TryParse(User.Claims.FirstOrDefault(c => c.Type == "Jellyfin-UserId")?.Value, out var id) && id != Guid.Empty ? id : null;

    private async Task<ActionResult> Tell(Func<Guid, Task<ActionResult>> what)
    {
        if (Me() is not { } me)
        {
            return Forbid();
        }

        try
        {
            return await what(me).ConfigureAwait(false);
        }
        catch (TmdbException)
        {
            return StatusCode(StatusCodes.Status502BadGateway);
        }
    }

    /// <summary>
    /// A title to ask for.
    /// </summary>
    public sealed class AskBody
    {
        /// <summary>Gets or sets "movie" or "series".</summary>
        [Required]
        [RegularExpression("^(movie|series)$")]
        public string Kind { get; set; } = string.Empty;

        /// <summary>Gets or sets the TMDB id.</summary>
        [Range(1, int.MaxValue)]
        public int Id { get; set; }

        /// <summary>Gets or sets the seasons.</summary>
        [MaxLength(500)]
        public int[]? Seasons { get; set; }

        /// <summary>Gets or sets a value indicating whether a title that looks the same was seen and set aside.</summary>
        public bool Anyway { get; set; }

        /// <summary>Gets or sets the language.</summary>
        public string? Lang { get; set; }
    }
}
