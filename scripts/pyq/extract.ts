import { readdirSync, writeFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import * as path from "node:path";
import AdmZip from "adm-zip";
import { createWorker } from "tesseract.js";
import type { Worker } from "tesseract.js";
import type { QuestionType } from "../../src/lib/types";
import type { CuratedPaper } from "./types";
import { RAW_DIR, EXTRACT_DIR, CURATED_DIR } from "./paths";

function argValue(name: string, fallback?: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  if (i === -1) return fallback;
  return process.argv[i + 1] ?? fallback;
}

function hasFlag(name: string): boolean {
  return process.argv.includes(`--${name}`);
}

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

interface QuestionChunk {
  qNumber?: string;
  section?: string;
  marks: number;
  text: string;
  options: string[];
  typeHint: QuestionType;
}

function guessType(chunk: QuestionChunk): QuestionType {
  if (chunk.options.length >= 2) return "mcq";
  if (/assertion\s*\(?\s*a\s*\)?\b/i.test(chunk.text) && /reason\s*\(?\s*r\s*\)?\b/i.test(chunk.text)) {
    return "assertion_reason";
  }
  if (chunk.marks >= 4) return "long_answer";
  return "short_answer";
}

function splitQuestions(raw: string): QuestionChunk[] {
  const lines = raw
    .replace(/\r/g, "")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const chunks: QuestionChunk[] = [];
  let current: QuestionChunk | null = null;
  let section = "";
  const marksRe = /(?:\((\d{1,2})\s*marks?\)|\[(\d{1,2})\s*[mM]\])/i;
  const questionStart = /^(?:q\s*\d+|question\s+\d+|\d{1,2}\s*[.)]|case\s*stud\s*y\s*\d*)/i;

  const push = () => {
    if (current && current.text.trim().length > 0) {
      const marksMatch = marksRe.exec(current.text);
      current.marks = marksMatch ? Number(marksMatch[1] ?? marksMatch[2]) : 0;
      current.options = [...current.text.matchAll(/\(([A-E])\)\s*([^\n]+)/g)].map((m) => m[0]);
      if (current.options.length) {
        current.text = current.text.replace(/\(([A-E])\)\s*/g, "($1) ").trim();
      }
      current.typeHint = guessType(current);
      chunks.push(current);
    }
    current = null;
  };

  for (const line of lines) {
    if (/^section\s+[a-e]/i.test(line) || /^part\s+[a-c]/i.test(line)) {
      section = line;
      continue;
    }
    if (questionStart.test(line)) {
      push();
      const m = /^(q\s*\d+|question\s+\d+|\d{1,2})\s*[.:)u]?/i.exec(line);
      current = {
        qNumber: m ? m[1] : undefined,
        section: section || undefined,
        marks: 0,
        text: line.replace(/^(q\s*\d+|question\s+\d+|\d{1,2})\s*[.):u]?\s*/i, ""),
        options: [],
        typeHint: "short_answer",
      };
      continue;
    }
    if (current) current.text += "\n" + line;
    else if (line.length > 12) {
      current = { section: section || undefined, marks: 0, text: line, options: [], typeHint: "short_answer" };
    }
  }
  push();

  return chunks;
}

interface PdfJob {
  pdfPath: string;
  subjectId: string;
  year: number;
  set?: string;
  exam: string;
  key: string;
}

function sanitize(name: string): string {
  return name.replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "");
}

// Variants that are not the standard English medium paper.
const NON_ENGLISH = /(punjabi|urdu|bengali|gujarati|kannada|malayalam|marathi|odia|assamese|telugu|tamil|sanskrit|arabic|persian|blind|visually|impaired|applied|regular|\bvi\b)/i;

function isSetOneName(fileName: string): boolean {
  const base = path
    .basename(fileName, path.extname(fileName))
    .replace(/\s*\(.*\)\s*/g, "")
    .trim();
  return /(?:^|[_-])(\d)$/.test(base);
}

function planZips(): string[] {
  const zips = walk(RAW_DIR).filter((p) => p.toLowerCase().endsWith(".zip"));
  const only = argValue("subjects");
  if (!only) return zips;
  const wanted = new Set(only.split(",").map((s) => s.trim().toLowerCase()));
  return zips.filter((p) => {
    const rel = path.relative(RAW_DIR, p);
    return wanted.has(rel.split(path.sep)[0].toLowerCase());
  });
}

function planJobs(): { jobs: PdfJob[]; skipped: number } {
  const jobs: PdfJob[] = [];
  let skipped = 0;
  for (const zipPath of planZips()) {
    const rel = path.relative(RAW_DIR, zipPath);
    const [subjectId] = rel.split(path.sep);
    const zipBase = path.basename(zipPath, ".zip");
    const dir = path.join(EXTRACT_DIR, subjectId, zipBase);
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
      new AdmZip(zipPath).extractAllTo(dir, true);
      console.log(`unzipped ${zipPath}\n  -> ${dir}`);
    }
    const year = Number(/\b(20\d{2})\b/.exec(rel)?.[1] ?? 0);
    const exam = rel;
    const files = walk(dir).filter((f) => /\.(pdf|txt)$/i.test(f));
    if (!files.length) continue;

    let chosen = files;
    if (!hasFlag("--all")) {
      const english = files.filter((f) => !NON_ENGLISH.test(path.basename(f)));
      if (english.length) chosen = english;
    }
    const loose = [...chosen];
    if (!hasFlag("--all")) {
      const set1 = chosen.filter((f) => isSetOneName(f));
      if (set1.length) chosen = set1;
      skipped += loose.length - chosen.length;
    }

    const codeMatch = /(?:^|[/_-])(\d{1,3}[.]\d[.]\d)(?:[/_-]|$)/.exec(zipPath.replace(/\\/g, "/"));
    const set = codeMatch ? codeMatch[1] : undefined;
    for (const p of chosen) {
      jobs.push({
        pdfPath: p,
        subjectId,
        year,
        set: set || undefined,
        exam,
        key: `${subjectId}-${zipBase}-${sanitize(path.basename(p, path.extname(p)))}`,
      });
    }
  }
  return { jobs, skipped };
}

// --- Extraction: pdfjs for text layer + OCR fallback for scanned papers ------

let pdfjs: typeof import("pdfjs-dist/legacy/build/pdf.mjs") | null = null;
async function loadPdfjs() {
  if (!pdfjs) {
    pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    const { ImageData } = await import("@napi-rs/canvas");
    (globalThis as Record<string, unknown>).ImageData = ImageData;
    pdfjs.GlobalWorkerOptions.workerSrc =
      "file:///" + require.resolve("pdfjs-dist/legacy/build/pdf.worker.min.mjs").replace(/\\/g, "/");
  }
  return pdfjs;
}

let workerPromise: Promise<Worker> | null = null;
function getWorker(): Promise<Worker> {
  if (!workerPromise) workerPromise = createWorker("eng");
  return workerPromise;
}

interface RenderHandle {
  pdfjsDist: typeof import("pdfjs-dist/legacy/build/pdf.mjs");
  createCanvas: typeof import("@napi-rs/canvas")["createCanvas"];
}

async function loadRender(): Promise<RenderHandle> {
  const pdfjsDist = await loadPdfjs();
  const { createCanvas } = await import("@napi-rs/canvas");
  return { pdfjsDist, createCanvas };
}

function makeCanvasFactory(createCanvas: RenderHandle["createCanvas"]) {
  return {
    create(width: number, height: number) {
      const canvas = createCanvas(width, height);
      return { canvas, context: canvas.getContext("2d") };
    },
    reset(c: { canvas: { width: number; height: number } }, width: number, height: number) {
      c.canvas.width = width;
      c.canvas.height = height;
    },
    destroy() {},
  };
}

async function extractTextFrom(job: PdfJob): Promise<{ text: string; viaOcr: boolean }> {
  if (/\.txt$/i.test(job.pdfPath)) return { text: readFileSync(job.pdfPath, "utf8"), viaOcr: false };

  const { pdfjsDist, createCanvas } = await loadRender();
  const buffer = readFileSync(job.pdfPath);
  const loadingTask = pdfjsDist.getDocument({
    data: new Uint8Array(buffer),
    // @ts-expect-error pdfjs-dist types name this CanvasFactory; runtime key is lowercased at the worker boundary
    canvasFactory: makeCanvasFactory(createCanvas),
  });
  const doc = await loadingTask.promise;

  try {
    // 1) Try the text layer first. Preserve line breaks (hasEOL) so option
    // runs and question starts stay on their own lines for the splitter.
    let text = "";
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const tc = await page.getTextContent();
      for (const item of tc.items as { str?: string; hasEOL?: boolean }[]) {
        text += item.str ?? "";
        if (item.hasEOL) text += "\n";
      }
    }
    if (text.trim().length >= 60) return { text, viaOcr: false };

    // 2) Scanned: render each page and OCR it.
    const canvasFactory = makeCanvasFactory(createCanvas);
    const worker = await getWorker();
    const pages: string[] = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const viewport = page.getViewport({ scale: 2.5 });
      const { canvas, context } = canvasFactory.create(viewport.width, viewport.height);
      await page.render({
        canvas: canvas as unknown as HTMLCanvasElement,
        canvasContext: context as unknown as CanvasRenderingContext2D,
        viewport,
      }).promise;
      const png = canvas.toBuffer("image/png");
      const { data } = await worker.recognize(png);
      pages.push(data.text);
      // free page resources
      page.cleanup();
    }
    const ocrText = pages.join("\n");
    if (ocrText.trim().length < 60) {
      throw new Error(`paper produced no usable text even via OCR (is it a valid PDF?)`);
    }
    return { text: ocrText, viaOcr: true };
  } finally {
    await loadingTask.destroy();
  }
}

async function main() {
  const force = hasFlag("--force");
  mkdirSync(CURATED_DIR, { recursive: true });
  if (!existsSync(RAW_DIR)) {
    console.warn(`No papers found in ${RAW_DIR}. Run \`npm run pyq:download\` first, then rerun this.`);
    process.exit(0);
  }
  const { jobs, skipped } = planJobs();
  if (!jobs.length) {
    console.warn(`No papers found in ${RAW_DIR}. Run \`npm run pyq:download\` first, then rerun this.`);
    process.exit(0);
  }
  if (skipped) console.warn(`filtered out ${skipped} non-English / non-Set-1 variant(s) (use --all to keep them)`);

  let written = 0;
  let skippedExisting = 0;
  let failed = 0;
  try {
    for (const job of jobs) {
      const outPath = path.join(CURATED_DIR, `${job.key}.json`);
      if (existsSync(outPath) && !force) {
        console.warn(`skip (already curated): ${outPath}`);
        skippedExisting++;
        continue;
      }

      try {
        const { text, viaOcr } = await extractTextFrom(job);
        const paper: CuratedPaper = {
          subjectId: job.subjectId,
          source: {
            exam: job.exam,
            year: job.year,
            set: job.set,
            fileName: path.basename(job.pdfPath),
          },
          status: "draft",
          questions: [],
        };
        const chunks = splitQuestions(text);
        for (const c of chunks) {
          paper.questions.push({
            chapterId: "",
            type: c.typeHint,
            difficulty: "medium",
            marks: c.marks,
            text: c.text,
            options: c.options.length ? c.options : undefined,
            qNumber: c.qNumber,
            section: c.section,
          });
        }
        writeFileSync(outPath, JSON.stringify(paper, null, 2) + "\n");
        console.log(
          `wrote ${outPath} (${paper.questions.length} question chunk(s), ${text.length} chars${viaOcr ? ", OCR" : ""})`
        );
        written++;
      } catch (err) {
        console.error(`failed ${job.pdfPath}: ${(err as Error).message}`);
        failed++;
      }
    }
  } finally {
    if (workerPromise) {
      const w = await workerPromise;
      await w.terminate();
      workerPromise = null;
    }
  }
  console.log(`\nExtract done. ${written} draft(s) written, ${skippedExisting} skipped (already curated), ${failed} failed.`);
  console.log(`Curate the drafts in ${CURATED_DIR} (set status to "ready"), then run npm run pyq:import.`);
}

main().catch((err) => {
  console.error("Extract failed:", err.message ?? err);
  process.exit(1);
});