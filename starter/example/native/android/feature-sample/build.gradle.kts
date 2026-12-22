plugins {
    id("com.android.library")
    id("org.jetbrains.kotlin.plugin.compose")
}

android {
    namespace = "com.brand.feature.sample"
    // Compose 1.13 needs API 37.1 or later to compile against (checkDebugAarMetadata says so).
    compileSdk { version = release(37) { minorApiLevel = 2 } }
    defaultConfig { minSdk = 24 }
}

dependencies {
    // A product module depends on the system, never on Material directly.
    implementation(project(":ds-components"))
    testImplementation("junit:junit:4.13.2")
    testImplementation("com.lemonappdev:konsist:0.18.1")
}
