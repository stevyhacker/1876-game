import XCTest
import UIKit

// Use a clean simulator with the three test packages already installed.
// Exercise their real accessibility trees and lifecycle without a debug API.
@MainActor
final class GameUITests: XCTestCase {
    private let device = XCUIDevice.shared
    private var app: XCUIApplication!
    private var game = ""

    private func capture(_ step: String) {
        let image = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        image.name = "\(game)-\(step)"
        image.lifetime = .keepAlways
        add(image)
    }

    private func control(_ label: String) -> XCUIElement {
        app.buttons.matching(NSPredicate(format: "label BEGINSWITH[cd] %@", label)).firstMatch
    }

    @discardableResult
    private func find(_ label: String, file: StaticString = #filePath, line: UInt = #line) throws -> XCUIElement {
        let button = control(label)
        if !button.exists && !button.waitForExistence(timeout: 7) {
            capture("missing")
            print(app.debugDescription)
            XCTFail("Missing \(label) in \(game)", file: file, line: line)
            throw NSError(domain: "GameUITests", code: 1)
        }
        return button
    }

    // A WKWebView exposes its controls to accessibility before the first
    // composited frame. Check for the warm paper of the actual cover before
    // tapping, or an event can land on a blank view during a cold launch.
    private func cover(_ label: String) throws {
        let button = try find(label)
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
        saved.tap()
        XCTAssertTrue(try find("Camera clearance").label.contains("Auto"))
        try find(game == "odbrana" ? "Back" : "Close").tap()
        try find("Play").tap()
    }

    private func restore() throws {
        capture("field")
        device.press(.home)
        XCTAssertTrue(app.wait(for: .runningBackground, timeout: 8))
        app.activate()
        try find(game == "odbrana" ? "Continue" : "Resume")
        capture("interrupted")
        app.terminate()
        app.launch()
        try cover("Resume")
        try find("Crnogorski").tap()
        try cover("Nastavi")
        try find("Nastavi").tap()
        try find("Pauza")
        capture("restored")
        device.orientation = .landscapeLeft
        try find("Pauza")
        XCTAssertGreaterThan(app.frame.width, app.frame.height)
        // UIKit updates the frame ahead of the view's rotation animation.
        Thread.sleep(forTimeInterval: 0.85)
        XCTAssertTrue(try find("Pauza").isHittable)
        capture("rotated")
        device.orientation = .portrait
        try find("Pauza")
        XCTAssertGreaterThan(app.frame.height, app.frame.width)
        Thread.sleep(forTimeInterval: 0.85)
        XCTAssertTrue(try find("Pauza").isHittable)
    }

    func testOdbrana() throws {
        defer { device.orientation = .portrait; app?.terminate() }
        try play("odbrana")
        try find("Play").tap()
        try find("Build site 1").tap()
        try find("Tower").tap()
        try find("Build site 2").tap()
        try find("Company").tap()
        try find("Start").tap()
        sleep(2)
        try restore()
        try find("Pauza").tap()
        try find("Nastavi")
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
        try find(english ? "Close" : "Zatvori").tap()
    }

    func testKatun() throws {
        defer { device.orientation = .portrait; app?.terminate() }
        try play("katun")
        try find("Flock").tap()
        try find("Shear flock").tap()
        XCTAssertFalse(try find("Shorn").isEnabled)
        try find("Close").tap()
        try checkBarter(english: true)
        try restore()
        try checkBarter(english: false)
        try find("Stado").tap()
        XCTAssertFalse(try find("Ošišano").isEnabled)
    }

    func testJunak() throws {
        defer { device.orientation = .portrait; app?.terminate() }
        try play("junak")
        try find("Pause")
        let start = app.coordinate(withNormalizedOffset: CGVector(dx: 0.16, dy: 0.80))
        let finish = app.coordinate(withNormalizedOffset: CGVector(dx: 0.42, dy: 0.69))
        start.press(forDuration: 0.08, thenDragTo: finish, withVelocity: .slow, thenHoldForDuration: 0.35)
        try restore()
        try find("Pauza").tap()
        try find("Nastavi")
    }
}
