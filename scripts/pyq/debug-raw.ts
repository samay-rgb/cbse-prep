import { readFileSync } from "node:fs";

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
    text += (tc.items as { str?: string }[]).map((x) => x.str ?? "").join(" ") + "\n";
  }
  console.log("=== raw (char length " + text.length + ") ===");
  console.log(text.slice(0, 2500));
  process.exit(0);
})().catch((e) => {
  console.error("ERR", e.message);
  process.exit(1);
});