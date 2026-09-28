import { readFileSync, readdirSync } from "node:fs";
import * as path from "node:path";
import { CURATED_DIR } from "./paths";

const files = readdirSync(CURATED_DIR).filter((f) => f.endsWith(".json"));
const dist = new Map<string, number>();
let total = 0;
for (const f of files) {
  const p = JSON.parse(readFileSync(path.join(CURATED_DIR, f), "utf8"));
  if (p.status !== "ready") continue;
  for (const q of p.questions ?? []) {
    dist.set(q.chapterId, (dist.get(q.chapterId) ?? 0) + 1);
    total++;
  }
}
for (const [ch, n] of [...dist.entries()].sort((a, b) => b[1] - a[1])) {
  console.log(`${ch}: ${n}`);
}
console.log("TOTAL questions:", total);