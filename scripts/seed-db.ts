import { createClient } from "@supabase/supabase-js";
import { subjects } from "../src/data/subjects";
import { englishChapters } from "../src/data/english-chapters";
import { englishQuestions } from "../src/data/english-questions";
import { historyChapters } from "../src/data/history-chapters";
import { historyQuestions } from "../src/data/history-questions";
import { geographyChapters } from "../src/data/geography-chapters";
import { geographyQuestions } from "../src/data/geography-questions";
import { mathsChapters } from "../src/data/maths-chapters";
import { mathsQuestions } from "../src/data/maths-questions";
import { politicalScienceChapters } from "../src/data/political-science-chapters";
import { politicalScienceQuestions } from "../src/data/political-science-questions";
import { pyqQuestionsBySubject } from "../src/data/pyq-questions";
import type { Chapter } from "../src/lib/types";
import type { Question } from "../src/lib/types";

const chapters: Record<string, Chapter[]> = {
  "english-core": englishChapters,
  history: historyChapters,
  geography: geographyChapters,
  mathematics: mathsChapters,
  "political-science": politicalScienceChapters,
};

const questions: Record<string, Question[]> = {
  "english-core": englishQuestions,
  history: historyQuestions,
  geography: geographyQuestions,
  mathematics: mathsQuestions,
  "political-science": politicalScienceQuestions,
};

for (const [subjectId, list] of Object.entries(pyqQuestionsBySubject)) {
  questions[subjectId] = [...(questions[subjectId] ?? []), ...list];
}

try {
  if (typeof process.loadEnvFile === "function") {
    process.loadEnvFile(".env.local");
  }
} catch {
  // .env.local may not exist; rely on ambient environment
}

const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const serviceRoleKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  "";

if (
  !url ||
  url.includes("your-supabase") ||
  url.includes("your-project") ||
  !serviceRoleKey
) {
  console.error(
    "Supabase not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY\n" +
      "(or add real NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local).\n" +
      "Apply supabase/migrations/0001_initial_schema.sql first, then run this script.\n"
  );
  process.exit(0);
}

if (serviceRoleKey.startsWith("ey")) {
  // anon keys also start with eyJ...; warn but continue if it's actually the service role
  console.warn(
    "Note: using the fallback anon key. Use SUPABASE_SERVICE_ROLE_KEY so inserts bypass RLS."
  );
}

const supabase = createClient(url, serviceRoleKey, {
  auth: { persistSession: false },
});

async function main() {
  let subjectCount = 0;
  for (const s of subjects) {
    const { error } = await supabase.from("subjects").upsert(
      {
        id: s.id,
        code: s.code,
        name: s.name,
        stream: s.stream,
        description: s.description,
        icon: s.icon,
      },
      { onConflict: "id" }
    );
    if (error) throw error;
    subjectCount++;
  }

  let chapterCount = 0;
  for (const [subjectId, list] of Object.entries(chapters)) {
    for (const c of list) {
      const { error } = await supabase.from("chapters").upsert(
        {
          id: c.id,
          subject_id: subjectId,
          name: c.name,
          description: c.description,
          order: c.order,
        },
        { onConflict: "id" }
      );
      if (error) throw error;
      chapterCount++;
    }
  }

  let questionCount = 0;
  for (const [subjectId, list] of Object.entries(questions)) {
    for (const q of list) {
      const { error } = await supabase.from("questions").upsert(
        {
          id: q.id,
          chapter_id: q.chapterId,
          subject_id: subjectId,
          type: q.type,
          difficulty: q.difficulty,
          text: q.text,
          options: q.options ?? null,
          correct_answer: q.correctAnswer === undefined ? null : String(q.correctAnswer),
          solution: q.solution ?? null,
          marks: q.marks,
          source: q.source ?? null,
        },
        { onConflict: "id" }
      );
      if (error) throw error;
      questionCount++;
    }
  }

  console.log(
    `Seeded ${subjectCount} subjects, ${chapterCount} chapters, ${questionCount} questions.`
  );
}

main().catch((err) => {
  console.error("Seed failed:", err.message ?? err);
  process.exit(1);
});