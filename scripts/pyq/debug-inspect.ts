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
  const split = splitPaperText(raw);
  console.log(`${f}: ${split.length} questions`);
  split.forEach((q, i) => {
    if (i < 40)
      console.log(
        `Q${i + 1} [${q.type} m=${q.marks}${q.passage ? " p" : ""}] ${q.text.split("\n")[0].slice(0, 100)}`
      );
  });
}

main();