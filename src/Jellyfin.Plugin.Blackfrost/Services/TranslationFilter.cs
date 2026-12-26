using Jellyfin.Plugin.Blackfrost.Store;
using MediaBrowser.Controller.Devices;
using MediaBrowser.Controller.Entities;
using MediaBrowser.Controller.Library;
using MediaBrowser.Model.Dto;
using MediaBrowser.Model.Querying;
using MediaBrowser.Model.Search;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.Extensions.Logging;

namespace Jellyfin.Plugin.Blackfrost.Services;

/// <summary>
/// Puts the device's language on every item the server sends: title, summary, and the show / season name an
/// episode carries. It works on the server's answers themselves, so every client gets it — Android TV, the
/// web, the desktop and Android apps — with no delay and nothing to install on the device.
/// A metadata save is checked first: a title or summary the editor was shown translated is put back to the
/// library's own before it is written, so the library never ends up with a translation in it.
/// </summary>
public sealed class TranslationFilter : IAsyncActionFilter
{
    private readonly TranslationStore _store;
    private readonly ILibraryManager _libraryManager;
    private readonly IDeviceManager _deviceManager;
    private readonly ILogger<TranslationFilter> _logger;
    private DateTime _lastWarn = DateTime.MinValue;

    /// <summary>
    /// Initializes a new instance of the <see cref="TranslationFilter"/> class.
    /// </summary>
    /// <param name="store">Translation store.</param>
    /// <param name="libraryManager">Library manager.</param>
    /// <param name="deviceManager">Device manager.</param>
    /// <param name="logger">Logger.</param>
    public TranslationFilter(TranslationStore store, ILibraryManager libraryManager, IDeviceManager deviceManager, ILogger<TranslationFilter> logger)
    {
        _store = store;
        _libraryManager = libraryManager;
        _deviceManager = deviceManager;
        _logger = logger;
    }

    /// <inheritdoc />
    public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        if (IsRoute(context, "ItemUpdate", "UpdateItem"))
        {
            KeepLibraryText(context);
            await next().ConfigureAwait(false);
            return;
        }

        var lang = DeviceLanguages.For(context.HttpContext, _deviceManager);
        if (lang is null || !_store.Has(lang))
        {
            await next().ConfigureAwait(false);
            return;
        }

        var done = await next().ConfigureAwait(false);
        if (done.Exception is not null || done.Canceled || done.Result is not ObjectResult result || result.Value is null)
        {
            return;
        }

        try
        {
            var titles = Plugin.Instance?.Configuration.TranslateTitles ?? true;
            switch (result.Value)
            {
                case BaseItemDto one:
                    Apply(one, lang, titles);
                    break;
                case QueryResult<BaseItemDto> page:
                    if (page.Items is not null)
                    {
                        foreach (var dto in page.Items)
                        {
                            Apply(dto, lang, titles);
                        }
                    }

                    break;
                case IEnumerable<BaseItemDto> seq:
                    // Several actions return a lazy Select that builds new DTOs each time it is read: read it once,
                    // translate that copy and hand the copy back, or the translation would be lost at serialization
                    var list = seq as List<BaseItemDto> ?? seq.ToList();
                    foreach (var dto in list)
                    {
                        Apply(dto, lang, titles);
                    }

                    if (!ReferenceEquals(list, seq))
                    {
                        result.Value = list;
                    }

                    break;
                case SearchHintResult hints when titles:
                    foreach (var h in hints.SearchHints)
                    {
                        var t = _store.Get(lang, h.Id);
                        if (t?.Name is not null)
                        {
                            h.Name = t.Name;
                        }
                    }

                    break;
                case IEnumerable<RecommendationDto> recs:
                    var recList = recs as List<RecommendationDto> ?? recs.ToList();
                    foreach (var r in recList)
                    {
                        if (r.Items is null)
                        {
                            continue;
                        }

                        foreach (var dto in r.Items)
                        {
                            Apply(dto, lang, titles);
                        }
                    }

                    if (!ReferenceEquals(recList, recs))
                    {
                        result.Value = recList;
                    }

                    break;
            }
        }
        catch (Exception ex)
        {
            // never break an answer over a translation
            if (DateTime.UtcNow - _lastWarn > TimeSpan.FromMinutes(10))
            {
                _lastWarn = DateTime.UtcNow;
                _logger.LogWarning(ex, "Blackfrost: translation skipped for {Path}", context.HttpContext.Request.Path);
            }
        }
    }

    private void Apply(BaseItemDto dto, string lang, bool titles)
    {
        var t = _store.Get(lang, dto.Id);
        if (t is not null)
        {
            if (titles && t.Name is not null)
            {
                dto.Name = t.Name;
            }

            // only when the client asked for the summary (it is null otherwise)
            if (t.Overview is not null && dto.Overview is not null)
            {
                dto.Overview = t.Overview;
            }
        }

        if (!titles)
        {
            return;
        }

        if (dto.SeriesId is Guid sid && dto.SeriesName is not null && _store.Get(lang, sid)?.Name is string sn)
        {
            dto.SeriesName = sn;
        }

        if (dto.SeasonId is Guid seid && dto.SeasonName is not null && _store.Get(lang, seid)?.Name is string sen)
        {
            dto.SeasonName = sen;
        }
    }

    /// <summary>
    /// The metadata editor loads the item through the same answers, so it shows the translation: when it is
    /// sent back unchanged, the library's own title / summary is what gets saved.
    /// </summary>
    private void KeepLibraryText(ActionExecutingContext context)
    {
        if (!context.ActionArguments.TryGetValue("request", out var body) || body is not BaseItemDto posted
            || !context.ActionArguments.TryGetValue("itemId", out var idArg) || idArg is not Guid itemId)
        {
            return;
        }

        var item = _libraryManager.GetItemById<BaseItem>(itemId);
        if (item is null)
        {
            return;
        }

        foreach (var t in _store.AllFor(itemId))
        {
            if (t.Name is not null && string.Equals(posted.Name, t.Name, StringComparison.Ordinal))
            {
                posted.Name = item.Name;
            }

            if (t.Overview is not null && string.Equals(posted.Overview, t.Overview, StringComparison.Ordinal))
            {
                posted.Overview = item.Overview;
            }
        }
    }

    private static bool IsRoute(ActionExecutingContext context, string controller, string action)
    {
        var rv = context.ActionDescriptor.RouteValues;
        return rv.TryGetValue("controller", out var c) && string.Equals(c, controller, StringComparison.Ordinal)
            && rv.TryGetValue("action", out var a) && string.Equals(a, action, StringComparison.Ordinal);
    }
}
