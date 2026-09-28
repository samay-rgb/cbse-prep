import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import * as path from "node:path";
import { CURATED_DIR } from "./paths";

// Cleanup pass over the baked (status=ready) English + Vistas per-question
// files. It does NOT re-run the splitter (deadlines: files are baked); it
// instead:
//   1. fixes chapter mis-tags (the old bake fell back to eng-rattrap for any
//      unmatched literature question, which pulled in Indigo / Going Places /
//      Aunt Jennifer / A Thing of Beauty / out-of-syllabus "Evans" cards),
//   2. drops OCR-malformed cards (chopped heads, leaked page runners, section
//      headers merged into a card, tilde/OE noise, overlong multi-question
//      dumps), keeping only clean per-question cards.

interface Q {
  qNumber?: string;
  chapterId: string;
  type: string;
  difficulty: string;
  marks: number;
  text: string;
  passage?: string;
  options?: string[];
}

// ---- re-tagging -------------------------------------------------------------

const RULES: [string, RegExp][] = [
  ["eng-indigo", /\b(gandhi|champaran|motihari|sharecroppers?|civil disobedience|indigo share)\b/i],
  ["eng-going-places", /\b(roger skunk|danny casey|jansie|sophie\b|story[- ]?telling.*(jack|father)|jack.*(daughter|story|father))\b/i],
  ["eng-aunt-jennifer", /\b(aunt jennifer|adrienne rich)\b/i],
  ["eng-thing-beauty", /\b(keats|things of beauty|endless fountain)\b/i],
  ["eng-last-lesson", /\b(franz|last lesson|m\.?\s?hamel|prussian)\b/i],
  ["eng-lost-spring", /\b(lost spring|saheb|firozabad|mukesh|bangle[- ]?makers|garbage collectors)\b/i],
  ["eng-deep-water", /\b(deep water|william douglas|ymca|wentworth)\b/i],
  ["eng-rattrap", /\b(rattrap|rat trap|peddler|crofter|edla|iron master|kronor)\b/i],
  ["eng-poets-pancakes", /\b(poets and pancakes|gemini studios|asokamitran|subbu)\b/i],
  ["eng-interview", /\b(the interview|umberto eco|robert frost)\b/i, ],
  ["eng-mother-66", /\b(my mother at sixty|kamala das)\b/i],
  ["eng-keeping-quiet", /\b(keeping quiet|pablo neruda|exotic moment)\b/i],
  ["eng-roadside-stand", /\b(roadside stand|robert frost)\b/i],
  ["vistas-third-level", /\b(third level|jack finney|galesburg|grand central|charley)\b/i],
  ["vistas-tiger-king", /\b(tiger king|maharaja|dewan|prophet)\b/i],
  ["vistas-journey-earth", /\b(journey to the end of the earth|tishani doshi|antarctica)\b/i],
  ["vistas-enemy", /\b(the enemy|sadao|pearl s[.]? buck|hana\b)\b/i],
  ["vistas-face-of-it", /\b(on the face of it|derry|mr[.]? lamb)\b/i],
  ["vistas-memories-childhood", /\b(memories of childhood|zitkala|bama|kuravan)\b/i],
];

const WRITING_RE =
  /\b(notice|letter|article|report|speech|invitation|cancellation|advertisement|bio-data|letter to the editor|circular|application for the post)\b/i;

// Re-tag a card that is currently (wrongly) eng-rattrap. Returns the fix.
function retag(q: Q): string {
  // A clean Rattrap card stays put.
  if (/\b(rattrap|rat trap|edla|crofter|kronor|iron master)\b/i.test(q.text)) return "eng-rattrap";
  const t = q.text;
  for (const [id, re] of RULES) {
    if (re.test(t)) return id;
  }
  if (WRITING_RE.test(t)) return "eng-writing-skills";
  // Out-of-syllabus Evans cards and anything else unidentifiable: drop marker.
  return "__drop__";
}

// ---- malformed detection ----------------------------------------------------

function isMalformed(q: Q): string | null {
  const t = (q.text ?? "").replace(/\s+/g, " ").trim();
  if (!t || t.length < 5) return "empty";
  // Multi-question dump: "from the nine given below : 1x8=8 (1) ... (9) ..." or
  // a writing prompt merged with the following reading q / section header.
  if (/\(?\(\d\)|\(\(\d+\)/g.test(t) && /(given below|section)/i.test(t)) return "number-dump";
  // A section header leaked into the same card as the question (classic
  // "SECTION - B (Writing) 8 Marks You are ..." merged card).
  if (/SECTION\s*-?\s*[A-C]/i.test(t)) return "section-merged";
  if (/\b(WRITING|LITERATURE)\s+\(\s*\d+\s*marks?\s*\)/i.test(t)) return "section-merged";
  // Chopped head: bare lowercase fragment like "activities ?",
  // "regarding brown fat percentage". No leading "(i)" label, no capitalised
  // question start.
  if (
    /^[a-z]/.test(t) &&
    !/^\([ivxlc]+\)/i.test(t) &&
    !/^(i|ii|iii|iv|v|vi|vii|viii|ix|x)\b/i.test(t) &&
    !/^[a-z]{4,}[,]\s/.test(t)
  ) {
    return "chopped-head";
  }
  // Label attached to a bare lowercase fragment ("(i) as explained by",
  // "(ii) in the les", "(iii) endless fountain in the poem") -> question head
  // was chopped off by OCR page break. Only when the fragment is tiny.
  if (/^\([ivxlc]{1,4}\)\s+(as|in|of|the|and|with|also|how|what|why|to|a|an|it|this|that|from|for)\s/i.test(t))
    return "label-fragment";
  // Leaked option lines where the splitter failed (card starts mid-option list).
  if (/^\((c|C|d|D)\)\s/.test(t)) return "option-leak";
  // OCR page-runner leaked into the question body.
  if (/\d{1,3}[./-]\d{1,3}[./-]\d{1,3}/.test(t)) return "runner";
  if (/\[\s*c?ke?\d+\s*\]|\bP\.?\s*T\.?\s*O\.?\b|\[\s*OE\s*\]|~\s*~/i.test(t)) return "ocr-noise";
  // Truncated tail junk: "(Para 5", "and (iv)).", mid-sentence cut-offs from
  // OCR page breaks.
  if (/\(para\s*\d+\s*$/i.test(t)) return "junk-tail";
  if (/\)\)\s*\.\s*$|and\s+\(\s*[ivxlc]+\s*\)\s*\)/i.test(t)) return "junk-tail";
  if (t.length > 500) return "overlong";
  return null;
}

// ---- driver ----------------------------------------------------------------

const files = readdirSync(CURATED_DIR)
  .filter((f) => f.endsWith(".json") && f.startsWith("english-"))
  .sort();

let droppedTotal = 0;
let retaggedTotal = 0;
for (const f of files) {
  const filePath = path.join(CURATED_DIR, f);
  const paper = JSON.parse(readFileSync(filePath, "utf8"));
  const before = (paper.questions ?? []).length;
  const kept: Q[] = [];
  let dropped = 0;
  let retagged = 0;
  for (const q of paper.questions ?? []) {
    const mal = isMalformed(q);
    if (mal) {
      dropped++;
      continue;
    }
    if (q.chapterId === "eng-rattrap") {
      const fixed = retag(q);
      if (fixed === "__drop__") {
        dropped++;
        continue;
      }
      if (fixed !== "eng-rattrap") {
        q.chapterId = fixed;
        retagged++;
      }
    }
    kept.push(q);
  }
  paper.questions = kept;
  writeFileSync(filePath, JSON.stringify(paper, null, 2) + "\n");
  droppedTotal += dropped;
  retaggedTotal += retagged;
  console.log(
    `${f}: ${before} -> ${kept.length} (dropped ${dropped}, retagged ${retagged})`
  );
}
console.log(`\nTOTAL dropped ${droppedTotal}, retagged ${retaggedTotal}`);