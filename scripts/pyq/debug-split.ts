import { readFileSync, readdirSync } from "node:fs";
import * as path from "node:path";
import { splitPaperText, reconstructCuratedText } from "./split";
import { CURATED_DIR } from "./paths";

// Reconstructs the raw per-paper text from a curated draft, then re-splits
// with splitPaperText().
function main() {
  const files = readdirSync(CURATED_DIR)
    .filter((f) => f.endsWith(".json"))
    .sort();
  for (const f of files) {
    const paper = JSON.parse(readFileSync(path.join(CURATED_DIR, f), "utf8")) as {
      questions: { text: string; options?: string[]; section?: string }[];
      source?: { year?: number };
    };
    const raw = reconstructCuratedText(paper.questions ?? []);
    const split = splitPaperText(raw); // half - see diagnostics
    const junk = /front|cover|instructions|Q\.? ?P|roll no/i;
    const real = split.filter(
      (q) => !junk.test(q.text) && q.text.length >= 8 && q.text.length < 2000
    );
    console.log(
      `${f}: raw${raw.length} -> split=${split.length} real=${real.length}`
    );
  }
}

main();