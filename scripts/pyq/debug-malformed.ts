import { readFileSync, readdirSync } from "node:fs";
import * as path from "node:path";
import { CURATED_DIR } from "./paths";

const files = readdirSync(CURATED_DIR).filter((f) => f.endsWith(".json"));

function malformedScore(q: { text?: string; passage?: string }): string[] {
  const t = (q.text ?? "").replace(/\s+/g, " ").trim();
  if (!t) return ["empty"];
  const issues: string[] = [];
  // Truncated head: starts with lowercase fragment (no question label, no verb).
  if (/^[a-z][a-z\s]{0,40}[?.,]/.test(t) && !/^\([ivxlc]\)/.test(t) && !/^[A-Z][A-Za-z]{3}/.test(t)) {
    issues.push("chopped-head: " + t.slice(0, 60));
  }
  if (/^\([ivxlc]{1,4}\)\s+[a-z]{1,3}\s/.test(t)) {
    issues.push("label+fragment: " + t.slice(0, 60));
  }
  // Trailing OCR junk like "and (iv)).", "(Para 5", "as explained by the peddler." (mid-sentence)
  if (/\)\.\)$|\(Para\s*\d+$|\.\s+and \({0,2}[ivxl]+\)$/.test(t)) {
    issues.push("junk-tail: " + t.slice(-60));
  }
  if (/~/.test(t)) issues.push("tilde noise");
  if (/\[?\s*oe\s*\]?$/.test(t)) issues.push("oe noise");
  if (/\d{1,3}[./-]\d{1,3}[./-]\d{1,3}/.test(t)) issues.push("runner leaked into text");
  if (t.length > 320) issues.push("overlong (passage merged): " + t.length);
  return issues;
}

const totals = new Map<string, number>();
const samples = new Map<string, string[]>();
for (const f of files) {
  const p = JSON.parse(readFileSync(path.join(CURATED_DIR, f), "utf8"));
  if (p.status !== "ready") continue;
  for (const q of p.questions ?? []) {
    const issues = malformedScore(q);
    if (issues.length) {
      totals.set(`${q.chapterId ?? "?"} [${issues[0].split(":")[0]}]`, (totals.get(`${q.chapterId ?? "?"} [${issues[0].split(":")[0]}]`) ?? 0) + 1);
      const key = `${q.chapterId ?? "?"}`;
      const s = samples.get(key) ?? [];
      if (s.length < 4) s.push((q.text ?? "").replace(/\s+/g, " ").slice(0, 90));
      samples.set(key, s);
    }
  }
}
let total = 0;
for (const [k, v] of [...totals.entries()].sort((a, b) => b[1] - a[1])) {
  console.log(`${k}: ${v}`);
  total += v;
}
console.log("\nTOTAL flagged:", total);
console.log("\n--- samples by chapter ---");
for (const [ch, s] of samples) {
  console.log(`\n${ch}:`);
  s.forEach((x, i) => console.log(`  ${i}: ${x}`));
}