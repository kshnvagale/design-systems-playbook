// Generated from icons/*.svg by build-tokens.mjs. Do not edit.
package com.brand.ds.tokens

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.addPathNodes
import androidx.compose.ui.unit.dp

/** Every icon, in black: tint it with the text colour it sits beside. */
object DsIcons {
    val ArrowRight: ImageVector by lazy {
        icon("arrow-right", 24f, 24f, mirror = true) {
            addPath(addPathNodes("M5 12L19 12"), stroke = ink, strokeLineWidth = 2f, strokeLineCap = StrokeCap.Butt, strokeLineJoin = StrokeJoin.Miter)
            addPath(addPathNodes("M13 6l6 6-6 6"), stroke = ink, strokeLineWidth = 2f, strokeLineCap = StrokeCap.Butt, strokeLineJoin = StrokeJoin.Miter)
        }
    }
    val Check: ImageVector by lazy {
        icon("check", 24f, 24f, mirror = false) {
            addPath(addPathNodes("M5 12.5L10 17.5L19 7.5"), stroke = ink, strokeLineWidth = 2f, strokeLineCap = StrokeCap.Butt, strokeLineJoin = StrokeJoin.Miter)
        }
    }

    private val ink = SolidColor(Color.Black)

    private fun icon(name: String, width: Float, height: Float, mirror: Boolean, draw: ImageVector.Builder.() -> Unit): ImageVector =
        ImageVector.Builder(name = name, defaultWidth = width.dp, defaultHeight = height.dp, viewportWidth = width, viewportHeight = height, autoMirror = mirror).apply(draw).build()
}
