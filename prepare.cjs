// Build only the changed resolver in the disposable SDK 59 installation.
const fs = require("node:fs");
const path = require("node:path");
const core = path.resolve(process.argv[2] || "../expo-cpp-review", "packages/expo-modules-core");
const dest = "node_modules/expo-modules-core";
const name = "common/cpp/include/ExpoModulesCore/CppModule.h";
fs.copyFileSync(path.join(core, name), path.join(dest, name));
const { code } = require("@babel/core").transformFileSync(
  path.join(core, "src/requireNativeModule.ts"),
  {
    configFile: false,
    babelrc: false,
    plugins: ["@babel/plugin-transform-typescript"],
  },
);
fs.writeFileSync(dest + "/build/requireNativeModule.js", code);
fs.copyFileSync(
  path.join(core, "src/requireNativeModule.ts"),
  dest + "/src/requireNativeModule.ts",
);
