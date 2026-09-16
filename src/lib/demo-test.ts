import { englishQuestions } from "@/data/english-questions";
import {
  getTest,
  saveTest,
  type PersistedTest,
} from "@/lib/test-store";

export const DEMO_TEST_ID = "demo";

const demoQuestionIds = [
  "q-eng-ll-1", // MCQ — The Last Lesson
  "q-eng-ll-4", // Assertion-Reason — The Last Lesson
  "q-eng-rattrap-1", // MCQ — The Rattrap
  "q-eng-dw-4", // Short Answer — Deep Water
  "q-eng-indigo-5", // Long Answer — Indigo
];

export function buildDemoTest(): PersistedTest {
  const pool = demoQuestionIds
    .map((id) => englishQuestions.find((q) => q.id === id))
    .filter((q): q is NonNullable<typeof q> => Boolean(q));

  return {
    id: DEMO_TEST_ID,
    title: "Demo — English Sample Test",
    subjectId: "english-core",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    durationMinutes: 15,
    status: "in_progress",
    startedAt: new Date().toISOString(),
    totalMarks: pool.reduce((s, q) => s + q.marks, 0),
    score: null,
    questions: pool.map((q, i) => ({
      questionId: q.id,
      order: i,
      userAnswer: null,
      isCorrect: null,
      marksAwarded: 0,
    })),
  };
}

export function getDemoTest(): PersistedTest {
  const saved = getTest(DEMO_TEST_ID);
  if (saved) return saved;
  const demo = buildDemoTest();
  saveTest(demo);
  return demo;
}