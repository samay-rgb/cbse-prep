import { readdirSync, writeFileSync, readFileSync, mkdirSync } from "node:fs";
import * as path from "node:path";
import type { Difficulty, QuestionType } from "../../src/lib/types";
import type { CuratedPaper, CuratedQuestion } from "./types";
import { CURATED_DIR } from "./paths";

interface Rule {
  chapterId: string;
  re: RegExp;
}

const CHAPTER_RULES: Rule[] = [
  { chapterId: "eng-last-lesson", re: /\b(last lesson)\b|franz|m[.]?\s?hamel/i },
  { chapterId: "eng-lost-spring", re: /\b(lost spring)\b|saheb|firozabad|mukesh/i },
  { chapterId: "eng-deep-water", re: /\b(deep water)\b|william douglas|ymca|wentworth/i },
  { chapterId: "eng-rattrap", re: /\b(rattrap)\b|peddler|edla|iron[ -]?[mM]ills/i },
  { chapterId: "eng-indigo", re: /\b(indigo)\b|louis fischer|champaran|shukla/i },
  { chapterId: "eng-poets-pancakes", re: /poets and pancakes|gemini studios|asokamitran/i },
  { chapterId: "eng-interview", re: /\b(the interview)\b|umberto eco/i },
  { chapterId: "eng-going-places", re: /going places|sophie.*jansie|jansie.*sophie/i },
  { chapterId: "eng-mother-66", re: /my mother at sixty|kamala das|ashy|\blong[i]?d/gi },
  { chapterId: "eng-keeping-quiet", re: /keeping quiet|pablo neruda|exotic moment|whales/i },
  { chapterId: "eng-thing-beauty", re: /thing of beauty|keats|bower|loveliness/i },
  { chapterId: "eng-roadside-stand", re: /roadside stand|robert frost/i },
  { chapterId: "eng-aunt-jennifer", re: /aunt jennifer/i },
  { chapterId: "vistas-third-level", re: /third level|jack finney|galesburg|grand central/i },
  { chapterId: "vistas-tiger-king", re: /tiger king|maharaja|dewan|prophet/i },
  { chapterId: "vistas-journey-earth", re: /journey to the end of the earth|tishani doshi|antarctica/i },
  { chapterId: "vistas-enemy", re: /\b(the enemy)\b|sadao|pearl s[.]? buck/i },
  { chapterId: "vistas-face-of-it", re: /on the face of it|d?erry|mr[.]? lamb/i },
  { chapterId: "vistas-memories-childhood", re: /memories of childhood|zitkala|bama|kuravan/i },
];

const WRITING_RE =
  /\b(notice|letter|article|report|speech|invitation|cancellation|advertisement|bio-data|letter to the editor|circular)\b/i;

function hasFlag(name: string): boolean {
  return process.argv.includes(`--${name}`);
}

const GARBAGE =
  /^(general instructions|series\s*:|q\.?\s*p\.?\s*code|roll no|time allowed|maximum marks|please check|please write|attempt all questions|attach this|\d+\/\d+|page\s+\d+\s+of)/i;

function looksGarbage(q: CuratedQuestion): boolean {
  const t = q.text.trim();
  if (t.length < 60) return true;
  if (GARBAGE.test(t)) return true;
  if (!/[?.:]/.test(t) && t.split("\n").length < 4) return true;
  return false;
}

// Normalizes/marks a question; returns null if the chunk is not usable.
interface Enriched {
  chapterId: string;
  type: QuestionType;
  difficulty: Difficulty;
  marks: number;
  text: string;
  passage?: string;
  options?: string[];
  qNumber?: string;
  section?: string;
}

function normalizeOptions(lines: string[]): string[] {
  const out: string[] = [];
  for (const raw of lines) {
    let line = raw.trim();
    if (!/^\(([A-E])\)\s+/.test(line)) continue;
    line = line.replace(/^\([A-E]\)\s+/, "");
    const parts = line.split(/\s*\(([B-E])\)\s/);
    let items = parts.length > 1 ? [line.slice(0, line.indexOf("(" + parts[0] + ")")).trim()] : [line];
    if (parts.length > 1) {
      items = [parts[0].trim(), ...parts.slice(1).map((p, i) => (i % 2 === 0 ? "" : p).trim())];
    }
    for (let it of items) {
      it = it.trim();
      if (it && it.length >= 6 && it.length <= 200 && !/\b(1x\d|marks|q\.?\s?p)/i.test(it)) {
        if (!out.includes(it)) out.push(it);
      }
    }
  }
  return out.slice(0, 5);
}

function splitInlineOptions(text: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const m of text.matchAll(/(^|\n)\s*\(([A-E])\)\s+([^\n]{4,220})/g)) {
    const opt = m[3].trim();
    if (/^(or\b|\d|\s*$)/i.test(opt)) continue;
    const clean = opt.replace(/\s+/g, " ");
    if (clean.length < 6 || clean.length > 220) continue;
    if (/\b(1x\d|marks|read the|draft|your school|attempt)/i.test(clean)) continue;
    if (!seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
    }
  }
  return out;
}

function inferMarks(text: string): number | undefined {
  if (/[(\[]\s*(\d{1,2})\s*marks?\s*[)\]]/i.test(text)) {
    return Number(/[(\[]\s*(\d{1,2})\s*marks?\s*[)\]]/i.exec(text)![1]);
  }
  if (/\b(\d{1,2})\s*M\b/i.test(text) && !/\dM\s*Marks/i.test(text)) {
    return Number(/\b(\d{1,2})\s*M\b/i.exec(text)![1]);
  }
  if (/\b(\d)\s*x\s*(\d)\s*=\s*(\d{1,2})\b/i.test(text)) {
    const m = /\b(\d)\s*x\s*(\d)\s*=\s*(\d{1,2})\b/i.exec(text)!;
    return Number(m[3]) > Number(m[1]) ? Number(m[3]) : Number(m[1]);
  }
  return undefined;
}

function enrich(q: CuratedQuestion): Enriched | null {
  const text = q.text.trim();
  if (!text) return null;

  for (const rule of CHAPTER_RULES) {
    if (rule.re.test(text)) {
      return build(q, text, rule.chapterId);
    }
  }
  if (WRITING_RE.test(text)) {
    return build(q, text, "eng-writing-skills");
  }
  return build(q, text, "eng-reading-skills");
}

function build(q: CuratedQuestion, text: string, chapterId: string): Enriched | null {
  let options = q.options?.length ? q.options.map((o) => o.trim()) : [];
  if (!options.length || options.length < 2) {
    options = splitInlineOptions(text);
  }
  options = normalizeOptions(options);

  let type: QuestionType;
  if (/assertion|reason/i.test(text) && options.length >= 2) {
    type = "assertion_reason";
  } else if (options.length >= 2) {
    type = "mcq";
  } else if (inferMarks(text) != null && inferMarks(text)! >= 4) {
    type = "long_answer";
  } else {
    type = "short_answer";
  }

  const marks = inferMarks(text) ?? (type === "mcq" ? 1 : type === "long_answer" ? 5 : 2);
  const difficulty: Difficulty = marks >= 5 ? "hard" : marks <= 1 ? "easy" : "medium";

  return {
    chapterId,
    type,
    difficulty,
    marks,
    text,
    passage: q.passage ? q.passage.trim() : undefined,
    options: options.length ? options : undefined,
    qNumber: q.qNumber,
    section: q.section,
  };
}

function main() {
  const force = hasFlag("--force");
  mkdirSync(CURATED_DIR, { recursive: true });
  const files = readdirSync(CURATED_DIR)
    .filter((f) => f.endsWith(".json"))
    .sort();
  let total = 0;
  let dropped = 0;
  for (const f of files) {
    const filePath = path.join(CURATED_DIR, f);
    const paper = JSON.parse(readFileSync(filePath, "utf8")) as CuratedPaper;
    if (paper.subjectId !== "english-core") {
      console.log(`skip (not english-core): ${f}`);
      continue;
    }
    if (paper.status === "ready" && !force) {
      console.log(`skip (already enriched): ${f}`);
      continue;
    }
    const out: CuratedQuestion[] = [];
    for (const q of paper.questions ?? []) {
      if (looksGarbage(q)) {
        dropped++;
        continue;
      }
      const e = enrich(q);
      if (!e) {
        dropped++;
        continue;
      }
      out.push({
        chapterId: e.chapterId,
        type: e.type,
        difficulty: e.difficulty,
        marks: e.marks,
        text: e.text,
        passage: e.passage,
        options: e.options,
        qNumber: e.qNumber,
        section: e.section,
      });
    }
    paper.questions = out;
    paper.status = "ready";
    writeFileSync(filePath, JSON.stringify(paper, null, 2) + "\n");
    total += out.length;
  }
  console.log(`Enriched ${files.length} paper(s); kept ${total} question chunk(s), dropped ${dropped} garbage chunk(s).`);
  console.log("Run `npm run pyq:import` next (add -- --lenient if answers are not authored yet).");
}

main();