// Generated from specs/button.bindings.json by build-tokens.mjs. Do not edit.
// Every function takes the same options, so a component can pass what it has; some ignore a few.
@file:Suppress("UNUSED_PARAMETER")

package com.brand.ds.tokens

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.Dp

enum class DsButtonVariant { Primary }

enum class DsButtonSize { Md }

enum class DsButtonState { Default, Hover, Focus, Pressed, Disabled }

object DsButtonTokens {
    fun containerBackground(colors: DsColors, variant: DsButtonVariant, size: DsButtonSize, state: DsButtonState): Color = when (state) {
        DsButtonState.Default, DsButtonState.Focus -> colors.backgroundAccent
        DsButtonState.Hover -> colors.backgroundAccentHover
        DsButtonState.Pressed -> colors.backgroundAccentPressed
        DsButtonState.Disabled -> colors.backgroundDisabled
    }
    fun containerGradient(colors: DsColors, variant: DsButtonVariant, size: DsButtonSize, state: DsButtonState): DsGradient = when (state) {
        DsButtonState.Default, DsButtonState.Hover, DsButtonState.Focus, DsButtonState.Pressed -> DsGradients.gradientControlFill(colors)
        DsButtonState.Disabled -> DsGradient(emptyList(), 0f)
    }
    fun labelColor(colors: DsColors, variant: DsButtonVariant, size: DsButtonSize, state: DsButtonState): Color = when (state) {
        DsButtonState.Default, DsButtonState.Hover, DsButtonState.Focus, DsButtonState.Pressed -> colors.textOnAccent
        DsButtonState.Disabled -> colors.textDisabled
    }
    fun labelTypography(variant: DsButtonVariant, size: DsButtonSize, state: DsButtonState): TextStyle = DsTypography.labelMd
    fun containerRadius(variant: DsButtonVariant, size: DsButtonSize, state: DsButtonState): Dp = DsDimens.radiusControl
    fun containerBorderWidth(variant: DsButtonVariant, size: DsButtonSize, state: DsButtonState): Dp = DsDimens.borderWidthControl
    fun containerBorderColor(colors: DsColors, variant: DsButtonVariant, size: DsButtonSize, state: DsButtonState): Color = colors.borderAccent
    fun containerElevation(colors: DsColors, variant: DsButtonVariant, size: DsButtonSize, state: DsButtonState): List<DsShadow> = DsShadows.elevationShadowControl(colors)
    fun containerPaddingInline(variant: DsButtonVariant, size: DsButtonSize, state: DsButtonState): Dp = DsDimens.spaceInsetMd
    fun containerPaddingBlock(variant: DsButtonVariant, size: DsButtonSize, state: DsButtonState): Dp = DsDimens.spaceInsetSm
    fun containerMotion(variant: DsButtonVariant, size: DsButtonSize, state: DsButtonState): DsTransition = DsMotion.motionControlFade
    fun containerMinHeight(variant: DsButtonVariant, size: DsButtonSize, state: DsButtonState): Dp = DsDimens.sizeControlMd
    fun containerMinHitArea(variant: DsButtonVariant, size: DsButtonSize, state: DsButtonState): Dp = DsDimens.sizeTargetMin
    fun focusRingColor(colors: DsColors, variant: DsButtonVariant, size: DsButtonSize, state: DsButtonState): Color? = when (state) {
        DsButtonState.Default, DsButtonState.Hover, DsButtonState.Pressed, DsButtonState.Disabled -> null
        DsButtonState.Focus -> colors.borderFocus
    }
    fun focusRingBorderWidth(variant: DsButtonVariant, size: DsButtonSize, state: DsButtonState): Dp? = when (state) {
        DsButtonState.Default, DsButtonState.Hover, DsButtonState.Pressed, DsButtonState.Disabled -> null
        DsButtonState.Focus -> DsDimens.borderWidthFocus
    }
}
