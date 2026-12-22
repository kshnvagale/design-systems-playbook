// The example system on Android (native-build.md "Distribution"): :ds-components compiles the
// token build's Android output in place (../../build/android, generated, never edited) plus the
// hand-written components. :feature-sample is a product module that may use only the system.
//
//   ../verify-mac.sh android     unit and snapshot tests (Robolectric, Roborazzi), Konsist rules
pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = "example-design-system-android"
include(":ds-components", ":feature-sample")
