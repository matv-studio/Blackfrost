using Jellyfin.Plugin.Blackfrost.Requests;
using Jellyfin.Plugin.Blackfrost.Services;
using Jellyfin.Plugin.Blackfrost.Store;
using Jellyfin.Plugin.Blackfrost.Theme;
using MediaBrowser.Controller;
using MediaBrowser.Controller.Plugins;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.DependencyInjection;

namespace Jellyfin.Plugin.Blackfrost;

/// <summary>
/// Registers the plugin's services with the server.
/// </summary>
public class PluginServiceRegistrator : IPluginServiceRegistrator
{
    /// <inheritdoc />
    public void RegisterServices(IServiceCollection serviceCollection, IServerApplicationHost applicationHost)
    {
        serviceCollection.AddSingleton<ThemeStore>();
        serviceCollection.AddSingleton<ThemeUpdater>();
        serviceCollection.AddTransient<IStartupFilter, IndexFilter>();
        serviceCollection.AddHostedService<LegacyImport>();
        serviceCollection.AddSingleton<TranslationStore>();
        serviceCollection.AddSingleton<Translator>();
        serviceCollection.AddSingleton<TranslationFilter>();
        serviceCollection.AddHostedService<LibraryWatcher>();
        serviceCollection.AddSingleton<Tmdb>();
        serviceCollection.AddSingleton<LibraryIndex>();
        serviceCollection.AddSingleton<RequestStore>();
        serviceCollection.AddSingleton<RequestService>();
        serviceCollection.AddHostedService<RequestWatcher>();
        // runs on every API action: it rewrites the answers that carry items, for every client
        serviceCollection.Configure<MvcOptions>(o => o.Filters.AddService<TranslationFilter>());
    }
}
