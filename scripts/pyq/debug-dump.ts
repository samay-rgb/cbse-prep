import { readFileSync } from "node:fs";
import * as path from "node:path";
import { splitPaperText, reconstructCuratedText } from "./split";
import { CURATED_DIR } from "./paths";

function main() {
  const f = process.argv[2];
  const paper = JSON.parse(readFileSync(path.join(CURATED_DIR, f), "utf8")) as {
    questions: { text: string; section?: string }[];
  };
  const raw = reconstructCuratedText(paper.questions ?? []);
  const cleaned = raw
    .replace(/\r/g, "")
    .split("\n")
    .map((s) => s.replace(/\ufeff/g, "").trim());
  console.log(`TOTAL LINES ${cleaned.length}`);
  cleaned.forEach((l, i) => {
    if (i < 60)
      console.log(`${i}: ${l.slice(0, 150).replace(/\t/g, "␉")}`);
  });
  const split = splitPaperText(raw);
  console.log(`\n${split.length} questions\n`);
}

main();