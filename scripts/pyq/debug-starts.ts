import { readFileSync, readdirSync } from "node:fs";
import * as path from "node:path";
import { CURATED_DIR } from "./paths";

const files = readdirSync(CURATED_DIR).filter((f) => f.endsWith(".json"));
const starts = new Map<string, number>();
const lowerSamples: string[] = [];
for (const f of files) {
  const p = JSON.parse(readFileSync(path.join(CURATED_DIR, f), "utf8"));
  if (p.status !== "ready") continue;
  for (const q of p.questions ?? []) {
    const t = (q.text ?? "").replace(/\s+/g, " ").trim();
    if (!t) continue;
    const s = t.slice(0, 30).replace(/\s+/g, " ");
    if (/^[a-z]/.test(t)) {
      const first = /^([a-z]+)/.exec(t)?.[1] ?? "?";
      starts.set(first, (starts.get(first) ?? 0) + 1);
      if (lowerSamples.length < 30) lowerSamples.push(`"${s}"` + (q.qNumber ? ` (qNum=${q.qNumber})` : ""));
    }
  }
}
console.log("--- texts starting with lowercase (first word counts) ---");
for (const [w, n] of [...starts.entries()].sort((a, b) => b[1] - a[1])) console.log(`${w}: ${n}`);
console.log("\n--- samples ---");
lowerSamples.forEach((s) => console.log(s));