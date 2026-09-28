import { readFileSync, readdirSync } from "node:fs";
import * as path from "node:path";
import { CURATED_DIR } from "./paths";

const files = readdirSync(CURATED_DIR).filter((f) => f.endsWith(".json"));
let shown = 0;
for (const f of files) {
  const p = JSON.parse(readFileSync(path.join(CURATED_DIR, f), "utf8"));
  if (p.status !== "ready") continue;
  for (const q of p.questions ?? []) {
    const t = (q.text ?? "").replace(/\s+/g, " ").trim();
    if (t.length > 320 && shown < 16) {
      console.log(`[${q.chapterId}] ${t.slice(0, 200)}`);
      console.log("      ...tail:", t.slice(-90));
      console.log("---");
      shown++;
    }
  }
}
console.log("shown", shown);