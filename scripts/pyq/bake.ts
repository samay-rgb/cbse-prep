import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import * as path from "node:path";
import { splitPaperText, reconstructCuratedText } from "./split";
import { CURATED_DIR } from "./paths";

// Original enrich chapter rules (kept in sync with scripts/pyq/enrich.ts).
const CHAPTER_RULES: [string, RegExp][] = [
  ["eng-last-lesson", /\b(last lesson)\b|franz|m[.]?\s?hamel/i],
  ["eng-lost-spring", /\b(lost spring)\b|saheb|firozabad|mukesh/i],
  ["eng-deep-water", /\b(deep water)\b|william douglas|ymca|wentworth/i],
  ["eng-rattrap", /\b(rattrap)\b|peddler|edla|iron[ -]?[mM]ills/i],
  ["eng-indigo", /\b(indigo)\b|louis fischer|champaran|shukla/i],
  ["eng-poets-pancakes", /poets and pancakes|gemini studios|asokamitran/i],
  ["eng-interview", /\b(the interview)\b|umberto eco/i],
  ["eng-going-places", /going places|sophie.*jansie|jansie.*sophie/i],
  ["eng-mother-66", /my mother at sixty|kamala das|ashy|\blong[i]?d/gi],
  ["eng-keeping-quiet", /keeping quiet|pablo neruda|exotic moment|whales/i],
  ["eng-thing-beauty", /thing of beauty|keats|bower|loveliness/i],
  ["eng-roadside-stand", /roadside stand|robert frost/i],
  ["eng-aunt-jennifer", /aunt jennifer/i],
  ["vistas-third-level", /third level|jack finney|galesburg|grand central/i],
  ["vistas-tiger-king", /tiger king|maharaja|dewan|prophet/i],
  ["vistas-journey-earth", /journey to the end of the earth|tishani doshi|antarctica/i],
  ["vistas-enemy", /\b(the enemy)\b|sadao|pearl s[.]? buck/i],
  ["vistas-face-of-it", /on the face of it|d?erry|mr[.]? lamb/i],
  ["vistas-memories-childhood", /memories of childhood|zitkala|bama|kuravan/i],
];
const WRITING_PAT = /\b(notice|letter|article|report|speech|invitation|cancellation|advertisement|bio-data|letter to the editor|circular|application for the post)\b/i;

function chapterOf(text: string, hasPassage: boolean): string {
  if (hasPassage) return "eng-reading-skills";
  const lower = text.toLowerCase();
  for (const [id, re] of CHAPTER_RULES) {
    if (re.test(lower) || re.test(text)) return id;
  }
  if (WRITING_PAT.test(lower)) return "eng-writing-skills";
  return "eng-rattrap"; // conservative default for literature groups
}

function clean(q: { text: string; passage?: string; marks: number; type: string; qNumber?: string }) {
  let text = q.text;
  let passage = (q.passage ?? "").trim();

  passage = passage
    .split("\n")
    .filter(
      (l) =>
        !/^(questions from|the seven questions given below|based on your understanding|read the passage given below|read the following passage)/i.test(l.trim())
    )
    .join("\n")
    .trim();
  passage = passage
    .split("\n")
    .filter((l) => !/^\s*(\d{1,3}[./-]\d{1,3}[./-]\d{1,3}(?:\s+\d+)?|\d{1,3}\s*P\.?\s*T\.?\s*O|\[oe\])\s*$/i.test(l.trim()))
    .join("\n")
    .trim();

  text = text.replace(/\nWhat accelerated the plastic waste in India \?/i, "");
  text = text.replace(/\nHow are certain states in India recycling plastic waste,?\s*\d*\s*\n?productively \?/i, "");
  text = text.replace(/~\s*~\s*/g, "").replace(/\s{2,}/g, " ").trim();
  return { text, passage };
}

function main() {
  const files = readdirSync(CURATED_DIR)
    .filter((f) => f.endsWith(".json") && f.startsWith("english-"))
    .sort();

  for (const f of files) {
    const filePath = path.join(CURATED_DIR, f);
    const paper = JSON.parse(readFileSync(filePath, "utf8"));
    if (paper.status === "ready") continue; // already baked
    const raw = reconstructCuratedText(paper.questions ?? []);
    const split = splitPaperText(raw);
    const out = [];

    for (const q of split) {
      const c = clean(q);
      if (!c.text || c.text.length < 8) continue;

      // Writing tasks that got merged into one card share the paper: split the
      // invitation-style Q on "Attempt ANY ONE from A and B" for section B, and
      // keep (A)/(B) blocks as one card as the splitter intended.
      if (c.text.toLowerCase().includes("attempt any one from a and b")) {
        const idx = c.text.toLowerCase().indexOf("attempt any one from a and b");
        const head = c.text.slice(0, idx).trim();
        const rest = c.text.slice(idx).trim();
        if (head) {
          out.push({
            qNumber: "3",
            chapterId: "eng-writing-skills",
            type: "short_answer",
            difficulty: "medium",
            marks: 3,
            text: head,
          });
        }
        out.push({
          qNumber: "4",
          chapterId: "eng-writing-skills",
          type: "short_answer",
          difficulty: q.marks >= 4 ? "hard" : "medium",
          marks: q.marks >= 4 ? 5 : q.marks,
          text: rest,
        });
        continue;
      }

      const chapterId = chapterOf(c.text, !!c.passage);
      const wasMasterpiece = /attempt any one|attempt any two|answer any (one|two|three|four|five|six)|any \d+ of the/gi.test(c.text);

      out.push({
        qNumber: q.qNumber ? String(q.qNumber).toLowerCase() : undefined,
        chapterId,
        type: q.type,
        difficulty: q.marks >= 4 ? "hard" : q.marks <= 1 ? "easy" : "medium",
        marks: q.marks,
        text: c.text,
        options: q.options && q.options.length >= 2 ? q.options : undefined,
        ...(c.passage ? { passage: c.passage } : {}),
      });
      if (wasMasterpiece) void 0;
    }

    paper.questions = out;
    paper.status = "ready"; // baked: import directly, skip destructive enrich re-run
    writeFileSync(filePath, JSON.stringify(paper, null, 2) + "\n");
    console.log(`${f}: ${out.length} questions`);
  }
}

main();