using Avalonia;
using Avalonia.Controls;
using Avalonia.Controls.ApplicationLifetimes;
using Avalonia.WebView.Desktop;
using AvaloniaWebView;

namespace Miabubu.Desktop;

internal static class Program
{
    [STAThread]
    public static void Main(string[] args) => AppBuilder.Configure<GameApp>()
        .UsePlatformDetect()
        .UseDesktopWebView()
        .StartWithClassicDesktopLifetime(args);
}

public sealed class GameApp : Application
{
    public override void RegisterServices()
    {
        base.RegisterServices();
        AvaloniaWebViewBuilder.Initialize(settings =>
        {
            settings.UserDataFolder = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "MiabubuAdventureIsland", "WebView");
        });
    }

    public override void OnFrameworkInitializationCompleted()
    {
        if (ApplicationLifetime is IClassicDesktopStyleApplicationLifetime desktop)
        {
            var entry = Path.Combine(AppContext.BaseDirectory, "Game", "index.html");
            using var icon = typeof(GameApp).Assembly.GetManifestResourceStream("Miabubu.ico")!;
            desktop.MainWindow = new Window
            {
                Title = "名貓喵布布之冒險島",
                Icon = new WindowIcon(icon),
                Width = 1120,
                Height = 820,
                MinWidth = 360,
                MinHeight = 360,
                Content = new WebView { Url = new Uri(entry) }
            };
        }
        base.OnFrameworkInitializationCompleted();
    }
}
