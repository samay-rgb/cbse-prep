import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from "lz-string";
import type { PersistedTest } from "@/lib/test-store";
import { getQuestionById } from "@/lib/data";
import { getSubject, getChapter } from "@/lib/data";
import type { Question } from "@/lib/types";

export interface SharedQuestion {
  questionId: string;
  type: Question["type"];
  difficulty: Question["difficulty"];
  text: string;
  options?: string[];
  correctAnswer?: string | number;
  solution?: string;
  marks: number;
  source?: string;
  chapterId: string;
  chapterName: string;
  subjectId: string;
  subjectName: string;
  userAnswer: string | null;
  isCorrect: boolean | null;
  marksAwarded: number;
}

export interface SharedTest {
  v: 1;
  title: string;
  subjectId: string;
  subjectName: string;
  durationMinutes: number;
  startedAt: string;
  completedAt?: string;
  totalMarks: number;
  score: number;
  questions: SharedQuestion[];
}

export function buildSharedTest(
  test: PersistedTest
): SharedTest {
  const subject = getSubject(test.subjectId);

  const questions: SharedQuestion[] = test.questions.flatMap((tq) => {
    const q = getQuestionById(tq.questionId);
    if (!q) return [];
    return [
      {
        questionId: q.id,
        type: q.type,
        difficulty: q.difficulty,
        text: q.text,
        options: q.options,
        correctAnswer: q.correctAnswer,
        solution: q.solution,
        marks: q.marks,
        source: q.source,
        chapterId: q.chapterId,
        chapterName: getChapter(q.subjectId, q.chapterId)?.name ?? q.chapterId,
        subjectId: q.subjectId,
        subjectName: getSubject(q.subjectId)?.name ?? q.subjectId,
        userAnswer: tq.userAnswer,
        isCorrect: tq.isCorrect,
        marksAwarded: tq.marksAwarded,
      },
    ];
  });

  return {
    v: 1,
    title: test.title,
    subjectId: test.subjectId,
    subjectName: subject?.name ?? "Practice Test",
    durationMinutes: test.durationMinutes,
    startedAt: test.startedAt,
    completedAt: test.completedAt,
    totalMarks: test.totalMarks,
    score: test.score ?? 0,
    questions,
  };
}

export function encodeSharedTest(test: PersistedTest): string {
  return compressToEncodedURIComponent(
    JSON.stringify(buildSharedTest(test))
  );
}

export function decodeSharedTest(
  encoded: string
): SharedTest | null {
  try {
    const raw = decompressFromEncodedURIComponent(encoded);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SharedTest;
    if (!parsed || parsed.v !== 1 || !Array.isArray(parsed.questions)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function sharedTestUrl(test: PersistedTest): string {
  const base =
    typeof window !== "undefined"
      ? window.location.origin
      : "http://localhost:3000";
  return `${base}/share/${encodeURIComponent(encodeSharedTest(test))}`;
}

export function toOptionAnswer(
  answer: string | number,
  options: string[] | undefined
): string {
  const idx =
    typeof answer === "number" ? answer : Number(answer);
  if (Number.isNaN(idx)) return `${answer}`;
  const text = options?.[idx];
  return text ? `${String.fromCharCode(65 + idx)}. ${text}` : `${answer}`;
}

export function answerLabel(
  tq: SharedQuestion
): string {
  const { userAnswer, correctAnswer, options } = tq;
  if (userAnswer === null || userAnswer === "") return "Skipped";
  if (options && correctAnswer !== undefined) {
    return `Your answer: ${toOptionAnswer(userAnswer, options)}`;
  }
  return `Your answer: ${userAnswer}`;
}

export function correctLabel(tq: SharedQuestion): string {
  const { correctAnswer, options } = tq;
  if (correctAnswer === undefined) {
    return "Open-ended — compare with the model answer";
  }
  return `Correct answer: ${toOptionAnswer(correctAnswer, options)}`;
}

export interface SharedStats {
  total: number;
  answered: number;
  correct: number;
  wrong: number;
  skipped: number;
  maxMarks: number;
  score: number;
  percentage: number;
  timeTakenSeconds: number;
  chapterAccuracy: { name: string; correct: number; total: number }[];
}

export function computeSharedStats(test: SharedTest): SharedStats {
  const total = test.questions.length;
  const answered = test.questions.filter((q) => q.userAnswer !== null && q.userAnswer !== "").length;
  const correct = test.questions.filter((q) => q.isCorrect === true).length;
  const wrong = answered - correct;
  const skipped = total - answered;
  const maxMarks = test.questions.reduce((s, q) => s + q.marks, 0);

  const byChapter: Record<string, { name: string; correct: number; total: number }> = {};
  for (const q of test.questions) {
    const acc = byChapter[q.chapterId] ?? { name: q.chapterName, correct: 0, total: 0 };
    if (q.isCorrect !== null) {
      acc.total += 1;
      if (q.isCorrect) acc.correct += 1;
    }
    byChapter[q.chapterId] = acc;
  }

  const timeTakenSeconds = Math.max(
    0,
    (new Date(test.completedAt ?? test.startedAt).getTime() -
      new Date(test.startedAt).getTime()) /
      1000
  );

  return {
    total,
    answered,
    correct,
    wrong,
    skipped,
    maxMarks,
    score: test.score,
    percentage:
      maxMarks > 0 ? Math.round((test.score / maxMarks) * 100) : 0,
    timeTakenSeconds,
    chapterAccuracy: Object.values(byChapter),
  };
}