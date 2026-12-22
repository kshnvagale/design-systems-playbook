// The example system on Android (native-build.md "Distribution"): :ds-components compiles the
// token build's Android output in place (../../build/android, generated, never edited) plus the
// hand-written components. :feature-sample is a product module that may use only the system.
//
//   ./setup-sdk.sh              the Android SDK, for a Linux sandbox that has none
//   ../verify-mac.sh android     unit and snapshot tests (Robolectric, Roborazzi), Konsist rules
pluginManagement {
    repositories {
        google()
        // Google's own mirror of Maven Central first: Central turns away busy shared addresses,
        // which is what a CI runner or a cloud sandbox has.
        maven("https://maven-central.storage-download.googleapis.com/maven2")
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        maven("https://maven-central.storage-download.googleapis.com/maven2")
        mavenCentral()
    }
}
rootProject.name = "example-design-system-android"
include(":ds-components", ":feature-sample")
