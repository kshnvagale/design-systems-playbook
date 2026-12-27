// Generated from specs/button.bindings.json by build-tokens.mjs. Do not edit.
import SwiftUI

public enum DSButtonVariant: String, CaseIterable, Sendable {
    case primary
}

public enum DSButtonSize: String, CaseIterable, Sendable {
    case md
}

public enum DSButtonState: CaseIterable, Sendable {
    case `default`
    case focus
    case pressed
    case disabled
}

public enum DSButtonTokens {
    public static func containerBackground(variant: DSButtonVariant, size: DSButtonSize, state: DSButtonState) -> Color {
        switch state {
        case .default, .focus: return .dsBackgroundAccent
        case .pressed: return .dsBackgroundAccentPressed
        case .disabled: return .dsBackgroundDisabled
        }
    }
    public static func containerGradient(variant: DSButtonVariant, size: DSButtonSize, state: DSButtonState) -> DSGradient {
        switch state {
        case .default, .focus, .pressed: return DSGradients.gradientControlFill
        case .disabled: return DSGradient(stops: [], angle: 0)
        }
    }
    public static func labelColor(variant: DSButtonVariant, size: DSButtonSize, state: DSButtonState) -> Color {
        switch state {
        case .default, .focus, .pressed: return .dsTextOnAccent
        case .disabled: return .dsTextDisabled
        }
    }
    public static func labelTypography(variant: DSButtonVariant, size: DSButtonSize, state: DSButtonState) -> Font { .dsLabelMd }
    public static func containerRadius(variant: DSButtonVariant, size: DSButtonSize, state: DSButtonState) -> CGFloat { DSTokens.radiusControl }
    public static func containerBorderWidth(variant: DSButtonVariant, size: DSButtonSize, state: DSButtonState) -> CGFloat { DSTokens.borderWidthControl }
    public static func containerBorderColor(variant: DSButtonVariant, size: DSButtonSize, state: DSButtonState) -> Color { .dsBorderAccent }
    public static func containerElevation(variant: DSButtonVariant, size: DSButtonSize, state: DSButtonState) -> [DSShadow] { DSShadows.elevationShadowControl }
    public static func containerPaddingInline(variant: DSButtonVariant, size: DSButtonSize, state: DSButtonState) -> CGFloat { DSTokens.spaceInsetMd }
    public static func containerPaddingBlock(variant: DSButtonVariant, size: DSButtonSize, state: DSButtonState) -> CGFloat { DSTokens.spaceInsetSm }
    public static func containerMotion(variant: DSButtonVariant, size: DSButtonSize, state: DSButtonState) -> Animation { DSTokens.motionControlFade }
    public static func containerMinHeight(variant: DSButtonVariant, size: DSButtonSize, state: DSButtonState) -> CGFloat { DSTokens.sizeControlMd }
    public static func containerMinHitArea(variant: DSButtonVariant, size: DSButtonSize, state: DSButtonState) -> CGFloat { DSTokens.sizeTargetMin }
    public static func focusRingColor(variant: DSButtonVariant, size: DSButtonSize, state: DSButtonState) -> Color? {
        switch state {
        case .default, .pressed, .disabled: return nil
        case .focus: return .dsBorderFocus
        }
    }
    public static func focusRingBorderWidth(variant: DSButtonVariant, size: DSButtonSize, state: DSButtonState) -> CGFloat? {
        switch state {
        case .default, .pressed, .disabled: return nil
        case .focus: return DSTokens.borderWidthFocus
        }
    }
}
