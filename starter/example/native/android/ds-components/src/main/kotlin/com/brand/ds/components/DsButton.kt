package com.brand.ds.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.sizeIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import com.brand.ds.tokens.DsButtonSize
import com.brand.ds.tokens.DsButtonState
import com.brand.ds.tokens.DsButtonTokens
import com.brand.ds.tokens.DsButtonVariant
import com.brand.ds.tokens.DsTheme

/**
 * The system's Button on Android. Built on compose-foundation, so no Material type is in its
 * API (native-build.md). Every value comes from [DsButtonTokens], generated from
 * specs/button.bindings.json; this file decides only layout and state.
 *
 * Follows the AndroidX API guidelines: required, then modifier, then optional parameters.
 * The label is a string here to keep the example small; a production Button takes a slot.
 */
@Composable
fun DsButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    variant: DsButtonVariant = DsButtonVariant.Primary,
    size: DsButtonSize = DsButtonSize.Md,
    enabled: Boolean = true,
    interactionSource: MutableInteractionSource? = null,
) {
    val source = interactionSource ?: remember { MutableInteractionSource() }
    val pressed by source.collectIsPressedAsState()
    val hovered by source.collectIsHoveredAsState()
    val focused by source.collectIsFocusedAsState()
    val state = when {
        !enabled -> DsButtonState.Disabled
        pressed -> DsButtonState.Pressed
        focused -> DsButtonState.Focus
        hovered -> DsButtonState.Hover
        else -> DsButtonState.Default
    }
    val colors = DsTheme.colors
    val t = DsButtonTokens
    val shape = RoundedCornerShape(t.containerRadius(variant, size, state))
    val ringColor = t.focusRingColor(colors, variant, size, state)
    val ringWidth = t.focusRingBorderWidth(variant, size, state)

    // The hit area is space around the button, never a taller button.
    Box(
        modifier = modifier
            .sizeIn(minWidth = t.containerMinHitArea(variant, size, state), minHeight = t.containerMinHitArea(variant, size, state))
            .clickable(interactionSource = source, indication = null, enabled = enabled, role = Role.Button, onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        val ring = if (ringColor != null && ringWidth != null) {
            Modifier.border(ringWidth, ringColor, RoundedCornerShape(t.containerRadius(variant, size, state) + ringWidth + 1.dp)).padding(ringWidth + 1.dp)
        } else {
            Modifier
        }
        Box(
            modifier = ring
                .clip(shape)
                .background(t.containerBackground(colors, variant, size, state), shape)
                .border(t.containerBorderWidth(variant, size, state), t.containerBorderColor(colors, variant, size, state), shape)
                .defaultMinSize(minHeight = t.containerMinHeight(variant, size, state))
                .padding(horizontal = t.containerPaddingInline(variant, size, state)),
            contentAlignment = Alignment.Center,
        ) {
            BasicText(text = text, style = t.labelTypography(variant, size, state).copy(color = t.labelColor(colors, variant, size, state)))
        }
    }
}
