#!/usr/bin/env bash
# Installs the parts of the Android SDK this project needs, for a Linux sandbox that has none.
# Needs dl.google.com. Does nothing for a part that is already there.
#
#   cd native/android && ./setup-sdk.sh
set -euo pipefail
cd "$(dirname "$0")"
sdk="${ANDROID_HOME:-$HOME/android-sdk}"
manager="$sdk/cmdline-tools/latest/bin/sdkmanager"
if [ ! -x "$manager" ]; then
  tmp="$(mktemp -d)"
  trap 'rm -rf "$tmp"' EXIT
  curl -fsS https://dl.google.com/android/repository/repository2-3.xml -o "$tmp/index.xml"
  zip="$(grep -o 'commandlinetools-linux-[0-9]*_latest.zip' "$tmp/index.xml" | sort -V | tail -1)"
  curl -fsS "https://dl.google.com/android/repository/$zip" -o "$tmp/tools.zip"
  unzip -q "$tmp/tools.zip" -d "$tmp"
  mkdir -p "$sdk/cmdline-tools"
  mv "$tmp/cmdline-tools" "$sdk/cmdline-tools/latest"
fi
"$manager" "platforms;android-37.2" "build-tools;36.0.0" > /dev/null
echo "sdk.dir=$sdk" > local.properties
echo "Android SDK ready in $sdk"
