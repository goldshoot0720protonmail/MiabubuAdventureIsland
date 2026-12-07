import XCTest

final class GameUITests: XCTestCase {
    func testStartThirdAdventure() {
        continueAfterFailure = false
        let app = XCUIApplication()
        app.launch()
        let controls = app.descendants(matching: .any)
        // WebKit exposes aria-pressed controls as toggles on some iOS versions.
        let third = controls.matching(NSPredicate(
            format: "identifier == %@ OR label BEGINSWITH %@", "edition-three", "三代"
        )).firstMatch
        XCTAssertTrue(third.waitForExistence(timeout: 30), app.debugDescription)
        third.tap()
        let start = app.buttons.matching(NSPredicate(format: "label CONTAINS %@", "開始冒險")).firstMatch
        XCTAssertTrue(start.waitForExistence(timeout: 5))
        start.tap()
        XCTAssertTrue(controls["暫停"].waitForExistence(timeout: 15), app.debugDescription)
    }
}
