import SwiftUI
import DSTokens

/// Fills a shape with a gradient token, or draws nothing when the token has no stops. Put it above
/// the solid background: `.background { DSGradientLayer(...) }` before `.background(shape.fill(...))`.
struct DSGradientLayer<S: Shape>: View {
    private let gradient: DSGradient
    private let shape: S

    init(_ gradient: DSGradient, in shape: S) {
        self.gradient = gradient
        self.shape = shape
    }

    var body: some View {
        if !gradient.stops.isEmpty {
            GeometryReader { box in
                shape.fill(gradient.linear(in: box.size))
            }
        }
    }
}
