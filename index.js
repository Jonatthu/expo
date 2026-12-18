import React, { useState, useEffect } from "react";
import { registerRootComponent } from "expo";
import { Platform, View, Text, Pressable, ScrollView, StatusBar, Share } from "react-native";
import { File, Paths } from "expo-file-system";
import { labels, trials, run } from "./bench";

const ink = "#f6f7f3",
  dim = "#acb6bc",
  accent = "#bafa85";
const colors = [accent, "#ffac7c", "#a1bfff", "#98a5ad", "#ed9ae4"];
function App() {
  const [result, setResult] = useState();
  const [round, setRound] = useState(0);
  const [error, setError] = useState("");
  async function start() {
    setError("");
    setResult(null);
    setRound(0);
    try {
      const report = await run(setRound);
      new File(Paths.document, "results.json").write(JSON.stringify(report));
      console.log("LabResults", JSON.stringify(report.stats));
      if (Platform.OS === "android") {
        report.data.forEach((set, k) => console.log("LabSamples" + k, JSON.stringify(set)));
      }
      setResult(report);
    } catch (e) {
      setError(String(e));
    }
  }
  useEffect(() => {
    start();
  }, []);
  const busy = !result && !error;
  return (
    <ScrollView
      style={{ backgroundColor: "#111619" }}
      contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 62, paddingBottom: 48 }}
    >
      <StatusBar barStyle="light-content" />
      <Text style={{ color: accent, letterSpacing: 2, fontSize: 12, fontWeight: "700" }}>
        MODULE LAB / {Platform.OS.toUpperCase()}
      </Text>
      <Text style={{ color: ink, fontSize: 34, fontWeight: "700", marginTop: 10 }}>
        Native calls
      </Text>
      <Text style={{ color: dim, fontSize: 14, marginTop: 6 }}>
        Hermes · Release · Lower is faster
      </Text>
      {error ? (
        <Text style={{ color: colors[1], marginVertical: 32 }}>{error}</Text>
      ) : (
        ["Add two numbers", "Sum 64 KiB"].map((title, k) => {
          const rows = result?.stats[k];
          const max = rows && Math.max(...rows.map((row) => row[0]));
          const fmt = (v) => (k ? (v / 1000).toFixed(2) : v.toFixed(1));
          return (
            <View key={title} style={{ marginTop: 19 }}>
              <View style={{ flexDirection: "row", alignItems: "baseline", marginBottom: 10 }}>
                <Text style={{ flex: 1, color: ink, fontSize: 18, fontWeight: "600" }}>
                  {title}
                </Text>
                <Text style={{ color: dim, fontSize: 12 }}>Median / p95 · {k ? "µs" : "ns"}</Text>
              </View>
              {labels.map((label, i) => (
                <View key={label} style={{ marginVertical: 4 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                    <Text style={{ color: ink, fontSize: 14 }}>{label}</Text>
                    <Text style={{ color: ink, fontVariant: ["tabular-nums"] }}>
                      {rows ? rows[i].map(fmt).join("  /  ") : "—"}
                    </Text>
                  </View>
                  <View
                    style={{ height: 4, borderRadius: 2, backgroundColor: "#2a3235", marginTop: 6 }}
                  >
                    <View
                      style={{
                        height: 4,
                        borderRadius: 2,
                        backgroundColor: colors[i],
                        width: rows ? (rows[i][0] / max) * 100 + "%" : "0%",
                      }}
                    />
                  </View>
                </View>
              ))}
            </View>
          );
        })
      )}
      <Text style={{ color: dim, marginVertical: 15, fontSize: 13 }}>
        {busy
          ? round
            ? "Measuring " + round + " of " + trials
            : "Warming up…"
          : result
            ? "20 batches · All outputs verified"
            : "Run stopped"}
      </Text>
      <View style={{ flexDirection: "row", gap: 14 }}>
        <Pressable
          accessibilityRole="button"
          disabled={busy}
          onPress={start}
          style={{
            backgroundColor: accent,
            borderRadius: 14,
            flex: 1,
            alignItems: "center",
            padding: 16,
          }}
        >
          <Text style={{ fontWeight: "700", color: "#17220e" }}>
            {busy ? "Running…" : "Run again"}
          </Text>
        </Pressable>
        {result && (
          <Pressable
            accessibilityRole="button"
            style={{ padding: 16 }}
            onPress={() => Share.share({ message: JSON.stringify(result) })}
          >
            <Text style={{ color: ink }}>Share data</Text>
          </Pressable>
        )}
      </View>
    </ScrollView>
  );
}
registerRootComponent(App);
