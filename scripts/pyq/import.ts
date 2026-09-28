import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import * as path from "node:path";
import { getChapters, getSubjects, getQuestions } from "../../src/lib/data";
import type { Difficulty, Question, QuestionType } from "../../src/lib/types";
import type { CuratedPaper } from "./types";
import { CURATED_DIR } from "./paths";

const DATA_DIR = path.join(process.cwd(), "src", "data");

const VALID_TYPES = new Set<QuestionType>([
  "mcq",
  "assertion_reason",
  "short_answer",
  "long_answer",
  "numerical",
]);
const VALID_DIFFICULTIES = new Set<Difficulty>(["easy", "medium", "hard"]);

const errors: string[] = [];
const lenient = process.argv.includes("--lenient");

function subjectFor(id: string) {
  return getSubjects().find((s) => s.id === id);
}

function validatePaper(paper: CuratedPaper): number[] {
  const subject = subjectFor(paper.subjectId);
  if (!subject) {
    errors.push(`${paper.subjectId}: unknown subjectId`);
    return paper.questions.map((_, i) => i);
  }
  const chapters = getChapters(paper.subjectId);
  const bad: number[] = [];
  (paper.questions ?? []).forEach((q, i) => {
    const label = `${paper.subjectId} #${i + 1}${q.qNumber ? ` (${q.qNumber})` : ""}`;
    let invalid = false;
    if (!chapters.some((c) => c.id === q.chapterId)) {
      errors.push(`${label}: chapterId "${q.chapterId}" not found in ${paper.subjectId}`);
      invalid = true;
    }
    if (!VALID_TYPES.has(q.type)) {
      errors.push(`${label}: invalid type "${q.type}"`);
      invalid = true;
    }
    if (!VALID_DIFFICULTIES.has(q.difficulty)) {
      errors.push(`${label}: invalid difficulty "${q.difficulty}"`);
      invalid = true;
    }
    if (typeof q.marks !== "number" || q.marks <= 0) {
      errors.push(`${label}: invalid marks`);
      invalid = true;
    }
    if (!q.text || q.text.trim().length < 5) {
      errors.push(`${label}: missing question text`);
      invalid = true;
    }
    if (q.type === "mcq" || q.type === "assertion_reason") {
      if (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > 5) {
        errors.push(`${label}: expected 2-5 options, got ${q.options?.length}`);
        invalid = true;
      }
      if (!lenient && (q.correctAnswer === undefined || q.correctAnswer === "")) {
        errors.push(`${label}: missing correctAnswer`);
        invalid = true;
      } else if (q.correctAnswer !== undefined && q.correctAnswer !== "") {
        const idx = Number(q.correctAnswer);
        if (!Number.isInteger(idx) || idx < 0 || idx >= (q.options?.length ?? 0)) {
          errors.push(`${label}: correctAnswer "${q.correctAnswer}" out of range`);
          invalid = true;
        }
      }
    }
    if (!lenient && q.type === "numerical" && (q.correctAnswer === undefined || q.correctAnswer === "")) {
      errors.push(`${label}: numerical question missing correctAnswer`);
      invalid = true;
    }
    if (
      !lenient &&
      (q.type === "short_answer" || q.type === "long_answer" || q.type === "numerical") &&
      !q.solution
    ) {
      errors.push(`${label}: ${q.type} missing model answer in solution`);
      invalid = true;
    }
    if (invalid) bad.push(i);
  });
  return bad;
}

function camelCase(subjectId: string): string {
  return subjectId
    .split("-")
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join("");
}

function paperSource(paper: CuratedPaper): string {
  const subject = subjectFor(paper.subjectId)!;
  const kind = /compartment/i.test(paper.source.exam) ? " Compartment" : "";
  const year = paper.source.year || "";
  return `CBSE Class 12 ${subject.name}${kind} Previous Year Question${year ? ` (${year})` : ""}`;
}

function toLiteral(value: unknown): string {
  return JSON.stringify(value);
}

function questionBlock(q: Question): string {
  const lines: string[] = [];
  lines.push(`    id: ${toLiteral(q.id)},`);
  lines.push(`    chapterId: ${toLiteral(q.chapterId)},`);
  lines.push(`    subjectId: ${toLiteral(q.subjectId)},`);
  lines.push(`    type: ${toLiteral(q.type)},`);
  lines.push(`    difficulty: ${toLiteral(q.difficulty)},`);
  lines.push(`    text: ${toLiteral(q.text)},`);
  if (q.passage) lines.push(`    passage: ${toLiteral(q.passage)},`);
  if (q.options) lines.push(`    options: [${q.options.map(toLiteral).join(", ")}],`);
  if (q.correctAnswer !== undefined) lines.push(`    correctAnswer: ${toLiteral(q.correctAnswer)},`);
  if (q.solution) lines.push(`    solution: ${toLiteral(q.solution)},`);
  lines.push(`    marks: ${q.marks},`);
  if (q.source) lines.push(`    source: ${toLiteral(q.source)},`);
  return `  {\n${lines.join("\n")}\n  },`;
}

function normalizeText(s: string): string {
  return s.replace(/\s+/g, " ").trim().toLowerCase();
}

async function main() {
  mkdirSync(CURATED_DIR, { recursive: true });
  const files = readdirSync(CURATED_DIR)
    .filter((f) => f.endsWith(".json"))
    .sort();
  if (!files.length) {
    console.warn(`No curated files in ${CURATED_DIR}. Run npm run pyq:extract first.`);
    process.exit(0);
  }

  const papers: CuratedPaper[] = [];
  for (const f of files) {
    const paper = JSON.parse(readFileSync(path.join(CURATED_DIR, f), "utf8")) as CuratedPaper;
    if (paper.status === "ready") papers.push(paper);
  }
  let dropped = 0;
  for (let i = papers.length - 1; i >= 0; i--) {
    const bad = validatePaper(papers[i]);
    if (bad.length) {
      if (!lenient) {
        continue; // full error report below
      }
      const paper = papers[i];
      const keep = paper.questions.filter((_, j) => !bad.includes(j));
      dropped += paper.questions.length - keep.length;
      if (keep.length) {
        paper.questions = keep;
      } else {
        papers.splice(i, 1);
      }
    }
  }

  if (errors.length && !lenient) {
    console.error(`\n${errors.length} error(s):`);
    for (const e of errors) console.error(" - " + e);
    process.exit(1);
  }
  if (dropped) {
    console.warn(`\n--lenient: dropped ${dropped} invalid question(s); importing the rest.`);
    console.warn("Run `npm run pyq:extract` on the affected source papers to recover missing options.");
  }

  const existingIds = new Set(getQuestions({}).map((q) => q.id));
  const bySubject = new Map<string, CuratedPaper[]>();
  for (const p of papers) {
    const list = bySubject.get(p.subjectId) ?? [];
    list.push(p);
    bySubject.set(p.subjectId, list);
  }

  let total = 0;
  let duplicated = 0;
  const exports: string[] = [];
  const registryImports: string[] = [];
  const registryEntries: string[] = [];

  for (const [subjectId, subjectPapers] of [...bySubject.entries()].sort()) {
    subjectPapers.sort((a, b) => a.source.year - b.source.year);
    const moduleName = `pyq${camelCase(subjectId)}Questions`;
    const questions: Question[] = [];
    const seenTexts = new Set<string>();
    const usedPrefix = `q-pyq-${subjectId}-`;
    let seq = 0;
    for (const existing of existingIds) {
      if (existing.startsWith(usedPrefix)) seq = Math.max(seq, Number(existing.slice(usedPrefix.length)) || 0);
    }
    seq += 1;
    for (const srcPaper of subjectPapers) {
      for (const paperQuestion of srcPaper.questions) {
        const key = normalizeText(paperQuestion.text);
        if (seenTexts.has(key)) {
          duplicated++;
          continue;
        }
        seenTexts.add(key);
        const id = `${usedPrefix}${String(seq).padStart(3, "0")}`;
        seq++;
        const q: Question = {
          id,
          chapterId: paperQuestion.chapterId,
          subjectId,
          type: paperQuestion.type,
          difficulty: paperQuestion.difficulty,
          text: paperQuestion.text,
          passage: paperQuestion.passage,
          options: paperQuestion.options,
          correctAnswer: paperQuestion.correctAnswer,
          solution: paperQuestion.solution,
          marks: paperQuestion.marks,
          source: paperSource(srcPaper),
        };
        questions.push(q);
        total++;
      }
    }
    if (!questions.length) continue;
    const modulePath = path.join(DATA_DIR, `pyq-${subjectId}-questions.ts`);
    writeFileSync(
      modulePath,
      `import type { Question } from "@/lib/types";\n\n` +
        `export const ${moduleName}: Question[] = [\n` +
        questions.map(questionBlock).join("\n") +
        `\n];\n`
    );
    exports.push(moduleName);
    registryImports.push(
      `import { ${moduleName} } from "./pyq-${subjectId}-questions";`
    );
    registryEntries.push(`  ${JSON.stringify(subjectId)}: ${moduleName},`);
    console.log(`wrote ${modulePath} (${questions.length} questions)`);
  }

  const registryPath = path.join(DATA_DIR, "pyq-questions.ts");
  mkdirSync(DATA_DIR, { recursive: true });
  let registryContent: string;
  if (exports.length) {
    registryContent =
      `import type { Question } from "@/lib/types";\n` +
      registryImports.join("\n") +
      `\n\n` +
      `export const pyqQuestionsBySubject: Record<string, Question[]> = {\n` +
      registryEntries.join("\n") +
      `\n};\n`;
  } else {
    registryContent =
      `import type { Question } from "@/lib/types";\n\n` +
      `export const pyqQuestionsBySubject: Record<string, Question[]> = {};\n`;
  }
  writeFileSync(registryPath, registryContent);

  console.log(
    `\nImported ${total} PYQ question(s) from ${papers.length} paper(s); ${duplicated} duplicate(s) skipped.`
  );
  console.log(`Registry: ${registryPath}`);
  if (lenient) {
    console.warn(
      "Lenient mode: answers were not checked. Curate correctAnswer/solution in the drafts and re-run pyq:import to upgrade."
    );
  }
  console.log("Run `npm run validate:data`, `npm run lint`, `npm run build`, then `npm run seed:db`.");
}

main().catch((err) => {
  console.error("Import failed:", err.stack ?? err.message);
  process.exit(1);
});