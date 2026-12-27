using System.ComponentModel.DataAnnotations;
using Jellyfin.Plugin.Blackfrost.Requests;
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

    /// <summary>
    /// Initializes a new instance of the <see cref="RequestsController"/> class.
    /// </summary>
    /// <param name="requests">Requests.</param>
    public RequestsController(RequestService requests)
    {
        _requests = requests;
    }

    private bool IsAdmin => User.IsInRole("Administrator");

    /// <summary>Everything asked for.</summary>
    /// <param name="lang">Language of the titles.</param>
    /// <param name="ct">Cancellation token.</param>
    /// <returns>The list.</returns>
    [HttpGet]
    public async Task<ActionResult> List([FromQuery] string? lang, CancellationToken ct)
        => Me() is { } me ? Ok(await _requests.ListAsync(me, IsAdmin, Two(lang), ct).ConfigureAwait(false)) : Forbid();

    /// <summary>Titles of TMDB.</summary>
    /// <param name="q">What was typed.</param>
    /// <param name="lang">Language of the titles.</param>
    /// <param name="ct">Cancellation token.</param>
    /// <returns>The titles.</returns>
    [HttpGet("Search")]
    public Task<ActionResult> Search([FromQuery, Required, StringLength(200, MinimumLength = 1)] string q, [FromQuery] string? lang, CancellationToken ct)
        => Tell(async me => Ok(await _requests.SearchAsync(q.Trim(), me, Two(lang), ct).ConfigureAwait(false)));

    /// <summary>The seasons of a series.</summary>
    /// <param name="id">TMDB id.</param>
    /// <param name="lang">Language of the titles.</param>
    /// <param name="ct">Cancellation token.</param>
    /// <returns>The seasons.</returns>
    [HttpGet("Series/{id:int:min(1)}")]
    public Task<ActionResult> Series([FromRoute] int id, [FromQuery] string? lang, CancellationToken ct)
        => Tell(async me => await _requests.SeriesAsync(id, me, Two(lang), ct).ConfigureAwait(false) is { } s ? Ok(s) : NotFound());

    /// <summary>Asks for a title, or changes the seasons asked for.</summary>
    /// <param name="body">The title.</param>
    /// <param name="ct">Cancellation token.</param>
    /// <returns>What happened: see <see cref="AskResult"/>.</returns>
    [HttpPost]
    [RequestSizeLimit(16 * 1024)]
    public Task<ActionResult> Ask([FromBody, Required] AskBody body, CancellationToken ct)
        => Tell(async me => Ok(await _requests.AskAsync(body.Kind, body.Id, body.Seasons ?? [], body.Anyway, me, Two(body.Lang), ct).ConfigureAwait(false)));

    /// <summary>Takes a request back: one's own, or for an administrator the title for everybody.</summary>
    /// <param name="kind">"movie" or "series".</param>
    /// <param name="id">TMDB id.</param>
    /// <param name="everyone">For everybody.</param>
    /// <returns>No content, 404 when there was nothing to remove.</returns>
    [HttpDelete("{kind:regex(^(movie|series)$)}/{id:int:min(1)}")]
    public ActionResult Remove([FromRoute] string kind, [FromRoute] int id, [FromQuery] bool everyone)
        => Me() is not { } me || (everyone && !IsAdmin) ? Forbid() : _requests.Remove(kind, id, me, everyone) ? NoContent() : NotFound();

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
