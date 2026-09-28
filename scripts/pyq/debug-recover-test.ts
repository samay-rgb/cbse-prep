import { readFileSync } from "node:fs";
import { splitPaperText } from "../../scripts/pyq/split";

(async () => {
  const pdfjsD = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjsD.GlobalWorkerOptions.workerSrc =
    "file:///" + require.resolve("pdfjs-dist/legacy/build/pdf.worker.min.mjs").replace(/\\/g, "/");

  const pdf = "D:/Workspace/pyq/extracted/english-core/2024-ENGLISH_CORE/ENGLISH_CORE/1_1_1_English Core.pdf";
  const buf = readFileSync(pdf);
  const task = pdfjsD.getDocument({ data: new Uint8Array(buf) });
  const doc = await task.promise;
  let text = "";
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const tc = await page.getTextContent();
    for (const item of tc.items as { str?: string; hasEOL?: boolean }[]) {
      text += (item.str ?? "");
      if (item.hasEOL) text += "\n";
    }
  }
  console.log("char length:", text.length);
  console.log("=== preview ===");
  console.log(text.slice(0, 1400));
  const qs = splitPaperText(text);
  const mcq = qs.filter((q) => q.options && q.options.length >= 2);
  console.log("\ntotal split:", qs.length, " with options:", mcq.length);
  for (const q of mcq.slice(0, 4)) {
    console.log("---");
    console.log("Q:", (q.text ?? "").replace(/\s+/g, " ").slice(0, 90));
    console.log("OPTS:", JSON.stringify(q.options));
  }
  process.exit(0);
})().catch((e) => {
  console.error("ERR", e.message);
  process.exit(1);
});