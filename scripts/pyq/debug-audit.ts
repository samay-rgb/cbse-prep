import { readFileSync, readdirSync } from "node:fs";
import * as path from "node:path";
import { CURATED_DIR } from "./paths";

const files = readdirSync(CURATED_DIR).filter((f) => f.endsWith(".json"));
const byChapter = new Map<string, string[]>();
for (const f of files) {
  const p = JSON.parse(readFileSync(path.join(CURATED_DIR, f), "utf8"));
  if (p.status !== "ready") continue;
  for (const q of p.questions ?? []) {
    const key = q.chapterId ?? "(none)";
    const list = byChapter.get(key) ?? [];
    list.push(q.text.replace(/\s+/g, " ").slice(0, 100));
    byChapter.set(key, list);
  }
}
for (const [ch, qs] of [...byChapter.entries()].sort((a, b) => b[1].length - a[1].length)) {
  console.log(`\n=== ${ch} (${qs.length}) ===`);
  qs.slice(0, 40).forEach((t, i) => console.log(i + ": " + t));
}