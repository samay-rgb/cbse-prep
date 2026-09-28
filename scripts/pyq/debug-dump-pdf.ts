import { readFileSync, writeFileSync } from "node:fs";

(async () => {
  const pdfjsD = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjsD.GlobalWorkerOptions.workerSrc =
    "file:///" + require.resolve("pdfjs-dist/legacy/build/pdf.worker.min.mjs").replace(/\\/g, "/");

  const pdf =
    process.argv[2] ??
    "D:/Workspace/pyq/extracted/english-core/2024-ENGLISH_CORE/ENGLISH_CORE/1_1_1_English Core.pdf";
  const outFile = process.argv[3] ?? "C:/Users/rahul/AppData/Local/Temp/opencode/pdf-raw.txt";
  const buf = readFileSync(pdf);
  const doc = await pdfjsD.getDocument({ data: new Uint8Array(buf) }).promise;
  let text = "";
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const tc = await page.getTextContent();
    text += `=== PAGE ${i} ===\n`;
    for (const item of tc.items as { str?: string; hasEOL?: boolean }[]) {
      text += (item.str ?? "");
      if (item.hasEOL) text += "\n";
    }
  }
  writeFileSync(outFile, text, "utf8");
  console.log("wrote", text.length, "chars");
  process.exit(0);
})().catch((e) => {
  console.error("ERR", e.message);
  process.exit(1);
});