package com.brand.ds.components.support

import androidx.compose.foundation.background
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Shape
import com.brand.ds.tokens.DsGradient

/** Fills a shape with a gradient token, over the solid background. A token with no stops draws nothing. */
internal fun Modifier.dsGradient(gradient: DsGradient, shape: Shape): Modifier =
    gradient.brush()?.let { background(it, shape) } ?: this
