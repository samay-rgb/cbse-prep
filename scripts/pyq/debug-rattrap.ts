import { readFileSync, readdirSync } from "node:fs";
import * as path from "node:path";
import { CURATED_DIR } from "./paths";

const files = readdirSync(CURATED_DIR).filter((f) => f.endsWith(".json"));
const show: string[] = [];
for (const f of files) {
  const p = JSON.parse(readFileSync(path.join(CURATED_DIR, f), "utf8"));
  if (p.status !== "ready") continue;
  for (const q of p.questions ?? []) {
    if (q.chapterId !== "eng-rattrap") continue;
    const t = (q.text ?? "").replace(/\s+/g, " ").trim();
    show.push(`[${f.replace("english-core-", "").replace(".json", "")}] ${t.slice(0, 110)}`);
  }
}
show.forEach((s, i) => console.log(i + ": " + s));