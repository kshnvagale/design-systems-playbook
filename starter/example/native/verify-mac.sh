#!/usr/bin/env bash
# The native checks, on a Mac (native-build.md "The native verify command").
#
#   ./native/verify-mac.sh            iOS and Android
#   ./native/verify-mac.sh ios        or: android
#   RECORD=1 ./native/verify-mac.sh   record snapshot references after an intended visual change
#
# Needs: Node 20+, Xcode with an iOS simulator, SwiftLint (brew install swiftlint), and for
# Android a JDK 17+ plus the Android SDK (Android Studio installs both; ANDROID_HOME defaults
# to ~/Library/Android/sdk). The first time, run with RECORD=1 to write the snapshot
# references, look at the images, commit them; every later run compares against them.
# IOS_SIMULATOR="iPhone 17" picks the simulator; without it, the first iPhone found.
set -euo pipefail
cd "$(dirname "$0")/.."            # the repo root, or starter/example in the playbook
tools=scripts; [ -d scripts ] || tools=../scripts   # inside the playbook, the tools sit one level up
what="${1:-all}"
record="${RECORD:-0}"
step() { printf '\n== %s\n' "$*"; }
fail() { printf 'FAIL: %s\n' "$*" >&2; exit 1; }

step "Generated code is current (same check as CI)"
node "$tools/build-tokens.mjs" . --check

ios() {
  command -v xcodebuild >/dev/null || fail "xcodebuild not found: install Xcode"
  command -v swiftlint >/dev/null || fail "swiftlint not found: brew install swiftlint"
  local sim="${IOS_SIMULATOR:-}"
  [ -n "$sim" ] || sim="$(xcrun simctl list devices available | grep -m1 -oE 'iPhone [^(]+' | sed 's/ *$//')"
  [ -n "$sim" ] || fail "no available iPhone simulator: add one in Xcode > Settings > Components"

  local on=(-scheme ExampleDesignSystem-Package -destination "platform=iOS Simulator,name=$sim" -quiet)
  step "iOS: build on $sim"
  xcodebuild build-for-testing "${on[@]}"
  if [ "$record" = "1" ]; then
    step "iOS: record snapshot references"
    # Recording always reports a failed test, so its result says nothing. The next run does.
    TEST_RUNNER_SNAPSHOT_RECORD=1 xcodebuild test-without-building "${on[@]}" || true
  fi
  step "iOS: snapshot tests"
  local results
  results="$(mktemp -d)/tests.xcresult"
  if ! TEST_RUNNER_SNAPSHOT_RECORD=0 xcodebuild test-without-building "${on[@]}" -resultBundlePath "$results"; then
    # -quiet names the failed tests; this says why.
    xcrun xcresulttool get test-results summary --path "$results" | grep -E '"(testName|failureText)"' || true
    fail "iOS tests failed"
  fi

  step "iOS: SwiftLint rules pass on clean code"
  (cd native/ios && swiftlint lint --quiet --strict --config .swiftlint.yml LintFixtures/Clean.swift)

  step "iOS: every SwiftLint rule fires on its fixture"
  local out
  out="$(cd native/ios && swiftlint lint --quiet --config .swiftlint.yml LintFixtures/Violations.swift || true)"
  for rule in $(grep -oE '// ds_[a-z_]+$' native/ios/LintFixtures/Violations.swift | sed 's|// ||'); do
    grep -q "($rule)" <<<"$out" || fail "SwiftLint rule $rule did not fire on its fixture"
  done
  echo "all rules fired"
}

android() {
  export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
  [ -d "$ANDROID_HOME" ] || fail "Android SDK not found at $ANDROID_HOME: install Android Studio or set ANDROID_HOME"
  local snap="verifyRoborazziDebug"
  [ "$record" = "1" ] && snap="recordRoborazziDebug"

  step "Android: snapshot and accessibility tests (Robolectric, Roborazzi), then the Konsist rules"
  (cd native/android && ./gradlew --quiet ":ds-components:$snap" ":feature-sample:testDebugUnitTest")
}

case "$what" in
  ios) ios ;;
  android) android ;;
  all) ios; android ;;
  *) fail "usage: verify-mac.sh [ios|android|all]" ;;
esac
step "native verify ok"
