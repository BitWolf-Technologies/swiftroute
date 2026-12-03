import Flutter
import Testing
import UIKit

struct RunnerTests {

  @Test func appUsesSwiftRouteBundle() {
    #expect(Bundle.main.bundleIdentifier == "com.bitwolf.swiftroute")
  }

}
