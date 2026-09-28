import type { QuestionType } from "../../src/lib/types";

// Splits the (OCR'd) raw text of a CBSE paper into *individual questions*.
// The previous splitter produced section-level chunks (a whole reading
// passage, or an "Answer any five of six" bundle, or the paper's cover page)
// which render as garbage question cards. This one:
//   - drops the cover page / instructions / NOTE / general-instructions front
//     matter (everything before the first passage or section header),
//   - strips OCR page-runners ("1/6/1 3 P.T.O.", ".1/6/1 6", "[OE 0]") and
//     note lines,
//   - captures the shared passage/extract so each comprehension sub-question
//     can carry it via the `passage` field,
//   - turns every (i)/(ii)/(iii)… sub-question into its own question,
//   - keeps "Attempt any one (A) or (B)" writing tasks as one card,
//   - infers per-question marks from trailing " 2" / "(1)" on any line, or
//     from "5x2=10"-style group headers,
//   - extracts (A)-(D) / (a)-(d) option lists into `options`.
//
// It is deliberately conservative: anything we can't cleanly classify is
// dropped rather than imported as a nonsense single-question card.

export interface SplitQuestion {
  qNumber?: string;
  marks: number;
  type: QuestionType;
  text: string;
  passage?: string;
  options?: string[];
}

const absurd = (s: string) => s.replace(/\ufeff/g, "").trim();

// ---- OCR noise / front matter ---------------------------------------------

function isRunnerLine(line: string): boolean {
  const t = line.trim();
  if (!t) return true;
  if (/^p\.?\s*t\.?\s*o\.?$/i.test(t)) return true;
  if (/^\.?\d{1,3}[./-]\d{1,3}[./-]\d{1,3}(?:\s+\d{1,3})?(?:\s+p\.?\s*t\.?\s*o\.?)?$/i.test(t))
    return true;
  if (/^\d{1,3}[./-]\d{1,3}[./-]\d{1,3}\s+\d{1,3}\s*\[\s*P\.?\s*T\.?\s*O\.?/i.test(t))
    return true;
  // OCR noise often prefixes the runner ("<1/5/1 8", "J1/5/1 3").
  if (/^<?[^0-9]?\d{1,3}[./-]\d{1,3}[./-]\d{1,3}\s+\d{1,3}\s*(?:\[\s*P\.?\s*T\.?\s*O\.?)?/i.test(t))
    return true;
  if (/^page\s+\d+\s+(of\s+\d+)?$/i.test(t)) return true;
  if (/^\d+\s*$/.test(t)) return true;
  if (/^\[\s*oe\s*\]$/i.test(t)) return true;
  if (t.length <= 2) return true;
  if (/^[A-Za-z]{1,3}$/.test(t)) return true;
  return false;
}

function isNoteLine(line: string): boolean {
  const t = line.trim();
  if (/for the (visually impaired|blind) candidates/i.test(t)) return true;
  if (/in lieu of q/i.test(t)) return true;
  return false;
}

// ---- markers --------------------------------------------------------------

// "(i)", "(ii)", "(iii)", "(iv)", …, plus OCR'd bare "(il)"/"(if)" for "(ii)".
// Lower-case roman only: uppercase "(C) x" / "(A) y" lines are MC options,
// never sub-question markers.
function subQuestionMarker(line: string): RegExpExecArray | null {
  const m = /^\(?([ivxlc]{1,4})\)?\.?\s+(.+)$/.exec(line);
  if (m) return m;
  // OCR frequently reads "(ii)" as "(if)".
  const f = /^\(if\)\.?\s+(.+)$/.exec(line);
  if (f) {
    return ["full", "ii", f[1]] as unknown as RegExpExecArray;
  }
  return null;
}

// A lone "(iii)" line with the text on the following line.
function bareSubQuestionMarker(line: string): RegExpExecArray | null {
  const m = /^\(([ivxlc]{1,4})\)\.?\s*$/.exec(line);
  if (m) return m;
  const f = /^\(if\)\.?\s*$/.exec(line);
  if (f) return ["full", "ii", ""] as unknown as RegExpExecArray;
  return null;
}

function isPassageStart(line: string): boolean {
  return /^read (the |the following |the given )?(passage|extract)/i.test(line.trim()) ||
    /^case study/i.test(line.trim());
}

function isQuestionListPrompt(line: string): boolean {
  return /based on your understanding|on the basis of the|answer (any|the|the following)|read the following questions/i.test(
    line.trim()
  );
}

// A prompt that is a pure group header ("Answer any five out of the six
// questions given below : 5 2=10") is never a question itself. Writing-task
// prompts ("Attempt ANY ONE of the two (A) or (B) in about 50 words") have
// options and must stay.
function isGroupHeader(line: string): boolean {
  return /questions given below|questions from the|based on your understanding|on the basis of the/i.test(
    line.trim()
  );
}

// Returns the mapped section when `line` is a section header, else null.
function isSectionHeader(
  line: string
): "reading" | "writing" | "literature" | null {
  const t = line.trim();
  const letter = /^section\s+([a-e])/i.exec(t);
  if (letter) {
    const c = letter[1].toLowerCase();
    return c === "a" ? "reading" : c === "b" ? "writing" : "literature";
  }
  const m = /^\(?\s*(reading|writing|literature)\s*\)?\s*(?:\(\s*\d+\s*marks?\s*\))?\s*$/i.exec(
    t
  );
  if (!m) return null;
  const w = m[1].toLowerCase();
  return w === "reading" ? "reading" : w === "writing" ? "writing" : "literature";
}

// ---- marks ----------------------------------------------------------------

const WORD_NUMBERS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
};

// "5 2=10" / "5x2=10" / "8 1=8" group headers -> per-question marks. When the
// prompt says "Answer ANY FIVE … 2x5=10", the OCR order of the two factors is
// unreliable across papers, so derive marks as total ÷ count, where count comes
// from the "ANY <N>" word (FIVE, EIGHT, …). Falls back to the last factor when
// no count word is present. Only returns when the group has more than one
// question (count > 1), so "Attempt any one (A) or (B): 1x6=6" does not turn
// every sub-question into a 6-marker.
function groupMarksOf(line: string): number | undefined {
  const t = line.trim().replace(/’/g, "'");
  const prod = /(\d{1,2})\s*[x×*a']?\s*(\d{1,2})\s*=\s*(\d{1,3})/i.exec(t);
  if (!prod) return undefined;
  const a = Number(prod[1]);
  const b = Number(prod[2]);
  const total = Number(prod[3]);
  const wordCount = /\bany\s+(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b/i.exec(t);
  if (wordCount) {
    const count = WORD_NUMBERS[wordCount[1].toLowerCase()];
    return count > 0 && total % count === 0 ? total / count : undefined;
  }
  if (a > 1 && total % a === 0) return total / a;
  if (a > 1 && b > 1) return b;
  return undefined;
}

function trailingMarks(line: string): number | undefined {
  const t = line.trim();
  // "(Para 3)", "(Paragraph 4)", "para 2", "page 7" are references, not marks.
  if (/\bpara(?:graph)?\s+\d+\s*\)?\s*$/i.test(t)) return undefined;
  if (/\bpage\s+\d+\s*\)?\s*$/i.test(t)) return undefined;
  const m = /[(\[]?(\d{1,2})\s*(?:mark|m)?[)\]]?\s*$/.exec(t);
  if (!m) return undefined;
  const v = Number(m[1]);
  if (v >= 1 && v <= 12) return v;
  return undefined;
}

function headerMarks(line: string): number | undefined {
  const t = line.trim();
  const prod = /(\d{1,2})\s*[x×*a']?\s*(\d{1,2})\s*=\s*(\d{1,2})/i.exec(
    t.replace(/’/g, "'")
  );
  if (prod) {
    const count = Number(prod[1]);
    const each = Number(prod[2]);
    return count > 1 ? each : each;
  }
  const marked = /\((\d{1,2})\s*marks?\)/.exec(t);
  if (marked) return Number(marked[1]);
  return trailingMarks(t);
}

// ---- options --------------------------------------------------------------

// Run of "(A) x", "(B) y", "(C) z", "(D) w" lines (each option on its own line).
// Lower-case option runs are only kept for Assertion-Reason items, where
// "(a)-(d)" are real options and not (a)/(b) sub-parts of a long question.
function extractOptionRun(
  lines: string[],
  wholeText: string
): { options: string[]; rest: string[] } {
  let best: { options: string[]; rest: string[] } = {
    options: [],
    rest: lines,
  };
  for (let start = 0; start < lines.length - 1; start++) {
    const opts: string[] = [];
    let expected = 1; // 'A'
    let k = start;
    while (k < lines.length) {
      const m = /^\(?(a|b|c|d|A|B|C|D)\)?\.?\s+(.+)$/.exec(lines[k].trim());
      if (!m) break;
      const label = m[1].toUpperCase().charCodeAt(0) - 64;
      if (label !== expected) break;
      const opt = m[2].trim();
      if (/^\W+$/.test(opt) || opt.length < 2) break;
      opts.push(opt);
      expected++;
      k++;
      if (opts.length >= 4) break;
    }
    if (opts.length < 2) continue;
    const isUpper = opts.length >= 2 && /^[A-D]$/.test(lines[start].trim().charAt(1));
    if (!isUpper && !/assertion[\s\S]{0,200}reason|reason[\s\S]{0,200}assertion/i.test(wholeText))
      continue;
    if (opts.length > best.options.length) {
      best = {
        options: opts,
        rest: [...lines.slice(0, start), ...lines.slice(start + opts.length)],
      };
    }
  }
  return best;
}

// in-text "(a) x (b) y (c) z (d) w" runs (same line) -> separate options.
function extractInlineOptions(text: string): string[] {
  const out: string[] = [];
  const re = /\(([a-eA-E])\)\s*([^()\n]{3,200})/g;
  let m: RegExpExecArray | null;
  let prevIdx = -1;
  while ((m = re.exec(text)) !== null) {
    if (prevIdx !== -1 && m.index - prevIdx > 120) break;
    const label = m[1].toUpperCase();
    if (label !== String.fromCharCode(65 + out.length)) continue;
    const opt = m[2].trim();
    if (opt.length < 4 || /^(read the|answer|attempt|or)$/i.test(opt)) continue;
    out.push(opt);
    prevIdx = m.index;
    if (out.length === 4) break;
  }
  return out.length >= 2 ? out : [];
}

function inferType(marks: number, options: string[], text: string): QuestionType {
  if (options.length >= 2 && /assertion\b/.test(text) && /reason\b/.test(text)) {
    return "assertion_reason";
  }
  if (options.length >= 2) return "mcq";
  if (marks >= 4) return "long_answer";
  return "short_answer";
}

// ---- main split -----------------------------------------------------------

// The old extractor recorded "SECTION A - READING 14" / "(Writing)" etc. as a
// `section` field instead of keeping the header line in the text. Rebuild the
// raw paper text, re-emitting a normalized section-header line each time the
// chunk's section label changes, so splitPaperText can anchor on it.
export function reconstructCuratedText(
  chunks: { text: string; section?: string }[]
): string {
  const parseLabel = (s: string | undefined): string | null => {
    const t = (s ?? "").trim();
    if (!t) return null;
    if (/reading/i.test(t)) return "reading";
    if (/writing/i.test(t)) return "writing";
    if (/literature/i.test(t)) return "literature";
    if (/section\s+([a-e])\b/i.test(t)) {
      const c = /section\s+([a-e])\b/i.exec(t)![1].toLowerCase();
      return c === "a" ? "reading" : c === "b" ? "writing" : "literature";
    }
    return null;
  };
  const marksOf = (s: string | undefined): number | null => {
    const m = /(\d{1,2})\s*marks?/i.exec(s ?? "");
    return m ? Number(m[1]) : null;
  };

  const parts: string[] = [];
  let last: string | null = null;
  for (const chunk of chunks) {
    const label = parseLabel(chunk.section);
    if (label && label !== last) {
      const marks = marksOf(chunk.section);
      const labelLine =
        label === "reading" ? "Reading" : label === "writing" ? "Writing" : "Literature";
      parts.push(`(${labelLine})${marks ? ` (${marks} marks)` : ""}`);
    }
    if (label) last = label;
    parts.push(chunk.text.trim());
  }
  return parts.join("\n\n");
}

export function splitPaperText(raw: string): SplitQuestion[] {
  const stripEmbeddedRunners = (s: string): string =>
    s.replace(
      /\d{1,3}[./-]\d{1,3}[./-]\d{1,3}(?:-\d+)?\s+Page\s+\d+(?:\s+P\.?\s*T\.?\s*O\.?)?/gi,
      " "
    );
  const cleaned = raw
    .replace(/\r/g, "")
    .split("\n")
    .map(absurd)
    .map(stripEmbeddedRunners)
    .map((l) => l.trim())
    .filter((l) => !isRunnerLine(l) && !isNoteLine(l));

  // Papers always open with READING. Drop everything before the first passage
  // start or section header (cover page, NOTE (I)-(V), general instructions,
  // "(i) This question paper contains THREE sections…").
  let start = 0;
  while (
    start < cleaned.length &&
    !isPassageStart(cleaned[start]) &&
    !isSectionHeader(cleaned[start])
  ) {
    start++;
  }
  const lines = cleaned.slice(start);

  const out: SplitQuestion[] = [];
  let section: "reading" | "writing" | "literature" | null = null;
  let passageLines: string[] = [];
  let passage: string | null = null;
  let groupMarks: number | null = null;
  // While buffering an extract/passage, continuation lines must not be
  // hijacked into fake "questions" by the standalone branch.
  let inPassage = false;

  const freezePassage = (): string | null => {
    if (passage === null && passageLines.length) {
      passage = passageLines.join("\n").trim();
    }
    return passage;
  };

  let q: {
    qNumber?: string;
    marks: number;
    textLines: string[];
    options: string[];
    passage?: string;
  } | null = null;

  const flush = () => {
    if (!q) return;
    const lines = q.textLines;
    const wholeText = q.textLines.join("\n").trim();

    const { options: runOptions, rest } =
      section === "writing"
        ? { options: [], rest: lines }
        : extractOptionRun(lines, wholeText);
    const opts =
      runOptions.length >= 2
        ? runOptions
        : section === "writing"
          ? []
          : extractInlineOptions(rest.join("\n"));

    let marks = q.marks;
    let finalText = rest.join("\n").trim();
    const lastLine = rest.length ? rest[rest.length - 1].trim() : "";
    const explicitMarks = trailingMarks(lastLine);
    if (explicitMarks) {
      marks = explicitMarks;
      finalText = finalText.replace(
        /[\s([]{0,2}\d{1,2}\s*(?:mark|m)?[)\]]?\s*$/,
        ""
      ).trim();
    }

    if (finalText.length >= 8) {
      out.push({
        qNumber: q.qNumber,
        marks,
        type: inferType(marks, opts, finalText),
        text: finalText,
        passage: q.passage || undefined,
        options: opts.length >= 2 ? opts : undefined,
      });
    }
    q = null;
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const sectionHeader = isSectionHeader(line);
    if (sectionHeader) {
      flush();
      passageLines = [];
      passage = null;
      groupMarks = null;
      inPassage = false;
      section = sectionHeader;
      continue;
    }

    if (isPassageStart(line)) {
      flush();
      passageLines = [line];
      passage = null;
      groupMarks = null;
      inPassage = true;
      section = section ?? "reading";
      continue;
    }

    if (section === "reading" && /^or\b/i.test(line) && (q || passageLines.length)) {
      // "OR" inside a passage/group: end the current group, keep buffering.
      flush();
      passageLines = [];
      passage = null;
      groupMarks = null;
      inPassage = true;
      continue;
    }

    // Group-prompt header lines ("Based on your understanding … answer any
    // eight … 8 1=8", "Answer any five … 5 2=10") seed per-question marks but
    // are NOT questions themselves. Writing-task prompts with (A)/(B) options
    // fall through and become a single card.
    if (isQuestionListPrompt(line) || groupMarksOf(line) !== undefined) {
      const gm = groupMarksOf(line);
      if (gm !== undefined) groupMarks = gm;
      // A pure group header when it names the group ("questions given below")
      // or carries a count>1 product. Writing-task prompts with (A)/(B)
      // options fall through and become a single card.
      if (
        isGroupHeader(line) ||
        (gm !== undefined && !/\([abAB]\)|or\s+\(/.test(line.trim()))
      ) {
        flush();
        inPassage = false;
        continue;
      }
    }

    const sub = subQuestionMarker(line);
    if (sub) {
      flush();
      inPassage = false;
      const marks = trailingMarks(line) ?? groupMarks ?? 1;
      const cleanedLine = line
        .replace(/^\(if\)/i, "(ii)")
        .replace(/[\s([]{0,2}\d{1,2}\s*(?:mark|m)?[)\]]?\s*$/, "");
      q = {
        qNumber: sub[1].toLowerCase(),
        marks,
        textLines: [cleanedLine],
        options: [],
        passage: freezePassage() ?? undefined,
      };
      continue;
    }

    const bare = bareSubQuestionMarker(line);
    if (bare) {
      flush();
      inPassage = false;
      q = {
        qNumber: bare[1].toLowerCase(),
        marks: groupMarks ?? 1,
        textLines: [],
        options: [],
        passage: freezePassage() ?? undefined,
      };
      continue;
    }

    // Standalone question / writing task (no roman numeral).
    if (!q && !inPassage && line.length > 8) {
      const marks = headerMarks(line) ?? 1;
      if (section === "writing" || marks >= 2) {
        q = {
          marks,
          textLines: [line],
          options: [],
          passage: freezePassage() ?? undefined,
        };
        continue;
      }
    }

    if (q) {
      q.textLines.push(line);
      continue;
    }

    // Unclassified content: buffer as shared passage / extract context (reading
    // only). Once the previous group's questions are done, fresh reading prose
    // starts a NEW passage — replace the stale frozen extract instead of
    // extending it.
    if (section === "reading") {
      if (passage !== null) {
        passage = null;
        passageLines = [line];
      } else {
        passageLines.push(line);
      }
    }
  }
  flush();

  return out;
}