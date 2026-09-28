import { getQuestions, getChapters } from "../src/lib/data";
import { subjects } from "../src/data/subjects";

const errors: string[] = [];
const warnings: string[] = [];

function error(msg: string) {
  errors.push(msg);
}

function warn(msg: string) {
  warnings.push(msg);
}

const difficulties = new Set(["easy", "medium", "hard"]);
const types = new Set([
  "mcq",
  "assertion_reason",
  "short_answer",
  "long_answer",
  "numerical",
]);

// Counts unescaped `$` delimiters (inline `$...$` or display `$$...$$`).
// An odd count means a broken LaTeX expression that would render literally.
function hasUnbalancedMath(value: string): boolean {
  const stripped = value.replace(/\\\$/g, "");
  const dollars = (stripped.match(/\$/g) ?? []).length;
  return dollars % 2 !== 0;
}

const allQuestions = getQuestions({});

const subjectIds = new Set(subjects.map((s) => s.id));

// Unique question ids across every subject
const seenIds = new Set<string>();
for (const q of allQuestions) {
  if (seenIds.has(q.id)) {
    error(`Duplicate question id "${q.id}"`);
  }
  seenIds.add(q.id);
}

for (const q of allQuestions) {
  const label = `${q.id} (${q.subjectId}/${q.chapterId})`;
  // PYQs are imported from scanned CBSE papers in bulk; answers are still
  // being authored in D:\Workspace\pyq\curated and upgraded on re-import.
  const isPendingPyq = !!q.source?.includes("Previous Year Question");

  if (!types.has(q.type)) {
    error(`[${label}] unknown type "${q.type}"`);
  }
  if (!difficulties.has(q.difficulty)) {
    error(`[${label}] unknown difficulty "${q.difficulty}"`);
  }
  if (typeof q.marks !== "number" || q.marks <= 0) {
    error(`[${label}] invalid marks ${q.marks}`);
  }
  if (!q.text || q.text.trim().length < 5) {
    error(`[${label}] missing question text`);
  }

  if (q.type === "mcq" || q.type === "assertion_reason") {
    if (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > 5) {
      error(`[${label}] expected 2-5 options, got ${q.options?.length}`);
    }
    if (!isPendingPyq && (q.correctAnswer === undefined || q.correctAnswer === "")) {
      error(`[${label}] missing correctAnswer`);
    } else if (q.correctAnswer !== undefined && q.correctAnswer !== "") {
      const idx = Number(q.correctAnswer);
      if (
        !Number.isInteger(idx) ||
        idx < 0 ||
        idx >= (q.options?.length ?? 0)
      ) {
        error(`[${label}] correctAnswer "${q.correctAnswer}" out of range`);
      }
    }
    if (!q.solution) {
      warn(`[${label}] missing solution`);
    }
  }

  if (q.type === "numerical") {
    if (!isPendingPyq && (q.correctAnswer === undefined || q.correctAnswer === "")) {
      error(`[${label}] numerical question missing correctAnswer`);
    }
    if (!q.solution) {
      warn(`[${label}] missing solution`);
    }
  }

  if (q.type === "short_answer" || q.type === "long_answer") {
    if (!isPendingPyq && !q.solution) {
      error(`[${label}] ${q.type} missing model answer in solution`);
    }
  }

  const mathFields: [string, string | undefined][] = [
    ["text", q.text],
    ["solution", q.solution],
    ...(q.options ?? []).map(
      (opt, i): [string, string] => [`options[${i}]`, opt]
    ),
  ];
  if (!isPendingPyq) {
    for (const [field, value] of mathFields) {
      if (value && hasUnbalancedMath(value)) {
        error(`[${label}] ${field} has an unbalanced '$' math delimiter`);
      }
    }
  }

  if (!subjectIds.has(q.subjectId)) {
    error(`[${label}] unknown subjectId`);
    continue;
  }
  const chapters = getChapters(q.subjectId);
  if (!chapters.some((c) => c.id === q.chapterId)) {
    error(`[${label}] chapterId not found in subject "${q.subjectId}"`);
  }
}

// Chapter-level checks (unique ids, subject match, order integrity)
for (const s of subjects) {
  const chapters = getChapters(s.id);
  const ids = new Set<string>();
  const orders = new Set<number>();
  for (const c of chapters) {
    if (ids.has(c.id)) {
      error(`[${s.id}] duplicate chapter id "${c.id}"`);
    }
    ids.add(c.id);
    if (c.subjectId !== s.id) {
      error(`[${s.id}] chapter "${c.id}" subjectId mismatch (${c.subjectId})`);
    }
    if (orders.has(c.order)) {
      warn(`[${s.id}] chapter "${c.id}" shares order value ${c.order}`);
    }
    orders.add(c.order);
  }
}

const populated = [...new Set(allQuestions.map((q) => q.subjectId))];

console.log(`Subjects with questions: ${populated.join(", ") || "(none)"}`);
console.log(`Total questions checked: ${allQuestions.length}`);

if (errors.length > 0) {
  console.error(`\n${errors.length} error(s):`);
  for (const e of errors) console.error(" - " + e);
  process.exit(1);
}

if (warnings.length > 0) {
  console.warn(`\n${warnings.length} warning(s):`);
  for (const w of warnings) console.warn(" - " + w);
}

console.log("\nValidation passed.");