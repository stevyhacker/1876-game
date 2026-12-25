import XCTest
import UIKit

// Use a clean simulator with the three test packages already installed.
// Exercise their real accessibility trees and lifecycle without a debug API.
@MainActor
final class GameUITests: XCTestCase {
    private let device = XCUIDevice.shared
    private var app: XCUIApplication!
    private var game = ""

    private func capture(_ step: String, screenshot: XCUIScreenshot? = nil) {
        let image = XCTAttachment(screenshot: screenshot ?? XCUIScreen.main.screenshot())
        image.name = "\(game)-\(step)"
        image.lifetime = .keepAlways
        add(image)
    }

    // Keep a frame from either side of the viewport change. The recording
    // lets us distinguish a slow WebKit repaint from a clipped control.
    private func sampleTransition(_ name: String) {
        let start = ProcessInfo.processInfo.systemUptime
        for (index, delay) in [0.5, 2.0, 5.0].enumerated() {
            let remaining = start + delay - ProcessInfo.processInfo.systemUptime
            if remaining > 0 { Thread.sleep(forTimeInterval: remaining) }
            capture("\(name)-\(index + 1)")
        }
    }

    private func control(_ label: String) -> XCUIElement {
        app.buttons.matching(NSPredicate(format: "label BEGINSWITH[cd] %@", label)).firstMatch
    }

    @discardableResult
    private func find(_ label: String, timeout: TimeInterval = 15,
                      file: StaticString = #filePath, line: UInt = #line) throws -> XCUIElement {
        let button = control(label)
        if !button.exists && !button.waitForExistence(timeout: timeout) {
            capture("missing")
            print(app.debugDescription)
            XCTFail("Missing \(label) in \(game)", file: file, line: line)
            throw NSError(domain: "GameUITests", code: 1)
        }
        return button
    }

    // Combat can level the hero during a gesture. Only choose a reward if the
    // game actually opened the draft and the next control belongs to combat.
    private var giftCard: XCUIElement {
        // WebKit may expose the title as a heading instead of static text.
        app.buttons.matching(NSPredicate(format: "label CONTAINS %@ OR label MATCHES %@",
                                         " → ", ".* (New|Novo|[+][0-9]+)$")).firstMatch
    }

    private func chooseGift() {
        let card = giftCard
        guard card.exists && card.isHittable else { return }
        capture("gift")
        card.tap()
    }

    // A level-up can replace the entire HUD between XCTest's hit test and
    // its automatic scroll-to-visible. Tap the visible point on the game
    // instead, then verify the cooldown or the destination sheet.
    private func combatTap(_ label: String, opens target: String? = nil) throws {
        for _ in 0..<3 {
            let button = try ready(label)
            guard let frame = try? button.snapshot().frame else { continue }
            let bounds = app.frame
            guard bounds.insetBy(dx: -1, dy: -1).contains(frame), !frame.isEmpty else { continue }
            let point = CGVector(dx: (frame.midX - bounds.minX) / bounds.width,
                                 dy: (frame.midY - bounds.minY) / bounds.height)
            app.coordinate(withNormalizedOffset: point).tap()
            let deadline = ProcessInfo.processInfo.systemUptime + 2
            repeat {
                if let target {
                    if control(target).exists { return }
                } else if button.exists, let state = try? button.snapshot(), !state.isEnabled {
                    capture("dash-cooldown")
                    return
                }
                if giftCard.exists {
                    chooseGift()
                    break
                }
                Thread.sleep(forTimeInterval: 0.1)
            } while ProcessInfo.processInfo.systemUptime < deadline
        }
        capture("missed-action")
        XCTFail("Could not verify \(label) during combat")
        throw NSError(domain: "GameUITests", code: 5)
    }

    // A rotation can finish in UIKit while WebKit still exposes the previous
    // viewport. Require the entire control to fit, including the bottom row.
    @discardableResult
    private func ready(_ label: String, file: StaticString = #filePath, line: UInt = #line) throws -> XCUIElement {
        let button = control(label)
        let combat = game == "junak" && ["Dash", "Pause", "Hero powers", "Gather the letters",
                                          "Pauza", "Juriš", "Poklič"].contains(label)
        let deadline = ProcessInfo.processInfo.systemUptime + 35
        repeat {
            if button.exists, let rect = try? button.snapshot().frame {
                let bounds = app.frame.insetBy(dx: -1, dy: -1)
                if !rect.isEmpty && bounds.contains(rect) && button.isHittable { return button }
            }
            // WebKit can keep the covered control in the accessibility
            // tree while a gift sheet makes it temporarily unhittable.
            if combat { chooseGift() }
            Thread.sleep(forTimeInterval: 0.2)
        } while ProcessInfo.processInfo.systemUptime < deadline
        capture("unreachable")
        XCTFail("Cannot reach \(label) in \(app.frame)", file: file, line: line)
        throw NSError(domain: "GameUITests", code: 3)
    }

    // A WKWebView exposes its controls to accessibility before the first
    // composited frame. Check for the warm paper of the actual cover before
    // tapping, or an event can land on a blank view during a cold launch.
    private func cover(_ label: String) throws {
        // The first launch on a newly booted CI simulator also starts WebKit.
        let button = try find(label, timeout: 90)
        for _ in 0..<16 {
            guard let image = XCUIScreen.main.screenshot().image.cgImage else { continue }
            var rgba = [UInt8](repeating: 0, count: 16 * 24 * 4)
            let visible = rgba.withUnsafeMutableBytes { pixels -> Bool in
                guard let c = CGContext(data: pixels.baseAddress, width: 16, height: 24,
                                        bitsPerComponent: 8, bytesPerRow: 64, space: CGColorSpaceCreateDeviceRGB(),
                                        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return false }
                c.draw(image, in: CGRect(x: 0, y: 0, width: 16, height: 24))
                return stride(from: 0, to: pixels.count, by: 4).filter {
                    pixels[$0] > 160 && pixels[$0 + 1] > 95 && pixels[$0 + 2] < 220
                }.count > 30
            }
            if visible && button.isHittable {
                // Allow the short title animation to settle for the attachment.
                Thread.sleep(forTimeInterval: 0.7)
                return
            }
            Thread.sleep(forTimeInterval: 0.2)
        }
        capture("missing")
        throw NSError(domain: "Cover did not become visible", code: 2)
    }

    // WebKit advertises controls before their frame reaches the screen.
    // Sample broad areas so animation and pixel density can vary by device.
    private func hasScene(_ image: CGImage, paused: Bool) -> Bool {
        var rgba = [UInt8](repeating: 0, count: 64 * 64 * 4)
        return rgba.withUnsafeMutableBytes { (p: UnsafeMutableRawBufferPointer) -> Bool in
            guard let c = CGContext(data: p.baseAddress, width: 64, height: 64, bitsPerComponent: 8,
                                    bytesPerRow: 256, space: CGColorSpaceCreateDeviceRGB(),
                                    bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue) else { return false }
            c.interpolationQuality = .high
            c.draw(image, in: CGRect(x: 0, y: 0, width: 64, height: 64))
            if game == "junak" {
                // Grahovo fills the screen with grass. The loading poster
                // and a half-rotated field must not pass as a restored game.
                var grass = 0, paper = 0, shadow = 0
                for i in stride(from: 0, to: p.count, by: 4) {
                    let r = Int(p[i]), g = Int(p[i + 1]), b = Int(p[i + 2])
                    if g > 75 && g > r && g > b + 10 { grass += 1 }
                    if r > 210 && g > 174 && b < 225 { paper += 1 }
                    if r < 50 && g < 60 && b < 80 { shadow += 1 }
                }
                // The pause sheet has light paper over a darkened field.
                return paused ? paper > 300 && shadow > 1500 : grass > 1300 && paper < 250
            }
            // Build sites remain accessible even without the terrain.
            // Check Old mill's road in three bands, avoiding the HUD.
            var bands = [0, 0, 0]
            for y in 12..<51 {
                for x in 12..<51 {
                    let i = 4 * (y * 64 + x)
                    if p[i] > 200 && p[i + 1] > 155 && p[i + 2] > 98 && Int(p[i]) > Int(p[i + 1]) + 10 {
                        bands[((image.width > image.height ? x : y) - 12) / 13] += 1
                    }
                }
            }
            return bands.allSatisfy { (12...230).contains($0) }
        }
    }

    private func battlefield(_ step: String, paused: Bool = false) throws {
        if game == "katun" { return capture(step) }
        let deadline = ProcessInfo.processInfo.systemUptime + 35
        let wide = app.frame.width > app.frame.height
        repeat {
            let screen = XCUIScreen.main.screenshot()
            // A landscape attachment can be a portrait pixel buffer with
            // an orientation tag. Check the displayed orientation here.
            let shot = screen.image
            if (shot.size.width > shot.size.height) == wide, let image = shot.cgImage,
               hasScene(image, paused: paused) {
                capture(step, screenshot: screen)
                return
            }
            if game == "junak" && !paused { chooseGift() }
            Thread.sleep(forTimeInterval: 0.5)
        } while ProcessInfo.processInfo.systemUptime < deadline
        capture("missing-frame")
        throw NSError(domain: "Missing \(game) frame at \(step)", code: 4)
    }

    private func play(_ name: String) throws {
        game = name
        device.orientation = .portrait
        app = XCUIApplication(bundleIdentifier: "me.bogosavljevic." + name)
        app.launch()
        try cover("Igraj")
        capture("menu")
        try find("English").tap()
        try cover("Play")
        try find("Settings").tap()
        let camera = try find("Camera clearance")
        XCTAssertTrue(camera.label.contains("Auto"))
        camera.tap()
        XCTAssertTrue(try find("Camera clearance").label.contains("Extra"))
        capture("camera-extra")
        app.terminate()
        app.launch()
        try cover("Play")
        capture("english")
        try find("Settings").tap()
        let saved = try find("Camera clearance")
        XCTAssertTrue(saved.label.contains("Extra"))
        capture("saved-camera")
        try find(game == "odbrana" ? "Back" : "Close").tap()
        try find("Play").tap()
        if game == "junak" { sampleTransition("launch") }
    }

    private func restore() throws {
        try battlefield("field")
        device.press(.home)
        // Let XCTest process the Home transition. Sleeping on the main actor
        // can leave a stale foreground state even when the game has paused.
        // iPadOS can also suspend the game before we see the intermediate state.
        let backgrounded = app.wait(for: .runningBackground, timeout: 10)
            || app.wait(for: .runningBackgroundSuspended, timeout: 20)
            || app.state == .runningBackground
        XCTAssertTrue(backgrounded, "Expected a backgrounded game, got \(app.state.rawValue)")
        app.activate()
        XCTAssertTrue(app.wait(for: .runningForeground, timeout: 30))
        if game == "junak" && giftCard.exists {
            capture("gift-on-return")
            try ready("Close").tap()
        }
        try find(game == "odbrana" ? "Continue" : "Resume")
        if game != "odbrana" {
            XCTAssertTrue(try find("Camera clearance").label.contains("Extra"))
        }
        capture("interrupted")
        app.terminate()
        app.launch()
        try cover("Resume")
        try find("Crnogorski").tap()
        try cover("Nastavi")
        try find("Nastavi").tap()
        try ready("Pauza")
        if game == "katun" { try ready("Pazar") }
        if game == "junak" { try ready("Juriš") }
        try battlefield("restored")
        device.orientation = .landscapeLeft
        if game != "odbrana" { sampleTransition("turn") }
        try ready("Pauza")
        XCTAssertGreaterThan(app.frame.width, app.frame.height)
        if game == "junak" {
            try ready("Poklič")
            try ready("Juriš")
        }
        if game == "katun" { try ready("Pazar") }
        if game == "odbrana" { try ready("Odron") }
        try battlefield("rotated")
        if game == "junak" {
            try combatTap("Juriš")
            try combatTap("Pauza", opens: "Nastavi")
            try ready("Nastavi")
            try battlefield("wide-pause", paused: true)
            try find("Nastavi").tap()
            device.orientation = .landscapeRight
            try ready("Juriš")
            try ready("Poklič")
            try battlefield("reversed")
        }
        device.orientation = .portrait
        try ready("Pauza")
        XCTAssertGreaterThan(app.frame.height, app.frame.width)
    }

    // The battle keeps running while the device rotates and we capture
    // screenshots. A later wave is valid, a fresh or older battle is not.
    private func activeMillWave() throws -> Int {
        let label = try ready("Talas ").label
        return try XCTUnwrap((1...4).first { label.hasPrefix("Talas \($0)/4 ") },
                             "Expected an active wave on Old mill, got \(label)")
    }

    func testOdbrana() throws {
        defer { device.orientation = .portrait; app?.terminate() }
        try play("odbrana")
        try find("Play").tap()
        try ready("Build site 1")
        try battlefield("map")
        try ready("Enemy preview").tap()
        let close = try ready("Back to battle")
        capture("scout")
        close.tap()
        device.orientation = .landscapeLeft
        try ready("Build site 1")
        XCTAssertGreaterThan(app.frame.width, app.frame.height)
        try battlefield("wide-map")
        device.orientation = .portrait
        try ready("Build site 1")
        XCTAssertGreaterThan(app.frame.height, app.frame.width)
        try battlefield("map-return")
        try ready("Build site 1").tap()
        try find("Tower").tap()
        try find("Build site 2").tap()
        try find("Company").tap()
        try ready("Start")
        try battlefield("towers")
        try find("Start").tap()
        try ready("Wave 1/").tap()
        try ready("Back to battle")
        capture("next-wave")
        try find("Back to battle").tap()
        try ready("Pause")
        try restore()
        let savedWave = try activeMillWave()
        try ready("Pauza").tap()
        try ready("Sačuvaj i izađi").tap()
        try cover("Nastavi")
        try ready("Opcije").tap()
        try ready("Prostor za kameru").tap()
        XCTAssertTrue(try find("Prostor za kameru").label.contains("Auto"))
        try ready("Natrag").tap()
        try ready("Nastavi").tap()
        XCTAssertGreaterThanOrEqual(try activeMillWave(), savedWave)
        try battlefield("auto-resume")
        try ready("Pauza").tap()
        try ready("Ponovi").tap()
        try ready("Započni").tap()
        try ready("Talas 0/4")
        try battlefield("restart")
    }

    private func checkBarter(english: Bool) throws {
        try find(english ? "Market" : "Pazar").tap()
        try find(english ? "Barter" : "Trampa").tap()
        let wood = try find(english ? "Trade 1 cheese for 7 wood" : "Zamijeni 1 kolut sira za 7 komada drveta")
        let hay = try find(english ? "Trade 1 cheese for 7 hay" : "Zamijeni 1 kolut sira za 7 snopova sijena")
        XCTAssertNotEqual(wood.frame, hay.frame)
        XCTAssertFalse(app.buttons["1 7"].exists)
        XCTAssertEqual(app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", english ? "Trade " : "Zamijeni ")).count, 6)
        capture(english ? "barter-en" : "barter-cnr")
        if english {
            let swap = try find("Trade 5 wood and 3 stone for 5 hay")
            XCTAssertTrue(swap.isEnabled)
            swap.tap()
            XCTAssertFalse(try find("Trade 5 wood and 3 stone for 5 hay").isEnabled)
            capture("bartered")
        }
        try find(english ? "Close" : "Zatvori").tap()
    }

    // The two mirrored controls sit either side of the center of the
    // six-button portrait toolbar. A stale landscape width can leave Flock
    // visible and hittable even when its previous position now opens Crafts.
    private func portraitFlock() throws -> XCUIElement {
        let flock = try ready("Flock")
        let market = try ready("Market")
        let screen = app.frame
        let left = try flock.snapshot().frame
        let right = try market.snapshot().frame
        XCTAssertGreaterThan(screen.height, screen.width)
        XCTAssertEqual((left.midX + right.midX) / 2, screen.midX, accuracy: 2)
        XCTAssertGreaterThan(left.midY, screen.minY + 0.8 * screen.height)
        capture("portrait-toolbar")
        return flock
    }

    func testKatun() throws {
        defer { device.orientation = .portrait; app?.terminate() }
        try play("katun")
        try ready("Flock")
        capture("farm")
        device.orientation = .landscapeLeft
        sampleTransition("pasture-turn")
        try ready("Market")
        let pasture = try ready("Pasture")
        let center = pasture.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
        center.withOffset(CGVector(dx: 0, dy: 10)).tap()
        XCTAssertFalse(control("Buildings").exists)
        try find("Hay shed", timeout: 60)
        capture("pasture")
        device.orientation = .portrait
        try portraitFlock().tap()
        try find("Shear flock").tap()
        XCTAssertFalse(try find("Shorn").isEnabled)
        device.orientation = .landscapeLeft
        sampleTransition("pair-turn")
        try ready("Pair")
        capture("wide-pair")
        try ready("Pair").tap()
        try ready("Close")
        XCTAssertFalse(control("Pair").exists)
        capture("paired")
        try ready("Close").tap()
        device.orientation = .portrait
        try ready("Market")
        try checkBarter(english: true)
        try ready("Flock")
        try restore()
        try checkBarter(english: false)
        try find("Stado").tap()
        XCTAssertFalse(try find("Ošišano").isEnabled)
        XCTAssertFalse(control("Upari").exists)
    }

    func testJunak() throws {
        defer { device.orientation = .portrait; app?.terminate() }
        try play("junak")
        try combatTap("Hero powers", opens: "Fusions")
        try ready("Fusions").tap()
        let fusion = app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH %@", "Ring of fire")).firstMatch
        XCTAssertTrue(fusion.waitForExistence(timeout: 15))
        try ready("Close")
        capture("fusions")
        try find("Close").tap()
        try ready("Resume").tap()
        try combatTap("Gather the letters", opens: "Go to goal")
        try ready("Go to goal")
        capture("objective")
        try find("Back").tap()
        try ready("Dash")
        let start = app.coordinate(withNormalizedOffset: CGVector(dx: 0.16, dy: 0.80))
        let finish = app.coordinate(withNormalizedOffset: CGVector(dx: 0.42, dy: 0.69))
        start.press(forDuration: 0.08, thenDragTo: finish, withVelocity: .slow, thenHoldForDuration: 0.35)
        try combatTap("Dash")
        try restore()
        try combatTap("Pauza", opens: "Nastavi")
        try find("Nastavi")
    }
}
