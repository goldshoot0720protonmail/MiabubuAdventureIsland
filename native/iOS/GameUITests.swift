import XCTest

final class GameUITests: XCTestCase {
    func testStartThirdAdventure() {
        let app = XCUIApplication()
        app.launch()
        let third = app.webViews.buttons["三代"]
        XCTAssertTrue(third.waitForExistence(timeout: 30))
        third.tap()
        let start = app.webViews.buttons.matching(NSPredicate(format: "label CONTAINS %@", "開始冒險")).firstMatch
        XCTAssertTrue(start.waitForExistence(timeout: 5))
        start.tap()
        XCTAssertTrue(app.webViews.buttons["暫停"].waitForExistence(timeout: 15))
    }
}
