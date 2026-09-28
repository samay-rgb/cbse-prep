import { createWriteStream } from "node:fs";
import { mkdirSync, statSync } from "node:fs";
import * as path from "node:path";
import { pipeline } from "node:stream/promises";
import { Readable } from "node:stream";
import { getSubjects } from "../../src/lib/data";
import { RAW_DIR } from "./paths";

const PAGE_URL = "https://www.cbse.gov.in/cbsenew/question-paper.html";
const BASE_URL = "https://www.cbse.gov.in/cbsenew/";

interface PaperLink {
  href: string;
  pageName: string;
  subjectId: string;
}

function argValue(name: string, fallback?: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  if (i === -1) return fallback;
  return process.argv[i + 1] ?? fallback;
}

function hasFlag(name: string): boolean {
  return process.argv.includes(`--${name}`);
}

function decode(text: string): string {
  return text
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function fold(name: string): string {
  return name.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

const NAME_ALIASES: Record<string, string> = {
  POLTICALSCIENCE: "POLITICALSCIENCE",
};

function getSubjectPageMap(): Map<string, string> {
  const map = new Map<string, string>();
  for (const s of getSubjects()) {
    const key = fold(s.name);
    map.set(key, s.id);
    if (NAME_ALIASES[key]) map.set(NAME_ALIASES[key], s.id);
  }
  return map;
}

function normalizeToId(pageName: string, subjectByFold: Map<string, string>): string | null {
  const key = fold(pageName);
  const aliased = NAME_ALIASES[key] ?? key;
  return subjectByFold.get(aliased) ?? null;
}

function parsePaperRows(html: string, subjectByFold: Map<string, string>): PaperLink[] {
  const rows: PaperLink[] = [];
  const rowRe = /<tr[^>]*>([\s\S]*?)<\/tr>/g;
  let m: RegExpExecArray | null;
  while ((m = rowRe.exec(html))) {
    const row = m[1];
    const hrefMatch = /href="([^"]*question-paper\/[^"]+)"/.exec(row);
    if (!hrefMatch) continue;
    const href = hrefMatch[1];
    if (!href.endsWith(".zip")) continue;
    const cells = [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)];
    const pageName = cells.length > 0 ? decode(cells[0][1]) : "";
    if (!pageName) continue;
    const subjectId = normalizeToId(pageName, subjectByFold);
    if (!subjectId) continue;
    rows.push({ href, pageName, subjectId });
  }
  return rows;
}

function uniqueHref(rows: PaperLink[]): PaperLink[] {
  const seen = new Set<string>();
  const out: PaperLink[] = [];
  for (const r of rows) {
    if (seen.has(r.href)) continue;
    seen.add(r.href);
    out.push(r);
  }
  return out;
}

async function downloadPdf(url: string, dest: string): Promise<void> {
  const res = await fetch(url, { redirect: "follow" });
  if (!res.ok || !res.body) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  await pipeline(Readable.fromWeb(res.body as never), createWriteStream(dest));
}

async function main() {
  const subjectIds = (argValue("subjects") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const filter = argValue("filter") ?? "";
  const targetClass = (argValue("class") ?? "XII").toUpperCase();
  const force = hasFlag("force");

  const subjects = getSubjects().filter(
    (s) => subjectIds.length ? subjectIds.includes(s.id) : s.questionCount > 0
  );
  const subjectByFold = getSubjectPageMap();

  console.log(`Fetching ${PAGE_URL} ...`);
  const res = await fetch(PAGE_URL, { redirect: "follow" });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  const html = await res.text();

  let links = parsePaperRows(html, subjectByFold).filter((l) => {
    const segments = l.href.split("/");
    const hrefClass = segments[2]?.toUpperCase() ?? "";
    const isTargetSubject = subjects.some((s) => s.id === l.subjectId);
    return isTargetSubject && hrefClass === targetClass;
  });
  if (filter) {
    const re = new RegExp(filter, "i");
    links = links.filter((l) => re.test(l.href));
  }
  links = uniqueHref(links);

  console.log(`Found ${links.length} paper(s) to download:\n`);
  for (const l of links) console.log(`  - [${l.subjectId}] ${l.pageName} -> ${l.href}`);

  let count = 0;
  for (const l of links) {
    const seg = l.href.split("/");
    const exam = seg[1] ?? "unknown";
    const year = Number(/\b(20\d{2})\b/.exec(exam)?.[1] ?? 0);
    const sub = year ? String(year) : "unknown";
    const dir = path.join(RAW_DIR, l.subjectId, sub);
    mkdirSync(dir, { recursive: true });
    const dest = path.join(dir, `${exam}-${path.basename(l.href)}`);
    if (!force && statSyncSafe(dest)) {
      console.log(`skip (exists): ${dest}`);
      continue;
    }
    const url = l.href.startsWith("http") ? l.href : BASE_URL + l.href;
    console.log(`downloading ${url} ...`);
    await downloadPdf(url, dest);
    count++;
  }
  console.log(`\nDone. Downloaded ${count} file(s) into ${RAW_DIR}.`);

  if (linkIdsMissing(subjectIds, links).length) {
    console.warn(
      `No papers found on the CBSE page for: ${linkIdsMissing(subjectIds, links).join(", ")}. ` +
        `The page may name the subject differently (e.g. "APPLIED MATHS") or the year/filter may not exist.`
    );
  }
}

function statSyncSafe(p: string): boolean {
  try {
    return statSync(p).isFile();
  } catch {
    return false;
  }
}

function linkIdsMissing(subjectIds: string[], links: PaperLink[]): string[] {
  if (!subjectIds.length) return [];
  const found = new Set(links.map((l) => l.subjectId));
  return subjectIds.filter((id) => !found.has(id));
}

main().catch((err) => {
  console.error("Download failed:", err.message ?? err);
  process.exit(1);
});