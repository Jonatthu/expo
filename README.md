# Expo module lab

This Expo SDK 59 app compares two experimental C++ factories with direct JSI, a real Nitro HybridObject and an Expo Modules 2.0 method on each platform. The Expo Rust row calls Rust through C++ and a C ABI. All five paths are synchronous. See [the benchmark](bench.js), [the native adapters](modules/lab/cpp/Lab.cpp), [Swift](modules/lab/ios/LabModule.swift), [Kotlin](modules/lab/android/src/main/java/dev/expolab/LabModule.kt) and [Rust](modules/lab/rust/lib.rs).

<img src="results/ios.png" width="300" alt="iOS simulator, including Swift"> <img src="results/android.png" width="300" alt="Moto G Power, including Kotlin">

## Results

Hermes release builds with React Native 0.89.1, Expo 59.0.3 and Nitro 0.37.2. Each pair is median / p95 of **batch averages** over three launches on a physical phone. Lower is faster. The screenshots show individual runs, including a simulator run excluded from the table.

| Implementation | iPhone 18 Pro Max add (ns) | Moto G Power 2025 add (ns) | iPhone sum (µs) | Moto sum (µs) |
| --- | ---: | ---: | ---: | ---: |
| Expo C++ | 22.3 / 25.6 | 115.0 / 122.3 | 15.11 / 17.31 | 10.55 / 11.05 |
| Expo Rust | 22.4 / 25.8 | 117.8 / 123.3 | 2.87 / 3.35 | 10.55 / 11.31 |
| Nitro C++ | 53.6 / 59.0 | 205.3 / 215.1 | 15.48 / 17.06 | 11.58 / 13.96 |
| Direct JSI | 22.3 / 24.6 | 115.5 / 124.3 | 15.11 / 16.95 | 10.54 / 12.29 |
| Expo Swift | 28.6 / 32.6 | — | 2.87 / 3.22 | — |
| Expo Kotlin | — | 232.1 / 251.6 | — | 152.21 / 179.79 |

The app rotates the five implementations through all starting positions. It discards five warmup rounds and keeps 20 rounds per launch. Each batch adds two doubles 50,000 times or sums the same 65,536 bytes 120 times. Every batch checks the accumulated output. Startup, registration and lookup occur before timing. Use `node summarize.cjs` to check the raw results in nanoseconds and reproduce the table.

- Expo C++ and direct JSI use identical host functions. The comparison checks whether resolving the object through Expo adds overhead on later calls.
- Nitro uses its C++ prototype, method dispatch and buffer converter with the same C++ arithmetic. The host functions have fewer responsibilities than a HybridObject.
- The byte test includes conversion and computation. Swift borrows a JavaScriptArrayBuffer. Kotlin receives a ByteArray. The C++ and Rust loops borrow the JSI memory only until return. Compiler optimization, vectorization and copying can dominate these timings. The comparison does not isolate language speed or prove general parity.
- These are microbenchmarks on two devices. No thermal controls, GC isolation, async calls or worklet measurements.

## Reproduce

Use separate sibling checkouts outside any monorepo. This example targets arm64 on macOS with Xcode, CocoaPods, Android SDK, JDK and Rust installed. Use a development team you control and a unique bundle ID for a physical iPhone.

```sh
git clone --depth 1 -b codex/cpp-module-factories https://github.com/Jonatthu/expo.git expo-cpp-review
git clone --depth 1 -b codex/cpp-module-lab https://github.com/Jonatthu/expo.git expo-cpp-lab
cd expo-cpp-lab
npm ci --legacy-peer-deps
rustup target add aarch64-linux-android aarch64-apple-ios-sim aarch64-apple-ios
bash modules/lab/rust/build.sh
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

The preparation script copies the experimental header into this app's disposable SDK installation and transpiles the changed resolver. A fresh npm install resets the patch. To reproduce lookup failure, copy only the header and leave the stock resolver in place. The app runs automatically, writes results.json in its documents directory and offers Run again and Share data. Release measurements briefly occupy the JS thread.
