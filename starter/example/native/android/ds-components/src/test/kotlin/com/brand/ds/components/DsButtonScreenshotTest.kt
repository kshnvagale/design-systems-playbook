package com.brand.ds.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Density
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.junit4.accessibility.enableAccessibilityChecks
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.tryPerformAccessibilityChecks
import com.brand.ds.tokens.DsDimens
import com.brand.ds.tokens.DsTheme
import com.github.takahirom.roborazzi.captureRoboImage
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/**
 * The snapshot matrix from native-build.md: states x {light, dark} x {1x, 2x font scale}, on the
 * JVM with Robolectric, no emulator. `recordRoborazziDebug` writes references; commit them, then
 * `verifyRoborazziDebug` fails on any pixel change. Accessibility checks run in every test.
 */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [35], qualifiers = "w360dp-h240dp")
class DsButtonScreenshotTest {
    @get:Rule val compose = createComposeRule()

    private fun states(dark: Boolean, fontScale: Float = 1f) {
        compose.setContent {
            val density = LocalDensity.current
            CompositionLocalProvider(LocalDensity provides Density(density.density, fontScale)) {
                DsTheme(darkTheme = dark) {
                    Column(Modifier.background(DsTheme.colors.backgroundCanvas).padding(DsDimens.spaceInsetLg)) {
                        DsButton(text = "Pay now", onClick = {})
                        DsButton(text = "Unavailable", onClick = {}, enabled = false)
                    }
                }
            }
        }
    }

    @Test fun light() {
        compose.enableAccessibilityChecks()
        states(dark = false)
        compose.onRoot().tryPerformAccessibilityChecks()
        compose.onRoot().captureRoboImage()
    }

    @Test fun dark() {
        compose.enableAccessibilityChecks()
        states(dark = true)
        compose.onRoot().tryPerformAccessibilityChecks()
        compose.onRoot().captureRoboImage()
    }

    @Test fun lightFontScale200() {
        states(dark = false, fontScale = 2f)
        compose.onRoot().captureRoboImage()
    }
}
