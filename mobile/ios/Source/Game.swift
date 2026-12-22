import UIKit
import WebKit
import AVFAudio

@main
final class Application: UIResponder, UIApplicationDelegate {
    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        try? AVAudioSession.sharedInstance().setCategory(.ambient, mode: .default)
        return true
    }
}

final class GameScene: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    private var game: GameViewController? { window?.rootViewController as? GameViewController }

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession,
               options connectionOptions: UIScene.ConnectionOptions) {
        guard let scene = scene as? UIWindowScene else { return }
        let screen = UIWindow(windowScene: scene)
        screen.rootViewController = GameViewController()
        window = screen
        screen.makeKeyAndVisible()
    }

    func sceneWillResignActive(_ scene: UIScene) {
        game?.signal("suspend")
        UIApplication.shared.isIdleTimerDisabled = false
    }

    func sceneDidBecomeActive(_ scene: UIScene) {
        UIApplication.shared.isIdleTimerDisabled = true
        game?.signal("resume")
        game?.command("inventory", "")
    }
}

private final class Bridge: NSObject, WKScriptMessageHandler {
    weak var game: GameViewController?
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, message.frameInfo.request.url?.isFileURL == true,
              let text = message.body as? String, text.utf8.count <= 524288,
              let data = try? JSONDecoder().decode([String:String].self, from: Data(text.utf8)),
              let type = data["type"], let value = data["value"] else { return }
        if type == "save", let key = data["key"] {
            game?.save(key, body: value)
        } else { game?.command(type, value) }
    }
}

final class GameViewController: UIViewController, WKNavigationDelegate {
    private let storeActive = Bundle.main.infoDictionary?["StoreEnabled"] as? String == "YES"
    private var browser: WKWebView!
    private var page: URL!
    private var store: Store?
    private var mirror = UserDefaults.standard.dictionary(forKey: "progress") as? [String:String] ?? [:]
    private let loading = UIActivityIndicatorView(style: .large)
    private let retry = UIButton(type: .system)
    private var lastRecovery: TimeInterval?
    private let soft = UIImpactFeedbackGenerator(style: .light)
    private let strong = UIImpactFeedbackGenerator(style: .medium)
    private let success = UINotificationFeedbackGenerator()

    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }

    override func viewDidLoad() {
        super.viewDidLoad()
        let bridge = Bridge()
        bridge.game = self
        let cfg = WKWebViewConfiguration()
        cfg.allowsInlineMediaPlayback = true
        cfg.mediaTypesRequiringUserActionForPlayback = []
        cfg.defaultWebpagePreferences.allowsContentJavaScript = true
        cfg.userContentController.add(bridge, name: "native1876")
        browser = WKWebView(frame: view.bounds, configuration: cfg)
        browser.navigationDelegate = self
        browser.isOpaque = false
        view.backgroundColor = UIColor(red: 16/255, green: 27/255, blue: 36/255, alpha: 1)
        browser.backgroundColor = .clear
        browser.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        browser.scrollView.contentInsetAdjustmentBehavior = .never
        browser.scrollView.isScrollEnabled = false
        browser.scrollView.bounces = false
        browser.allowsLinkPreview = false
        let gold = UIColor(red: 239/255, green: 191/255, blue: 114/255, alpha: 1)
        loading.color = gold
        loading.center = view.center
        loading.autoresizingMask = [.flexibleLeftMargin, .flexibleRightMargin,
                                    .flexibleTopMargin, .flexibleBottomMargin]
        view.addSubview(loading)
        view.addSubview(browser)
        retry.tintColor = gold
        retry.backgroundColor = view.backgroundColor
        retry.titleLabel?.font = UIFont.preferredFont(forTextStyle: .headline)
        retry.frame = CGRect(x: 0, y: 0, width: 240, height: 64)
        retry.center = view.center
        retry.autoresizingMask = loading.autoresizingMask
        retry.addTarget(self, action: #selector(load), for: .touchUpInside)
        view.addSubview(retry)
        if storeActive { store = Store(game: self) }
        page = Bundle.main.url(forResource: "index", withExtension: "html")!
        load()
    }

    private func configure(_ scripts: WKUserContentController) {
        let service = Bundle.main.infoDictionary?["ServiceOrigin"] as? String ?? ""
        let origin = service.range(of: #"^https://[a-zA-Z0-9.-]+(:[0-9]{2,5})?$"#, options: .regularExpression) != nil ? service : ""
        let options: [String:Any] = [
            "service": origin, "store": storeActive, "mirror": mirror,
            "owned": UserDefaults.standard.stringArray(forKey: "owned") ?? []
        ]
        guard let body = try? JSONSerialization.data(withJSONObject: options) else { return }
        scripts.removeAllUserScripts()
        let code = "window.game1876 = " + String(decoding: body, as: UTF8.self) + ";"
        scripts.addUserScript(WKUserScript(source: code, injectionTime: .atDocumentStart, forMainFrameOnly: true))
    }

    func save(_ key: String, body: String) {
        guard key.range(of: #"^[a-zA-Z0-9.:-]{1,96}$"#, options: .regularExpression) != nil,
              mirror[key] != body else { return }
        mirror[key] = body
        UserDefaults.standard.set(mirror, forKey: "progress")
    }

    @objc private func load() {
        retry.isHidden = true
        browser.isHidden = false
        loading.startAnimating()
        // Serialize the latest saves once per page load, outside the game loop.
        configure(browser.configuration.userContentController)
        browser.loadFileURL(page, allowingReadAccessTo: page)
    }

    private func offerRetry() {
        loading.stopAnimating()
        browser.isHidden = true
        let english = mirror["1876.language"] == "\"en\""
        retry.setTitle(english ? "Try again" : "Pokušaj ponovo", for: .normal)
        retry.isHidden = false
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        loading.stopAnimating()
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        if (error as NSError).code != NSURLErrorCancelled { offerRetry() }
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!,
                 withError error: Error) {
        if (error as NSError).code != NSURLErrorCancelled { offerRetry() }
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        // A deliberate tap can open the fixed policy URL in the system browser only.
        if webView === browser, action.navigationType == .linkActivated,
           action.sourceFrame.isMainFrame, action.targetFrame?.isMainFrame == true,
           let url = action.request.url, url.absoluteString == "https://privacy-1876.bogosavljevic.me/" {
            decisionHandler(.cancel)
            UIApplication.shared.open(url)
            return
        }
        decisionHandler(action.targetFrame?.isMainFrame == true && action.request.url == page ? .allow : .cancel)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        let now = Date.timeIntervalSinceReferenceDate
        if let lastRecovery, abs(now - lastRecovery) < 10 {
            offerRetry()
            return
        }
        lastRecovery = now
        load()
    }

    func signal(_ type: String, payload: [String] = []) {
        guard let browser else { return }
        browser.callAsyncJavaScript(
            "window.onMountainEvent?.({type, payload})", arguments: ["type":type, "payload":payload],
            in: nil, in: .page, completionHandler: nil)
    }

    func command(_ type: String, _ value: String) {
        switch type {
        case "haptic":
            switch value {
            case "soft": soft.impactOccurred()
            case "firm": strong.impactOccurred()
            case "win": success.notificationOccurred(.success)
            default: break
            }
        case "reload": load()
        case "inventory", "buy", "restore": store?.handle(type, value)
        default: break
        }
    }
}
