using Android.App;
using Android.Content.PM;
using Android.Content.Res;
using Android.OS;
using Android.Webkit;
using Android.Widget;
using System;
using System.IO;

namespace Miabubu.Mobile;

[Activity(Label = "名貓喵布布之冒險島", MainLauncher = true, Exported = true,
    Theme = "@android:style/Theme.Material.NoActionBar",
    ConfigurationChanges = ConfigChanges.Orientation | ConfigChanges.ScreenSize | ConfigChanges.KeyboardHidden)]
public sealed class MainActivity : Activity
{
    private WebView browser = null!;

    protected override void OnCreate(Bundle? state)
    {
        base.OnCreate(state);
        browser = new WebView(this);
        browser.Settings.JavaScriptEnabled = true;
        browser.Settings.DomStorageEnabled = true;
        browser.Settings.AllowFileAccess = false;
        browser.Settings.AllowContentAccess = false;
        browser.SetWebViewClient(new GameFiles(Assets!));
        browser.SetWebChromeClient(new WebChromeClient());
        var container = new FrameLayout(this);
        container.SetOnApplyWindowInsetsListener(new SafeInsets());
        container.AddView(browser);
        SetContentView(container);
        browser.LoadUrl("https://appassets.androidplatform.net/index.html");
    }

    protected override void OnPause() { browser.OnPause(); base.OnPause(); }
    protected override void OnResume() { base.OnResume(); browser.OnResume(); }

    private sealed class SafeInsets : Java.Lang.Object, global::Android.Views.View.IOnApplyWindowInsetsListener
    {
        public global::Android.Views.WindowInsets OnApplyWindowInsets(global::Android.Views.View? view, global::Android.Views.WindowInsets? insets)
        {
            if (view != null && insets != null && OperatingSystem.IsAndroidVersionAtLeast(30))
            {
                var edges = insets.GetInsets(global::Android.Views.WindowInsets.Type.SystemBars() | global::Android.Views.WindowInsets.Type.DisplayCutout());
                view.SetPadding(edges.Left, edges.Top, edges.Right, edges.Bottom);
            }
            return insets!;
        }
    }

    private sealed class GameFiles(AssetManager assets) : WebViewClient
    {
        public override WebResourceResponse? ShouldInterceptRequest(WebView? view, IWebResourceRequest? request)
        {
            var uri = request?.Url;
            string path = uri?.Path?.TrimStart('/') ?? "";
            if (uri?.Host != "appassets.androidplatform.net" || uri.Scheme != "https" ||
                path.Contains("..") || path.Contains('\\'))
                return Missing();
            var type = Path.GetExtension(path) switch
            {
                ".html" => "text/html", ".css" => "text/css", ".js" => "text/javascript",
                ".png" => "image/png", ".webp" => "image/webp", ".svg" => "image/svg+xml",
                ".woff2" => "font/woff2",
                _ => null
            };
            if (type == null) return Missing();
            try { return new WebResourceResponse(type, type.StartsWith("text/") ? "utf-8" : null, assets.Open("Game/" + path)); }
            catch (Java.IO.IOException) { return Missing(); }
        }

        private static WebResourceResponse Missing() =>
            new("text/plain", "utf-8", 404, "Not Found", null, Stream.Null);
    }
}
