using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging;

namespace Jellyfin.Plugin.Blackfrost.Theme;

/// <summary>
/// Adds the theme's loader to Jellyfin's index.html as it is served (nothing is written in the web folder).
/// Whatever goes wrong, the page is served as it was.
/// </summary>
public sealed class IndexFilter : IStartupFilter
{
    private const string Mark = "<script src=\"../Blackfrost/boot.js";
    private readonly ILogger<IndexFilter> _logger;
    private readonly ThemeStore _store;

    /// <summary>
    /// Initializes a new instance of the <see cref="IndexFilter"/> class.
    /// </summary>
    /// <param name="logger">Logger.</param>
    /// <param name="store">Theme store.</param>
    public IndexFilter(ILogger<IndexFilter> logger, ThemeStore store)
    {
        _logger = logger;
        _store = store;
    }

    /// <inheritdoc />
    public Action<IApplicationBuilder> Configure(Action<IApplicationBuilder> next)
        => app =>
        {
            app.Use(InvokeAsync);
            next(app);
        };

    /// <summary>
    /// Changes with the settings, the theme and the plugin. In the loader's address, because a proxy can tell browsers
    /// to keep a .js file for hours whatever this server says (Cloudflare's Browser Cache TTL).
    /// </summary>
    /// <param name="store">Theme store.</param>
    /// <returns>A short hash.</returns>
    public static string BootVersion(ThemeStore store)
    {
        var cfg = Plugin.Instance!.Configuration;
        var all = string.Join('\n', Plugin.Instance.Version, cfg.Mode, cfg.OwnerId, store.Current().Id, cfg.Settings, TimeZoneInfo.Local.Id);
        return Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(all)))[..12];
    }

    private static bool IsIndex(string? p)
        => p is not null && (p.EndsWith("/web/index.html", StringComparison.OrdinalIgnoreCase) || p.EndsWith("/web/", StringComparison.OrdinalIgnoreCase));

    private async Task InvokeAsync(HttpContext context, Func<Task> next)
    {
        if (!HttpMethods.IsGet(context.Request.Method) || !IsIndex(context.Request.Path.Value) || Plugin.Instance?.Configuration.Mode is null or "off")
        {
            await next().ConfigureAwait(false);
            return;
        }

        // a whole, plain answer: no compression, no part, no "not modified" for the page without the loader
        foreach (var h in (string[])["Accept-Encoding", "Range", "If-Range", "If-None-Match", "If-Modified-Since"])
        {
            context.Request.Headers.Remove(h);
        }

        var real = context.Response.Body;
        using var buffer = new MemoryStream();
        context.Response.Body = buffer;
        try
        {
            await next().ConfigureAwait(false);
        }
        finally
        {
            context.Response.Body = real;
        }

        var bytes = buffer.ToArray();
        if (context.Response.StatusCode == StatusCodes.Status200OK && context.Response.ContentType?.Contains("text/html", StringComparison.OrdinalIgnoreCase) == true)
        {
            try
            {
                var html = Encoding.UTF8.GetString(bytes);
                var at = html.IndexOf("<body", StringComparison.OrdinalIgnoreCase);
                at = at < 0 ? -1 : html.IndexOf('>', at) + 1;   // first in the page: before other plugins' scripts
                if (at > 0 && !html.Contains(Mark, StringComparison.Ordinal))
                {
                    bytes = Encoding.UTF8.GetBytes(html.Insert(at, Mark + "?v=" + BootVersion(_store) + "\"></script>"));
                    context.Response.Headers.Remove("ETag");
                    context.Response.Headers.Remove("Last-Modified");
                    context.Response.Headers.Remove("Accept-Ranges");
                    context.Response.Headers.CacheControl = "no-cache, no-store, must-revalidate";
                    context.Response.ContentLength = bytes.Length;
                }
            }
            catch (ArgumentException e)
            {
                _logger.LogWarning(e, "Blackfrost: loader not added to index.html");
            }
        }

        if (bytes.Length > 0)
        {
            await real.WriteAsync(bytes, context.RequestAborted).ConfigureAwait(false);
        }
    }
}
