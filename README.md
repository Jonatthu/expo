# Expo module lab

This Expo SDK 59 app measures typed C++, macro-generated Rust, direct JSI and a platform method written in Swift or Kotlin with Expo Modules 2.0. The Rust macro emits a C ABI table that the shared JSI adapter binds on first lookup. All four paths are synchronous. See [the benchmark](bench.js), [the native adapters](modules/lab/cpp/Lab.cpp), [Swift](modules/lab/ios/LabModule.swift), [Kotlin](modules/lab/android/src/main/java/dev/expolab/LabModule.kt) and [Rust](modules/lab/rust/src/lib.rs).

<img src="results/ios.png" width="300" alt="iOS simulator, including Swift"> <img src="results/android.png" width="300" alt="Moto G Power, including Kotlin">

## Results

Hermes release builds with React Native 0.89.1 and Expo 59.0.3. Each pair is median / p95 of **batch averages** over three launches on a physical phone. Lower is faster. The screenshots show individual runs, including a simulator run excluded from the table.

| Implementation | iPhone 18 Pro Max add (ns) | Moto G Power 2025 add (ns) | iPhone sum (µs) | Moto sum (µs) |
| --- | ---: | ---: | ---: | ---: |
| Expo C++ | 27.7 / 74.3 | 121.9 / 146.8 | 18.23 / 35.83 | 10.62 / 11.29 |
| Expo Rust | 29.5 / 79.0 | 129.1 / 151.4 | 3.48 / 7.98 | 10.59 / 11.21 |
| Direct JSI | 26.7 / 73.0 | 119.2 / 142.4 | 18.39 / 35.82 | 10.63 / 11.46 |
| Expo Swift | 34.6 / 93.4 | — | 3.49 / 7.97 | — |
| Expo Kotlin | — | 245.8 / 269.4 | — | 152.67 / 159.70 |

The second iPhone launch was slower across all four paths. For example, the median for C++ addition was 26.3, 71.2 and 26.6 ns across the three launches. All runs are included.

The p95 describes batch averages. Individual calls can take longer.

The app rotates the four implementations through all starting positions. It discards four warmup rounds and keeps 20 rounds per launch. Each batch adds two doubles 50,000 times or sums the same 65,536 bytes 120 times. Every batch checks the accumulated output. Startup, registration and lookup occur before timing. Use `node summarize.cjs` to check the raw results in nanoseconds and reproduce the table.

- Expo C++ binds typed functions. Direct JSI uses handwritten host functions. Both call the same C++ kernels.
- The byte test includes conversion and computation. Swift borrows a JavaScriptArrayBuffer. Kotlin receives a ByteArray. The C++ and Rust loops borrow the JSI memory only until return. Compiler optimization, vectorization and copying can dominate these timings. These measurements do not isolate language speed.
- These are microbenchmarks on two devices. No thermal controls, GC isolation, async calls or worklet measurements.

## Reproduce

Use separate sibling checkouts outside any monorepo. This example targets arm64 on macOS with Xcode, CocoaPods, Android SDK, JDK and Rust installed. Use a development team you control and a unique bundle ID for a physical iPhone.

```sh
git clone --depth 1 -b codex/cpp-module-factories https://github.com/Jonatthu/expo.git expo-cpp-review
git clone --depth 1 -b codex/cpp-module-lab https://github.com/Jonatthu/expo.git expo-cpp-lab
cd expo-cpp-lab
npm ci --legacy-peer-deps
rustup target add aarch64-linux-android aarch64-apple-ios-sim aarch64-apple-ios
node prepare.cjs ../expo-cpp-review
npx expo prebuild --no-install
(cd ios && pod install)
(cd ios && xcodebuild -workspace ModuleLab.xcworkspace -scheme ModuleLab -configuration Release -destination 'generic/platform=iOS Simulator' -derivedDataPath ../out SWIFT_ENABLE_EXPLICIT_MODULES=NO ARCHS=arm64 ONLY_ACTIVE_ARCH=YES CODE_SIGNING_ALLOWED=NO)
xcrun simctl install booted out/Build/Products/Release-iphonesimulator/ModuleLab.app
xcrun simctl launch booted dev.expolab.cppbench
(cd android && ./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a --max-workers=5 "-Dorg.gradle.jvmargs=-Xmx6g -XX:MaxMetaspaceSize=2g")
adb install -r android/app/build/outputs/apk/release/app-release.apk
adb shell am start -n dev.expolab.cppbench/.MainActivity
```

The preparation script copies the experimental headers, Cargo crate and build helpers into this app's disposable SDK installation and transpiles the changed resolver. Cargo runs inside the Xcode and CMake builds. A fresh npm install resets the patch. To reproduce lookup failure, copy the native files and leave the stock resolver in place. The app runs automatically, writes results.json in its documents directory and offers Run again and Share data. Release measurements briefly occupy the JS thread.
