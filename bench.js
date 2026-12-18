import { Platform } from "react-native";
import { requireNativeModule, requireOptionalNativeModule } from "expo";
import { NitroModules } from "react-native-nitro-modules";

export const labels = [
  "Expo C++",
  "Expo Rust",
  "Nitro C++",
  "Direct JSI",
  Platform.OS === "ios" ? "Expo Swift" : "Expo Kotlin",
];
export const trials = 20;
const counts = [50000, 120];
const requireTrue = (value, reason) => {
  if (!value) throw Error(reason);
};

function setup() {
  requireTrue(global.HermesInternal && !__DEV__, "Use a Hermes release build");
  requireTrue(NitroModules, "Nitro failed to initialize");
  const lab = requireNativeModule("Lab");
  const problem = lab.install();
  if (problem) throw Error(problem);
  const cpp = requireOptionalNativeModule("LabCpp");
  if (!cpp) throw Error("Baseline: LabCpp is registered but Expo cannot resolve it");
  const rust = requireNativeModule("RustMath");
  requireTrue(cpp === requireNativeModule("LabCpp"), "Module identity changed");
  requireTrue(!requireOptionalNativeModule("LabMissing"), "Unexpected module");
  for (const m of [cpp, rust]) {
    for (const bad of [() => m.add("3", 2), () => m.sum({}), () => m.sum()]) {
      let rejected = false;
      try {
        bad();
      } catch {
        rejected = true;
      }
      requireTrue(rejected, "Invalid input accepted");
    }
  }
  return [cpp, rust, global.labNitro, global.labRaw, lab];
}

function sample(m, input, kind, n) {
  let result = 0;
  const start = performance.now();
  if (kind === 0) {
    for (let i = 0; i < n; i++) result += m.add(i, 3);
  } else {
    for (let i = 0; i < n; i++) result += m.sum(input);
  }
  const elapsed = performance.now() - start;
  requireTrue(result === (kind === 0 ? (n * (n + 5)) / 2 : n * 8355840), "Incorrect batch result");
  return (elapsed * 1e6) / n;
}

export async function run(update) {
  const engines = setup();
  const bytes = Uint8Array.from({ length: 65536 }, (_, i) => i & 255);
  const data = counts.map(() => engines.map(() => []));
  for (const m of engines) {
    requireTrue(m.sum(new ArrayBuffer(0)) === 0, "Empty buffer");
    bytes[0] = 42;
    requireTrue(m.sum(bytes.buffer) === 8355882, "Mutation not visible");
    bytes[0] = 0;
  }
  for (let r = -engines.length; r < trials; r++) {
    for (let j = 0; j < engines.length; j++) {
      const engine = (r + engines.length + j) % engines.length;
      for (const k of [0, 1]) {
        const value = sample(engines[engine], bytes.buffer, k, counts[k]);
        if (r >= 0) data[k][engine].push(value);
      }
    }
    update(Math.max(0, r + 1));
    await new Promise((resolve) => setTimeout(resolve, 16));
  }
  const stats = data.map((rows) =>
    rows.map((values) => {
      const s = [...values].sort((a, b) => a - b);
      return [(s[9] + s[10]) / 2, s[18]];
    }),
  );
  return { labels, counts, data, stats };
}
