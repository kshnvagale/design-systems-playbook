#if os(iOS)
import SwiftUI
import XCTest
@testable import DSComponents
import DSTokens

/// Generated code that compiles can still draw nothing: these look at the pixels.
@MainActor
final class DSTokenDrawingTests: XCTestCase {
    private func pixels(_ view: some View, width: Int, height: Int) throws -> (Int, Int) -> [UInt8] {
        let image = try XCTUnwrap(ImageRenderer(content: view.frame(width: CGFloat(width), height: CGFloat(height))).cgImage)
        var data = [UInt8](repeating: 0, count: width * height * 4)
        let context = try XCTUnwrap(CGContext(data: &data, width: width, height: height, bitsPerComponent: 8, bytesPerRow: width * 4, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue))
        context.draw(image, in: CGRect(x: 0, y: 0, width: width, height: height))
        let bytes = context.makeImage()?.dataProvider?.data as Data? ?? Data()
        return { x, y in Array(bytes[(y * width + x) * 4 ..< (y * width + x) * 4 + 4]) }
    }

    func testGradientFollowsTheCSSAngle() throws {
        let stops = [Gradient.Stop(color: .red, location: 0), Gradient.Stop(color: .blue, location: 1)]
        let right = try pixels(DSGradientLayer(DSGradient(stops: stops, angle: 90), in: Rectangle()), width: 80, height: 20)
        XCTAssertGreaterThan(right(1, 10)[0], right(1, 10)[2], "90 starts at the left edge")
        XCTAssertGreaterThan(right(78, 10)[2], right(78, 10)[0], "and ends at the right one")
        let down = try pixels(DSGradientLayer(DSGradient(stops: stops, angle: 180), in: Rectangle()), width: 80, height: 20)
        XCTAssertGreaterThan(down(40, 1)[0], down(40, 1)[2], "180 starts at the top")
        XCTAssertGreaterThan(down(40, 18)[2], down(40, 18)[0], "and ends at the bottom")
    }

    func testIconsAreInTheBundle() throws {
        let icon = try pixels(Image.dsIconCheck.resizable().foregroundStyle(.red), width: 48, height: 48)
        let drawn = (0 ..< 48).flatMap { y in (0 ..< 48).map { x in icon(x, y)[3] } }.filter { $0 > 0 }.count
        XCTAssertGreaterThan(drawn, 20)
    }
}
#endif
