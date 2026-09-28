import { readFileSync, writeFileSync } from "node:fs";
import { createWorker } from "tesseract.js";
import type { Worker } from "tesseract.js";

const pdf = process.argv[2];
const outFile = process.argv[3];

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

(async () => {
  const pdfjsD = await loadPdfjs();
  const { createCanvas } = await import("@napi-rs/canvas");
  const buf = readFileSync(pdf);
  const doc = await pdfjsD.getDocument({ data: new Uint8Array(buf) }).promise;
  const worker = await getWorker();
  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const viewport = page.getViewport({ scale: 2.5 });
    const canvas = createCanvas(viewport.width, viewport.height);
    const ctx = canvas.getContext("2d") as unknown as CanvasRenderingContext2D;
    await page.render({ canvas: canvas as unknown as HTMLCanvasElement, canvasContext: ctx, viewport }).promise;
    const png = canvas.toBuffer("image/png");
    const { data } = await worker.recognize(png);
    pages.push(`=== PAGE ${i} ===\n` + data.text);
    page.cleanup();
    console.log("page", i, "OCR chars:", data.text.length);
  }
  await worker.terminate();
  writeFileSync(outFile, pages.join("\n"), "utf8");
  console.log("done", outFile);
  process.exit(0);
})().catch((e) => {
  console.error("ERR", e);
  process.exit(1);
});