plugins {
    id("com.android.library")
    id("org.jetbrains.kotlin.plugin.compose")
}

android {
    namespace = "com.brand.feature.sample"
    compileSdk = 36
    defaultConfig { minSdk = 24 }
}

dependencies {
    // A product module depends on the system, never on Material directly.
    implementation(project(":ds-components"))
    testImplementation("junit:junit:4.13.2")
    testImplementation("com.lemonappdev:konsist:0.18.1")
}
