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

  function isRunner(line: string): boolean {
    const t = line.trim();
    if (!t) return true;
    if (/^p\.?\s*t\.?\s*o\.?$/i.test(t)) return true;
    if (/^\.?\d{1,3}[./-]\d{1,3}[./-]\d{1,3}(?:\s+\d{1,3})?(?:\s+p\.?\s*t\.?\s*o\.?)?$/i.test(t)) return true;
    if (/^\d{1,3}[./-]\d{1,3}[./-]\d{1,3}\s+\d{1,3}\s*\[\s*P\.?\s*T\.?\s*O\.?/i.test(t)) return true;
    if (/^page\s+\d+\s+(of\s+\d+)?$/i.test(t)) return true;
    if (/^\d+\s*$/.test(t)) return true;
    if (/^\[\s*oe\s*\]$/i.test(t)) return true;
    if (t.length <= 2) return true;
    if (/^[A-Za-z]{1,3}$/.test(t)) return true;
    return false;
  }
  function isNote(l: string): boolean {
    const t = l.trim();
    if (/for the (visually impaired|blind) candidates/i.test(t)) return true;
    if (/in lieu of q/i.test(t)) return true;
    return false;
  }
  function subMarker(line: string): RegExpExecArray | null {
    return /^\(?([ivxlc]{1,4})\)?\.?\s+(.+)$/.exec(line);
  }
  function isPassageStart(line: string): boolean {
    return /^read (the |the following |the given )?(passage|extract)/i.test(line.trim()) ||
      /^case study/i.test(line.trim());
  }
  function isSectionHeader(line: string): boolean {
    if (/^section\s+[a-e]/i.test(line.trim())) return true;
    const m = /^\(?\s*(reading|writing|literature)\s*\)?\s*(?:\(\s*\d+\s*marks?\s*\))?\s*$/i.exec(line.trim());
    return m !== null;
  }

  const absurd = (s: string) => s.replace(/\ufeff/g, "").trim();
  const cleaned = raw
    .replace(/\r/g, "")
    .split("\n")
    .map(absurd)
    .filter((l) => !isRunner(l) && !isNote(l));

  console.log("cleaned len", cleaned.length);
  for (let i = 0; i < cleaned.length; i++) {
    const l = cleaned[i];
    console.log(`${i}: [${l.slice(0, 80)}] S=${isSectionHeader(l)} P=${isPassageStart(l)} sub=${subMarker(l)?.[1] ?? ""}`);
  }
  const split = splitPaperText(raw);
  console.log(`\n${split.length} questions`);
}

main();