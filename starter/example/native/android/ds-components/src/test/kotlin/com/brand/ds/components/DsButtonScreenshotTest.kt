package com.brand.ds.components

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onRoot
import com.brand.ds.tokens.DsDimens
import com.brand.ds.tokens.DsTheme
import com.github.takahirom.roborazzi.ExperimentalRoborazziApi
import com.github.takahirom.roborazzi.RoborazziATFAccessibilityCheckOptions
import com.github.takahirom.roborazzi.RoborazziATFAccessibilityChecker
import com.github.takahirom.roborazzi.captureRoboImage
import com.github.takahirom.roborazzi.checkRoboAccessibility
import org.junit.Assert.assertThrows
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/**
 * The snapshot matrix from native-build.md: states x {light, dark} x {1x, 2x font scale}, on the
 * JVM with Robolectric, no emulator. `recordRoborazziDebug` writes references; commit them, then
 * `verifyRoborazziDebug` fails on any pixel change. The accessibility checks are Google's
 * Accessibility Test Framework: missing labels, small touch targets, low contrast.
 *
 * `enableAccessibilityChecks()` from ui-test-junit4-accessibility does nothing under Robolectric,
 * so it passes a button with no label. The last test keeps this check honest.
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
        states(dark = false)
        compose.onRoot().captureRoboImage()
    }

    @Test fun dark() {
        states(dark = true)
        compose.onRoot().captureRoboImage()
    }

    @OptIn(ExperimentalRoborazziApi::class)
    private fun checkAccessibility() = compose.onRoot().checkRoboAccessibility(
        RoborazziATFAccessibilityCheckOptions(failureLevel = RoborazziATFAccessibilityChecker.CheckLevel.Warning),
    )

    @Test fun lightFontScale200() {
        states(dark = false, fontScale = 2f)
        compose.onRoot().captureRoboImage()
    }

    // No disabled button here: WCAG 1.4.3 exempts its contrast, and the checker does not know that.
    private fun enabledOnly(dark: Boolean) = compose.setContent {
        DsTheme(darkTheme = dark) {
            Box(Modifier.background(DsTheme.colors.backgroundCanvas).padding(DsDimens.spaceInsetLg)) { DsButton(text = "Pay now", onClick = {}) }
        }
    }

    @Test fun accessibleInLight() {
        enabledOnly(dark = false)
        checkAccessibility()
    }

    @Test fun accessibleInDark() {
        enabledOnly(dark = true)
        checkAccessibility()
    }

    @Test fun accessibilityCheckCatchesABadButton() {
        compose.setContent { Box(Modifier.size(5.dp).clickable {}) }
        assertThrows(Throwable::class.java) { checkAccessibility() }
    }
}
