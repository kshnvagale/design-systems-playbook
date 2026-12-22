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
        switch (variant, size, state) {
        case (.primary, .md, .default): return .dsBackgroundAccent
        case (.primary, .md, .focus): return .dsBackgroundAccent
        case (.primary, .md, .pressed): return .dsBackgroundAccentPressed
        case (.primary, .md, .disabled): return .dsBackgroundDisabled
        }
    }
    public static func labelColor(variant: DSButtonVariant, size: DSButtonSize, state: DSButtonState) -> Color {
        switch (variant, size, state) {
        case (.primary, .md, .default): return .dsTextOnAccent
        case (.primary, .md, .focus): return .dsTextOnAccent
        case (.primary, .md, .pressed): return .dsTextOnAccent
        case (.primary, .md, .disabled): return .dsTextDisabled
        }
    }
    public static func labelTypography(variant: DSButtonVariant, size: DSButtonSize, state: DSButtonState) -> Font {
        switch (variant, size, state) {
        case (.primary, .md, .default): return .dsLabelMd
        case (.primary, .md, .focus): return .dsLabelMd
        case (.primary, .md, .pressed): return .dsLabelMd
        case (.primary, .md, .disabled): return .dsLabelMd
        }
    }
    public static func containerRadius(variant: DSButtonVariant, size: DSButtonSize, state: DSButtonState) -> CGFloat {
        switch (variant, size, state) {
        case (.primary, .md, .default): return DSTokens.radiusControl
        case (.primary, .md, .focus): return DSTokens.radiusControl
        case (.primary, .md, .pressed): return DSTokens.radiusControl
        case (.primary, .md, .disabled): return DSTokens.radiusControl
        }
    }
    public static func containerBorderWidth(variant: DSButtonVariant, size: DSButtonSize, state: DSButtonState) -> CGFloat {
        switch (variant, size, state) {
        case (.primary, .md, .default): return DSTokens.borderWidthControl
        case (.primary, .md, .focus): return DSTokens.borderWidthControl
        case (.primary, .md, .pressed): return DSTokens.borderWidthControl
        case (.primary, .md, .disabled): return DSTokens.borderWidthControl
        }
    }
    public static func containerBorderColor(variant: DSButtonVariant, size: DSButtonSize, state: DSButtonState) -> Color {
        switch (variant, size, state) {
        case (.primary, .md, .default): return .dsBorderAccent
        case (.primary, .md, .focus): return .dsBorderAccent
        case (.primary, .md, .pressed): return .dsBorderAccent
        case (.primary, .md, .disabled): return .dsBorderAccent
        }
    }
    public static func containerPaddingInline(variant: DSButtonVariant, size: DSButtonSize, state: DSButtonState) -> CGFloat {
        switch (variant, size, state) {
        case (.primary, .md, .default): return DSTokens.spaceInsetMd
        case (.primary, .md, .focus): return DSTokens.spaceInsetMd
        case (.primary, .md, .pressed): return DSTokens.spaceInsetMd
        case (.primary, .md, .disabled): return DSTokens.spaceInsetMd
        }
    }
    public static func containerMinHeight(variant: DSButtonVariant, size: DSButtonSize, state: DSButtonState) -> CGFloat {
        switch (variant, size, state) {
        case (.primary, .md, .default): return DSTokens.sizeControlMd
        case (.primary, .md, .focus): return DSTokens.sizeControlMd
        case (.primary, .md, .pressed): return DSTokens.sizeControlMd
        case (.primary, .md, .disabled): return DSTokens.sizeControlMd
        }
    }
    public static func containerMinHitArea(variant: DSButtonVariant, size: DSButtonSize, state: DSButtonState) -> CGFloat {
        switch (variant, size, state) {
        case (.primary, .md, .default): return DSTokens.sizeTargetMin
        case (.primary, .md, .focus): return DSTokens.sizeTargetMin
        case (.primary, .md, .pressed): return DSTokens.sizeTargetMin
        case (.primary, .md, .disabled): return DSTokens.sizeTargetMin
        }
    }
    public static func focusRingColor(variant: DSButtonVariant, size: DSButtonSize, state: DSButtonState) -> Color? {
        switch (variant, size, state) {
        case (.primary, .md, .focus): return .dsBorderFocus
        default: return nil
        }
    }
    public static func focusRingBorderWidth(variant: DSButtonVariant, size: DSButtonSize, state: DSButtonState) -> CGFloat? {
        switch (variant, size, state) {
        case (.primary, .md, .focus): return DSTokens.borderWidthFocus
        default: return nil
        }
    }
}

// Not emitted on iOS yet: container.elevation (no one-to-one native mapping).
