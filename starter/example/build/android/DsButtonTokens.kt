// Generated from specs/button.bindings.json by build-tokens.mjs. Do not edit.
package com.brand.ds.tokens

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.Dp

enum class DsButtonVariant { Primary }

enum class DsButtonSize { Md }

enum class DsButtonState { Default, Hover, Focus, Pressed, Disabled }

object DsButtonTokens {
    fun containerBackground(colors: DsColors, variant: DsButtonVariant, size: DsButtonSize, state: DsButtonState): Color = when {
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Default -> colors.backgroundAccent
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Hover -> colors.backgroundAccentHover
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Focus -> colors.backgroundAccent
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Pressed -> colors.backgroundAccentPressed
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Disabled -> colors.backgroundDisabled
        else -> error("button.containerBackground: no binding")
    }
    fun labelColor(colors: DsColors, variant: DsButtonVariant, size: DsButtonSize, state: DsButtonState): Color = when {
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Default -> colors.textOnAccent
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Hover -> colors.textOnAccent
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Focus -> colors.textOnAccent
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Pressed -> colors.textOnAccent
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Disabled -> colors.textDisabled
        else -> error("button.labelColor: no binding")
    }
    fun labelTypography(variant: DsButtonVariant, size: DsButtonSize, state: DsButtonState): TextStyle = when {
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Default -> DsTypography.labelMd
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Hover -> DsTypography.labelMd
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Focus -> DsTypography.labelMd
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Pressed -> DsTypography.labelMd
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Disabled -> DsTypography.labelMd
        else -> error("button.labelTypography: no binding")
    }
    fun containerRadius(variant: DsButtonVariant, size: DsButtonSize, state: DsButtonState): Dp = when {
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Default -> DsDimens.radiusControl
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Hover -> DsDimens.radiusControl
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Focus -> DsDimens.radiusControl
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Pressed -> DsDimens.radiusControl
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Disabled -> DsDimens.radiusControl
        else -> error("button.containerRadius: no binding")
    }
    fun containerBorderWidth(variant: DsButtonVariant, size: DsButtonSize, state: DsButtonState): Dp = when {
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Default -> DsDimens.borderWidthControl
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Hover -> DsDimens.borderWidthControl
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Focus -> DsDimens.borderWidthControl
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Pressed -> DsDimens.borderWidthControl
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Disabled -> DsDimens.borderWidthControl
        else -> error("button.containerBorderWidth: no binding")
    }
    fun containerBorderColor(colors: DsColors, variant: DsButtonVariant, size: DsButtonSize, state: DsButtonState): Color = when {
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Default -> colors.borderAccent
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Hover -> colors.borderAccent
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Focus -> colors.borderAccent
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Pressed -> colors.borderAccent
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Disabled -> colors.borderAccent
        else -> error("button.containerBorderColor: no binding")
    }
    fun containerPaddingInline(variant: DsButtonVariant, size: DsButtonSize, state: DsButtonState): Dp = when {
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Default -> DsDimens.spaceInsetMd
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Hover -> DsDimens.spaceInsetMd
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Focus -> DsDimens.spaceInsetMd
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Pressed -> DsDimens.spaceInsetMd
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Disabled -> DsDimens.spaceInsetMd
        else -> error("button.containerPaddingInline: no binding")
    }
    fun containerMinHeight(variant: DsButtonVariant, size: DsButtonSize, state: DsButtonState): Dp = when {
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Default -> DsDimens.sizeControlMd
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Hover -> DsDimens.sizeControlMd
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Focus -> DsDimens.sizeControlMd
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Pressed -> DsDimens.sizeControlMd
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Disabled -> DsDimens.sizeControlMd
        else -> error("button.containerMinHeight: no binding")
    }
    fun containerMinHitArea(variant: DsButtonVariant, size: DsButtonSize, state: DsButtonState): Dp = when {
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Default -> DsDimens.sizeTargetMin
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Hover -> DsDimens.sizeTargetMin
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Focus -> DsDimens.sizeTargetMin
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Pressed -> DsDimens.sizeTargetMin
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Disabled -> DsDimens.sizeTargetMin
        else -> error("button.containerMinHitArea: no binding")
    }
    fun focusRingColor(colors: DsColors, variant: DsButtonVariant, size: DsButtonSize, state: DsButtonState): Color? = when {
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Focus -> colors.borderFocus
        else -> null
    }
    fun focusRingBorderWidth(variant: DsButtonVariant, size: DsButtonSize, state: DsButtonState): Dp? = when {
        variant == DsButtonVariant.Primary && size == DsButtonSize.Md && state == DsButtonState.Focus -> DsDimens.borderWidthFocus
        else -> null
    }
}

// Not emitted on Android yet: container.elevation (no one-to-one native mapping).
