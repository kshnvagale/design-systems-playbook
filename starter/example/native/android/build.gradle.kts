// AGP 9 compiles Kotlin itself (built-in Kotlin): no org.jetbrains.kotlin.android plugin.
// Declaring the Compose compiler plugin here aligns the Kotlin Gradle plugin to its version.
plugins {
    id("com.android.library") version "9.5.3" apply false
    id("org.jetbrains.kotlin.plugin.compose") version "2.5.0" apply false
    id("io.github.takahirom.roborazzi") version "1.82.0" apply false
}
