import SwiftUI
import DSTokens

/// The system's Button on iOS: a `ButtonStyle` over `SwiftUI.Button`, so focus, traits,
/// keyboard and pointer behaviour come from the system (native-build.md, "Style system
/// controls; do not reimplement them"). Every value comes from `DSButtonTokens`, which is
/// generated from specs/button.bindings.json.
///
///     Button("Pay now", action: pay).buttonStyle(.ds(.primary))
public struct DSButtonStyle: ButtonStyle {
    private let variant: DSButtonVariant
    private let size: DSButtonSize
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.isFocused) private var isFocused

    public init(_ variant: DSButtonVariant = .primary, size: DSButtonSize = .md) {
        self.variant = variant
        self.size = size
    }

    public func makeBody(configuration: Configuration) -> some View {
        let state: DSButtonState = !isEnabled ? .disabled
            : configuration.isPressed ? .pressed
            : isFocused ? .focus
            : .default
        let t = Resolved(variant: variant, size: size, state: state)
        let shape = RoundedRectangle(cornerRadius: t.radius, style: .continuous)

        return configuration.label
            .font(t.font)
            .foregroundStyle(t.labelColor)
            .padding(.horizontal, t.paddingInline)
            .padding(.vertical, t.paddingBlock)
            .frame(minHeight: t.minHeight)
            .background { DSGradientLayer(t.gradient, in: shape) }
            .background(shape.fill(t.background))
            .background { DSShadowLayers(t.shadows, in: shape) }
            .overlay(shape.strokeBorder(t.borderColor, lineWidth: t.borderWidth))
            .overlay {
                if let ring = t.focusRing {
                    shape.inset(by: -(ring.width + 1)).strokeBorder(ring.color, lineWidth: ring.width)
                }
            }
            // The hit area is space around the button, never a taller button (skill trap).
            .frame(minWidth: t.hitArea, minHeight: t.hitArea)
            .contentShape(Rectangle())
            // Fades of colour only, so they stay on under Reduce Motion.
            .animation(t.motion, value: state)
    }

    private struct Resolved {
        let font: Font, labelColor: Color, background: Color, borderColor: Color
        let radius: CGFloat, borderWidth: CGFloat, paddingInline: CGFloat, paddingBlock: CGFloat, minHeight: CGFloat, hitArea: CGFloat
        let gradient: DSGradient, shadows: [DSShadow], motion: Animation
        let focusRing: (color: Color, width: CGFloat)?

        init(variant v: DSButtonVariant, size s: DSButtonSize, state st: DSButtonState) {
            font = DSButtonTokens.labelTypography(variant: v, size: s, state: st)
            labelColor = DSButtonTokens.labelColor(variant: v, size: s, state: st)
            background = DSButtonTokens.containerBackground(variant: v, size: s, state: st)
            gradient = DSButtonTokens.containerGradient(variant: v, size: s, state: st)
            borderColor = DSButtonTokens.containerBorderColor(variant: v, size: s, state: st)
            radius = DSButtonTokens.containerRadius(variant: v, size: s, state: st)
            borderWidth = DSButtonTokens.containerBorderWidth(variant: v, size: s, state: st)
            paddingInline = DSButtonTokens.containerPaddingInline(variant: v, size: s, state: st)
            paddingBlock = DSButtonTokens.containerPaddingBlock(variant: v, size: s, state: st)
            shadows = DSButtonTokens.containerElevation(variant: v, size: s, state: st)
            motion = DSButtonTokens.containerMotion(variant: v, size: s, state: st)
            minHeight = DSButtonTokens.containerMinHeight(variant: v, size: s, state: st)
            hitArea = DSButtonTokens.containerMinHitArea(variant: v, size: s, state: st)
            if let c = DSButtonTokens.focusRingColor(variant: v, size: s, state: st),
               let w = DSButtonTokens.focusRingBorderWidth(variant: v, size: s, state: st) {
                focusRing = (c, w)
            } else {
                focusRing = nil
            }
        }
    }
}

public extension ButtonStyle where Self == DSButtonStyle {
    /// `.buttonStyle(.ds(.primary))`: the idiom agents already write lands on the system.
    static func ds(_ variant: DSButtonVariant = .primary, size: DSButtonSize = .md) -> DSButtonStyle {
        DSButtonStyle(variant, size: size)
    }
}

#Preview("Button states") {
    VStack(spacing: DSTokens.spaceGapMd) {
        Button("Pay now") {}.buttonStyle(.ds(.primary))
        Button("Unavailable") {}.buttonStyle(.ds(.primary)).disabled(true)
    }
    .padding(DSTokens.spaceInsetLg)
    .background(Color.dsBackgroundCanvas)
}
