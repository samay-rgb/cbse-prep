import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import * as path from "node:path";
import { CURATED_DIR } from "./paths";

// Post-bake repair for english-core drafts. Safe, deterministic pass that
// runs AFTER bake.ts and BEFORE import.ts. Fixes patterns the generic splitter
// cannot: merged writing tasks, OCR-garbled truncated cards, leaked passage
// fragments attached to a question text.
//
// Usage: npx tsx scripts/pyq/repair.ts
interface Q {
  qNumber?: string;
  chapterId: string;
  type: string;
  difficulty: string;
  marks: number;
  text: string;
  options?: string[];
  passage?: string;
}

interface Paper {
  status?: string;
  questions?: Q[];
}

function isTruncatedCard(text: string): boolean {
  const t = text.replace(/\s+/g, " ").trim();
  // Bare "(vi) Whose ?" or "(i) What inference can you" -> head/尾 lost to OCR.
  if (/^\(?[ivxlcIVXLC]{1,4}\)?\.?\s+(\w+ ){0,4}\??$/.test(t)) return true;
  // Orphaned option tail, e.g. "(c) family support (d) stress".
  if (/^\([a-dA-D]\)\s+\S/.test(t)) return true;
  if (/\bwhose\s*\?\s*$/i.test(t)) return true;
  if (/\(\s*\?\)\s*$/.test(t)) return true;
  if (/(^|\s)\?\s+\(/i.test(t)) return true;
  return false;
}

function splitWritingTasks(text: string): string[] {
  // A fused writing card contains several "Attempt any one of the two" tasks.
  const parts = text
    .split(/^(?=\s*Attempt any one of the two[,:]?)/gim)
    .map((s) => s.trim())
    .filter((s) => s.length);
  return parts.length >= 2 ? parts : [];
}

// Reading comprehension runs numbered with arabic digits "(1)… (9)" (the 2022
// series formatted these like MCQs). Split "1x8=8 (1) … (8) …" into separate
// questions only when at least three sequential markers exist, preserving each
// sub-question's trailing marks like " ? 1".
const ARABIC_MARKER = /\((\d{1,2})\)\s+[^()]+?(?=\(\d{1,2}\)\s|$)/g;

function splitArabicRun(text: string): string[] | null {
  const matches = Array.from(text.matchAll(ARABIC_MARKER));
  if (matches.length < 3) return null;
  const nums = matches.map((m) => Number(m[1]));
  for (let i = 1; i < nums.length; i++) {
    if (nums[i] !== nums[i - 1] + 1) return null;
  }
  if (nums[0] !== 1) return null;
  return matches.map((m) => m[0].trim());
}

function repair(q: Q): Q[] {
  const out: Q[] = [];
  let text = q.text.replace(/\s+/g, " ").trim();

  // Leaked "(b) ned at Grand Central. One night last summer..." passage
  // fragment glued onto an otherwise-fine extract question.
  text = text.replace(/\s*\(([a-dA-D])\)\s+[a-z][a-z ]{20,}/, " ").replace(/\s{2,}/g, " ");

  if (!text || text.length < 8) return [];

  // Option-leak: "(A) . (B) people of Champaran." pasted into question text
  // but not captured as options -> treat as its own options.
  const optLines = (text.match(/\(([A-D])\)\.?\s+([^()]{2,}?)(?=\s*\(([A-D])\)|\s*$)/g) ?? []).map(
    (s) => s.replace(/^\(([A-D])\)\.?\s+/, "").trim()
  );
  const head = text.replace(/\s*\(([A-D])\)\.?\s+[^()]{2,}(?=\s*\(([A-D])\)|\s*$)/g, " ").trim();
  if (optLines.length >= 2 && head.length >= 8) {
    text = head;
    if (!q.options || q.options.length < 2) {
      (q as Q).options = optLines;
    }
  }

  if (isTruncatedCard(text)) return [];

  const tasks = splitWritingTasks(text);
  if (tasks.length) {
    for (const t of tasks) {
      const marks = (/in\s+(?:120|about)\s*[\w\s]+?\s(\d+)\s*$/i.exec(t) ?? /^Attempt any one of the two[,:]?\s*(?:in\s+)?[\w\s]*?\s(\d+)\s*$/i.exec(t))?.[1];
      out.push({
        ...q,
        qNumber: undefined,
        marks: marks ? Number(marks) : q.marks,
        text: t,
      });
    }
    return out.filter((x) => x.text.length >= 8);
  }

  // Reading-comprehension "(1)…(8)" runs: keep the passage on each spill.
  const arabic = splitArabicRun(text);
  if (arabic) {
    for (const t of arabic) {
      const m = /(\d{1,2})\s*$/.exec(t);
      const marks = m && Number(m[1]) >= 1 && Number(m[1]) <= 8 ? Number(m[1]) : q.marks;
      const cleanText = t.replace(/\s*\d{1,2}\s*$/, "").trim();
      out.push({ ...q, qNumber: undefined, marks, text: cleanText, options: undefined });
    }
    return out.filter((x) => x.text.length >= 8);
  }

  out.push({ ...q, text });
  return out;
}

function main() {
  const files = readdirSync(CURATED_DIR)
    .filter((f) => f.endsWith(".json") && f.startsWith("english-"))
    .sort();
  let totalBefore = 0;
  let totalAfter = 0;
  let dropped = 0;
  let split = 0;
  let skippedDraft = 0;

  for (const f of files) {
    const filePath = path.join(CURATED_DIR, f);
    const paper = JSON.parse(readFileSync(filePath, "utf8")) as Paper;
    if (!Array.isArray(paper.questions)) continue;
    if (paper.status !== "ready") {
      // Draft files are raw chunk-level text; repair only runs post-bake.
      skippedDraft++;
      continue;
    }
    const fixed: Q[] = [];
    let changed = false;
    for (const q of paper.questions) {
      const before = JSON.stringify(q);
      const repaired = repair(q);
      if (repaired.length !== 1 || JSON.stringify(repaired[0]) !== before) changed = true;
      if (repaired.length === 0) dropped++;
      if (repaired.length > 1) split++;
      fixed.push(...repaired);
    }
    if (changed) {
      paper.questions = fixed;
      writeFileSync(filePath, JSON.stringify(paper, null, 2) + "\n");
    }
    totalBefore += paper.questions.length;
    totalAfter += fixed.length;
    if (changed) console.log(`repaired ${f}: ${paper.questions.length} -> ${fixed.length}`);
  }
  console.log(`\nTotal: ${totalBefore} -> ${totalAfter} (dropped ${dropped}, split ${split}, skipped ${skippedDraft} drafts).`);
}

main();