plugins {
    id("com.android.library")
    id("org.jetbrains.kotlin.plugin.compose")
    id("io.github.takahirom.roborazzi")
}

android {
    namespace = "com.brand.ds"
    // Compose 1.13 needs API 37.1 or later to compile against (checkDebugAarMetadata says so).
    compileSdk { version = release(37) { minorApiLevel = 2 } }
    defaultConfig { minSdk = 24 }
    // The generated tokens and binding code, used in place. `npm run tokens:build` writes them.
    sourceSets["main"].kotlin.directories.add("../../../build/android")
    testOptions {
        unitTests {
            isIncludeAndroidResources = true
            // Robolectric downloads its Android jars itself, past Gradle's repositories.
            all { it.systemProperty("robolectric.dependency.repo.url", "https://maven-central.storage-download.googleapis.com/maven2") }
        }
    }
}

// The references are committed, so they live with the tests, not in build/, which is ignored.
roborazzi { outputDir.set(file("src/test/snapshots")) }

dependencies {
    val composeBom = platform("androidx.compose:compose-bom:2026.12.00")
    // Foundation and UI only. Material 3 is not on this module's classpath at all, so no
    // Material type can leak through the public API (native-build.md "Make the allowlist a
    // compiler fact first"). Add it with `implementation`, never `api`, when a wrapper needs it.
    api(composeBom)
    api("androidx.compose.foundation:foundation")
    api("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-tooling-preview")
    debugImplementation("androidx.compose.ui:ui-tooling")
    debugImplementation("androidx.compose.ui:ui-test-manifest")

    testImplementation(composeBom)
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.robolectric:robolectric:4.18.1")
    testImplementation("androidx.compose.ui:ui-test-junit4")
    testImplementation("io.github.takahirom.roborazzi:roborazzi:1.82.0")
    testImplementation("io.github.takahirom.roborazzi:roborazzi-compose:1.82.0")
    testImplementation("io.github.takahirom.roborazzi:roborazzi-junit-rule:1.82.0")
    testImplementation("io.github.takahirom.roborazzi:roborazzi-accessibility-check:1.82.0")
}
