#!/bin/bash
set -eu
cd "$(dirname "$0")"
mkdir -p arm64-v8a sim ios
build() {
  rustc --edition=2024 --crate-type staticlib --target "$1" -C opt-level=3 -C panic=abort lib.rs -o "$2/liblab_rust.a"
}
build aarch64-linux-android arm64-v8a
build aarch64-apple-ios-sim sim
build aarch64-apple-ios ios
if [ -d ComputeRust.xcframework ]; then mv ComputeRust.xcframework "$(mktemp -d)/"; fi
xcodebuild -create-xcframework -library sim/liblab_rust.a -library ios/liblab_rust.a -output ComputeRust.xcframework
