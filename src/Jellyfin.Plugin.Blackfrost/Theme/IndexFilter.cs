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
    private const string Tag = "<script src=\"../Blackfrost/boot.js\"></script>";
    private readonly ILogger<IndexFilter> _logger;

    /// <summary>
    /// Initializes a new instance of the <see cref="IndexFilter"/> class.
    /// </summary>
    /// <param name="logger">Logger.</param>
    public IndexFilter(ILogger<IndexFilter> logger)
    {
        _logger = logger;
    }

    /// <inheritdoc />
    public Action<IApplicationBuilder> Configure(Action<IApplicationBuilder> next)
        => app =>
        {
            app.Use(InvokeAsync);
            next(app);
        };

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
                if (at > 0 && !html.Contains(Tag, StringComparison.Ordinal))
                {
                    bytes = Encoding.UTF8.GetBytes(html.Insert(at, Tag));
                    context.Response.Headers.Remove("ETag");
                    context.Response.Headers.Remove("Last-Modified");
                    context.Response.Headers.Remove("Accept-Ranges");
                    context.Response.Headers.CacheControl = "no-cache";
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
