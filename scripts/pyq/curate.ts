import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import * as path from "node:path";
import { CURATED_DIR } from "./paths";
import type { CuratedPaper } from "./types";

// In-place curation of OCR'd curated drafts. The splitter should stay purely
// structural; OCR artifacts (mojibake quotes, "(if)" for "(ii)", junk runner
// lines, missing passage-start markers) are fixed HERE, directly in the source
// JSON, so reconstruction + splitting see clean text.

// ---- helpers --------------------------------------------------------------

function fixMojibake(s: string): string {
  // UTF-8 byte sequences (E2 80 98/99/9C/9D …) were decoded as cp1252, giving
  // “â€™”, “â€œ”, … Normalise the â+€+X triplet to a straight quote.
  const out: string[] = [];
  const cs = [...s];
  for (let i = 0; i < cs.length; i++) {
    const c = cs[i];
    if (c === "\u00E2" && cs[i + 1] === "\u20AC") {
      const third = cs[i + 2]?.charCodeAt(0) ?? 0;
      if (third === 8482 || third === 732) {
        out.push("'"); // ™ E2 80 99→’   ˜ E2 80 98→‘
        i += 2;
        continue;
      }
      if (third === 8220 || third === 8221 || third === 339 || third === 157) {
        out.push("\""); // ” “ œ E2 80 9C/9D→” “
        i += 2;
        continue;
      }
      if (third === 162 || third === 166 || third === 8211 || third === 8212) {
        out.push(""); // ¢→•, ¦→… (drop)
        i += 2;
        continue;
      }
    }
    out.push(c);
  }
  return out.join("");
}

// "(ii)" is frequently OCR'd as "(if)" or "(il)"; also the bare marker line.
function fixSubMarker(line: string): string {
  return line
    .replace(/^\((?:if|il)\)/g, "(ii)")
    .replace(/^\((?:if|il)\.\)/g, "(ii)");
}

// Junk lines that slip through isRunnerLine in the splitter: OCR debris like
// "<1/5/1 8", "Js oo 3 [P.T.O.", lone "EE"/"FE"/"he", graph/axis labels.
function isJunkLine(line: string): boolean {
  const t = line.trim();
  if (/^[A-Za-z]{1,3}$/.test(t)) return true;
  if (/^<?\d{1,3}[./-]\d{1,3}[./-]\d{1,3}\s+\d{1,3}\s*(?:\[?P\.?\s*T\.?\s*O\.?)?/i.test(t))
    return true;
  if (/^[A-Za-z]{2,3}\s+oo\s+\d+\s*\[?P\.\s*T\.\s*O/i.test(t)) return true;
  if (/^(oauth?|series)\b/i.test(t)) return true;
  // Graph axes / chart junk ("400 Million tonnes World", "1950 1960 1970 …").
  if (/^\d{1,4}(?:\s*\d{1,4})+\s*(million|tonnes|billion|thousand|tonne)?\s*$/i.test(t))
    return true;
  if (/^\d{1,3}\s*(million|tonnes?|billion)\s*(tonnes?|million|billion|\w+)?\s*$/i.test(t))
    return true;
  return false;
}

function cleanChunkText(text: string): string {
  const lines = text.split("\n");
  const kept: string[] = [];
  let pendingMarksFragment: string | null = null;
  for (const rawLine of lines) {
    const line = fixSubMarker(fixMojibake(rawLine).replace(/\ufeff/g, "").trim());
    if (!line) continue;
    if (isJunkLine(line)) continue;
    // A group header often splits across lines: "…within 40 words each" /
    // "2x5=10". Keep the fragment attached to the previous line.
    if (/^each\s*:?\s*$/i.test(line)) {
      pendingMarksFragment = " each :";
      continue;
    }
    if (pendingMarksFragment) {
      kept[kept.length - 1] = kept[kept.length - 1] + pendingMarksFragment;
      pendingMarksFragment = null;
    }
    kept.push(line);
  }
  return kept.join("\n");
}

// Papers whose reading section starts with prose but never got a
// "Read the passage" line. Keyed by paper filename variant; value is a string
// found at the start of the 2nd passage (insert a read-line before it).
const SECOND_PASSAGE_ANCHORS: Record<string, string> = {
  "english-core-2022-Eng_Core-1-5-1-English-Core.json":
    "Our history makes it evident",
  "english-core-2022-Eng_Core-1-5-2-English-Core.json":
    "Our history makes it evident",
  "english-core-2022-Eng_Core-1-5-3-English-Core.json":
    "Our history makes it evident",
};

// ---- main ------------------------------------------------------------------

function main() {
  const files = readdirSync(CURATED_DIR)
    .filter((f) => f.endsWith(".json") && f.startsWith("english-"))
    .sort();

  for (const f of files) {
    const filePath = path.join(CURATED_DIR, f);
    const paper = JSON.parse(readFileSync(filePath, "utf8")) as CuratedPaper;
    let changed = false;

    const questions = paper.questions.map((q) => {
      const cleaned = cleanChunkText(q.text ?? "");
      const text = cleaned;
      if (cleaned !== (q.text ?? "")) changed = true;

      const anchor = SECOND_PASSAGE_ANCHORS[f];
      const lines = text.split("\n");
      const anchorIdx = lines.findIndex(
        (l) => anchor && l.startsWith(anchor)
      );
      const prevIsRead = anchorIdx > 0 && /^read\b/i.test(lines[anchorIdx - 1] ?? "");
      if (anchorIdx >= 0 && !prevIsRead) {
        lines.splice(anchorIdx, 0, "Read the passage given below :");
        changed = true;
      }

      return { ...q, text: lines.join("\n") };
    });

    if (changed) {
      writeFileSync(filePath, JSON.stringify({ ...paper, questions }, null, 2) + "\n", "utf8");
      console.log(`curated ${f}`);
    }
  }
}

main();