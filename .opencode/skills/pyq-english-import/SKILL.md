---
name: pyq-english-import
description: Import CBSE English PYQ questions into the app. Use when the user says "import PYQ", "add previous year questions", "fix the question json", "bake/curate/repair/import english papers", or mentions question-quality problems (malformed, garbled, truncated, "lots of 1-mark items"). Covers the full leaf: OCR a scanned paper, hand-write a clean curated JSON, run bake/repair, and import into src/data.
---

# PYQ English import ("read the paper, write the JSON")

The reliable path for stacking CBSE English PYQ questions into the app is to
**read the source text and hand-write the curated JSON** — not to keep stacking
regexes. The regex pipeline (`extract → curate → bake → repair`) exists and is
a *rough draft generator*, but bake/repair run too aggressive (drop good cards,
whitespace-collapse chunk text, miscount writing tasks). Use the pipeline only
to get a first draft, then hand-check/fix the JSON. For scanned papers the text
layer is empty and only OCR works.

## Repo layout (facts from AGENTS.md + this repo)

- Question bank is static data in `src/data/`. PYQ imports write
  `src/data/pyq-<subject>-questions.ts` and the registry
  `src/data/pyq-questions.ts`.
- Pipeline scripts live in `scripts/pyq/`:
  - `extract.ts` — pdfjs text layer; falls back to OCR for scanned/empty PDFs.
    Skips PDFs whose `english-*.json` already exists in the curated dir.
    Args: `--subjects english-core`, `--all`, `--force`.
  - `bake.ts` — reads `english-*.json` from curated, converts chunk-drafts into
    per-question cards via `splitPaperText`. `status: "draft"` → `"ready"`.
    Skips already-`ready` files. Not idempotent for the same file.
  - `repair.ts` — post-bake cleanup; SKIPS drafts (only touches `ready` files).
    Drops truncated/garbled cards, splits merged writing tasks and arabic
    "1…8" MC runs back into separate questions.
  - `import.ts` — rebuilds `src/data/pyq-*.ts` from every curated file with
    `status: "ready"`. `--lenient` skips missing correctAnswer/solution (expected:
    question-paper PDFs have no answer keys).
  - `paths.ts` — `PYQ_ROOT` (default `D:\Workspace\pyq`), curated dir
    `${ROOT}/curated`, extracted PDFs `${ROOT}/extracted`.
- Raw PDFs: `D:/Workspace/pyq/extracted/<subject>/<zip>/<set>/<file>.pdf`.
- Working copies (NOT part of the repo, do not rely on them lasting):
  `C:\Users\rahul\AppData\Local\Temp\opencode\` holds temp dumps/scripts.
- The app's curated `english-*.json` files live under
  `D:/Workspace/pyq/curated/`. Only files with `status: "ready"` import.
- App chapter ids for english-core: `eng-last-lesson`, `eng-lost-spring`,
  `eng-deep-water`, `eng-rattrap`, `eng-indigo`, `eng-poets-pancakes`,
  `eng-interview`, `eng-going-places`, `eng-mother-66`, `eng-keeping-quiet`,
  `eng-thing-beauty`, `eng-roadside-stand`, `eng-aunt-jennifer`,
  `vistas-third-level`, `vistas-tiger-king`, `vistas-journey-earth`,
  `vistas-enemy`, `vistas-face-of-it`, `vistas-memories-childhood`,
  `eng-writing-skills`, `eng-reading-skills`.
  Questions referencing chapters NOT in this list (e.g. "Should Wizard Hit Mommy",
  "Evans Tries an O-level") cannot be imported — omit them.

## Workflow

1. **Pick one paper.** Keep the target paper's `.json` in `D:\Workspace\pyq\curated`
   and move the rest aside (e.g. to a temp folder). `extract` + `bake` + `import`
   all work on the whole curated dir, so isolating avoids touching other papers.
2. **Get readable text.** For a text-layer PDF run
   `npx tsx scripts/pyq/debug-dump-pdf.ts "<pdf path>" "<out txt>"`.
   If the text layer is empty/short (`=== PAGE n ===` with no body), the paper
   is a scan: OCR it with `npx tsx scripts/pyq/ocr-one.ts "<pdf>" "<out txt>"`
   (writes per-page `=== PAGE n ===` blocks). ~9k chars for a normal 2022 paper.
3. **Find every question by hand.** Read the OCR/text dump top to bottom:
   - Section A passages carry "(1)…(n)" or "(i)…(vii)" reading sub-questions.
     Each sub-question is its own card; put the passage on EVERY card that
     refers to it.
   - Omit sub-questions whose answer needs a table/line missing from the dump.
   - Section B writing prompts are 1 card each (letter/report/etc).
   - Section C literature questions 1 card each; 40-word "within … words" ones
     are `short_answer`, 120–150-word ones are `long_answer`.
   - Skip questions whose chapters aren't in the app list above.
4. **Author the curated JSON.** Write a small one-off script that emits
   `D:/Workspace/pyq/curated/english-core-<year>-<…>-English-Core.json` with
   `status: "ready"` (see `scripts/pyq/hand-curate-2022-113.ts` for a template):
   - `source.exam` — folder like `2022-Eng_Core/Eng_Core`.
   - `source.year` — 4-digit exam year. `set` — the Q.P. code tail (`1-1-3`).
   - Card fields: `chapterId`, `type` (`short_answer`/`long_answer`/`mcq`),
     `difficulty` (`easy`/`medium`/`hard`), `marks`, `text`, `passage?`,
     `options?`. No `correctAnswer`/`solution` (answer keys don't exist in
     question-paper PDFs).
   - Writing section: accept/invite letters ~3 marks `easy`; application+report
     ~5 marks `medium`. Lit short 2 marks `medium`; lit long 4 marks `hard`.
   - OCR text often mis-reads `'` vs `’`, stray `0` (page numbers) and header
     junk (`Series :`, `Set-1`, `P.T.O.`). Clean those out as you author.
5. **Import.** `npx tsx scripts/pyq/import.ts --lenient`. It rebuilds
   `src/data/pyq-english-core-questions.ts` and the registry from every `ready`
   paper. Expect `missing solution` warnings (harmless).
6. **Verify green:** `npm run validate:data`, `npm run lint`, `npm run build`.
   `validate:data` warns about the missing PYQ solutions — those are expected.
7. **Keep the curated dir tidy.** Only paper(s) you intend to import should sit
   in `D:\Workspace\pyq\curated` with `status: "ready"`; the rest stay as drafts
   aside so future runs don't drag in half-done papers.

## Gotchas

- Do NOT run `bake.ts`/`repair.ts` across a directory containing un-baked
  drafts you care about — repair whitespace-collapses chunk text.
- `extract.ts` skips PDFs already present in curated; if you delete one to
  re-extract, other papers must already be present (or it re-does everything).
  `.txt` source files are read as-is (`/\.txt$/`), no OCR.
- OCR papers (2022 Eng_Core sets, 2024-1_4 sets, 2025-1-1/1-2 sets) always need
  `ocr-one.ts`, never the text layer.
- Duplicates are dropped by normalized text in `import.ts`, so re-running import
  after editing a paper is safe.
- After writing `src/data/*.ts` via import, verify count changed and grep for a
  known question text to make sure the registry wired up.