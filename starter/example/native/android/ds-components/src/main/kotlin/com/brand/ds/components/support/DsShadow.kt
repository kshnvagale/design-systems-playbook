package com.brand.ds.components.support

import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.dropShadow
import androidx.compose.ui.draw.innerShadow
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.shadow.Shadow
import androidx.compose.ui.unit.DpOffset
import com.brand.ds.tokens.DsShadow

/** Draws the layers of a shadow token. Put it before `background`, so the fill covers the inside. */
internal fun Modifier.dsShadow(layers: List<DsShadow>, shape: Shape): Modifier = layers.fold(this) { modifier, layer ->
    val shadow = Shadow(radius = layer.blur, color = layer.color, spread = layer.spread, offset = DpOffset(layer.x, layer.y))
    if (layer.inset) modifier.innerShadow(shape, shadow) else modifier.dropShadow(shape, shadow)
}
