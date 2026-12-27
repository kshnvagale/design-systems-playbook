#if os(iOS)
import SnapshotTesting
import SwiftUI
import XCTest
@testable import DSComponents
import DSTokens

/// The snapshot matrix from native-build.md: every state x {light, dark} x {default, AX5}
/// x {LTR, RTL}, on one pinned simulator. The first run records references into
/// __Snapshots__ and fails on purpose; commit them, then every later run compares.
/// Record again with SNAPSHOT_RECORD=1 after an intended visual change.
final class DSButtonSnapshotTests: XCTestCase {
    override func invokeTest() {
        withSnapshotTesting(record: ProcessInfo.processInfo.environment["SNAPSHOT_RECORD"] == "1" ? .all : .missing) {
            super.invokeTest()
        }
    }

    @MainActor private var configs: [(String, UITraitCollection)] { [
        ("light", UITraitCollection(userInterfaceStyle: .light)),
        ("dark", UITraitCollection(userInterfaceStyle: .dark)),
        ("light-AX5", UITraitCollection {
            $0.userInterfaceStyle = .light
            $0.preferredContentSizeCategory = .accessibilityExtraExtraExtraLarge
        }),
        ("dark-rtl", UITraitCollection {
            $0.userInterfaceStyle = .dark
            $0.layoutDirection = .rightToLeft
        }),
    ] }

    @MainActor private func states() -> some View {
        VStack(spacing: DSTokens.spaceGapMd) {
            Button("Pay now") {}.buttonStyle(.ds(.primary))
            Button("Unavailable") {}.buttonStyle(.ds(.primary)).disabled(true)
        }
        .padding(DSTokens.spaceInsetLg)
        .background(Color.dsBackgroundCanvas)
    }

    @MainActor func testButtonStates() {
        for (name, traits) in configs {
            assertSnapshot(of: states(), as: .image(layout: .sizeThatFits, traits: traits), named: name)
        }
    }

    /// Text must scale: at AX5 the label is far taller than at the default size.
    @MainActor func testLabelFollowsDynamicType() {
        let height = { @MainActor (size: DynamicTypeSize) -> CGFloat in
            let button = Button("Pay now") {}.buttonStyle(.ds(.primary)).environment(\.dynamicTypeSize, size)
            return UIHostingController(rootView: button).sizeThatFits(in: CGSize(width: 400, height: 1000)).height
        }
        XCTAssertGreaterThan(height(.accessibility5), height(.large) * 1.5)
    }
}
#endif
