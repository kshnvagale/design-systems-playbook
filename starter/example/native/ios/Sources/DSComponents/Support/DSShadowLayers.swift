import SwiftUI
import DSTokens

/// Draws the layers of a shadow token behind a shape. SwiftUI's `.shadow` has no spread, so each
/// layer is the shape itself, grown by the spread, blurred and moved. Inset layers are left out:
/// draw those with `ShapeStyle.shadow(.inner(...))` on the fill.
struct DSShadowLayers<S: InsettableShape>: View {
    private let layers: [DSShadow]
    private let shape: S

    init(_ layers: [DSShadow], in shape: S) {
        self.layers = layers.filter { !$0.inset }
        self.shape = shape
    }

    var body: some View {
        ForEach(layers.indices, id: \.self) { index in
            let layer = layers[index]
            shape
                .inset(by: -layer.spread)
                .fill(layer.color)
                .blur(radius: layer.blur / 2)
                .offset(x: layer.x, y: layer.y)
        }
    }
}
