const assert = require("node:assert/strict");
const percentile = (values) => {
  const sorted = values.slice().sort((a, b) => a - b);
  const n = sorted.length;
  return [(sorted[n / 2 - 1] + sorted[n / 2]) / 2, sorted[Math.ceil(n * 0.95) - 1]];
};
for (const device of ["iphone", "moto"]) {
  const runs = [1, 2, 3].map((i) => require("./results/" + device + "-" + i + ".json"));
  for (const r of runs) {
    assert.deepEqual(r.counts, [50000, 120]);
    assert.deepEqual(r.labels, [
      "Expo C++",
      "Expo Rust",
      "Nitro C++",
      "Direct JSI",
      device === "iphone" ? "Expo Swift" : "Expo Kotlin",
    ]);
    assert.deepEqual(
      r.stats,
      r.data.map((set) =>
        set.map((row) => {
          assert.equal(row.length, 20);
          assert(row.every((x) => Number.isFinite(x) && x > 0));
          return percentile(row);
        }),
      ),
    );
  }
  for (const k of [0, 1]) {
    const format = (v) => (v / (k ? 1000 : 1)).toFixed(k ? 2 : 1);
    for (const [idx, name] of runs[0].labels.entries()) {
      const values = runs.flatMap((run) => run.data[k][idx]);
      console.log(
        device,
        k,
        name,
        percentile(values).map(format).join(" / "),
        runs.map((run) => format(run.stats[k][idx][0])).join(" "),
      );
    }
  }
}
