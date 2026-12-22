// Generated from specs/dialog.bindings.json by build-tokens.mjs. Do not edit.
// Every function takes the same options, so a component can pass what it has; some ignore a few.
@file:Suppress("UNUSED_PARAMETER")

package com.brand.ds.tokens

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.Dp

object DsDialogTokens {
    fun containerBackground(colors: DsColors): Color = colors.backgroundSurface
    fun containerColor(colors: DsColors): Color = colors.textDefault
    fun containerBorderColor(colors: DsColors): Color = colors.borderDefault
    val containerBorderWidth: Dp get() = DsDimens.borderWidthSurface
    val containerRadius: Dp get() = DsDimens.radiusSurface
    fun containerElevation(colors: DsColors): List<DsShadow> = DsShadows.elevationShadowOverlay(colors)
    val containerPaddingInline: Dp get() = DsDimens.spaceInsetLg
    val containerPaddingBlock: Dp get() = DsDimens.spaceInsetLg
    val containerMaxWidth: Dp get() = DsDimens.sizeDialogMd
    fun titleColor(colors: DsColors): Color = colors.textDefault
    val titleTypography: TextStyle get() = DsTypography.titleMd
    fun bodyColor(colors: DsColors): Color = colors.textMuted
    val bodyTypography: TextStyle get() = DsTypography.bodyMd
    fun scrimBackground(colors: DsColors): Color = colors.overlayDefault
}
