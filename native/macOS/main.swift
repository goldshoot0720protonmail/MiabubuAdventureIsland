import AppKit
import WebKit

final class GameDelegate: NSObject, NSApplicationDelegate {
    private var window: NSWindow?

    func applicationDidFinishLaunching(_ notification: Notification) {
        let title = "名貓喵布布之冒險島"
        let menu = NSMenu()
        let appMenu = NSMenu()
        appMenu.addItem(withTitle: "結束" + title, action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        menu.addItem(withTitle: title, action: nil, keyEquivalent: "").submenu = appMenu
        NSApp.mainMenu = menu

        let window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1120, height: 820),
                              styleMask: [.titled, .closable, .miniaturizable, .resizable],
                              backing: .buffered, defer: false)
        window.title = title
        window.contentMinSize = NSSize(width: 360, height: 360)
        window.isReleasedWhenClosed = false
        let browser = WKWebView(frame: window.contentView!.bounds)
        window.contentView = browser
        window.center()
        window.makeKeyAndOrderFront(nil)
        window.makeFirstResponder(browser)
        self.window = window
        NSApp.activate(ignoringOtherApps: true)
        guard let entry = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "Game") else {
            NSApp.terminate(nil)
            return
        }
        browser.loadFileURL(entry, allowingReadAccessTo: entry.deletingLastPathComponent())
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
}

let app = NSApplication.shared
let delegate = GameDelegate()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.run()
