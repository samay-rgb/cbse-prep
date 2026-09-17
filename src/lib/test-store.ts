"use client";

import type { Question } from "@/lib/types";

export interface TestQuestion {
  questionId: string;
  order: number;
  userAnswer: string | null;
  isCorrect: boolean | null;
  marksAwarded: number;
}

export interface PersistedTest {
  id: string;
  title: string;
  subjectId: string;
  createdAt: string;
  updatedAt: string;
  durationMinutes: number;
  status: "in_progress" | "completed";
  startedAt: string;
  completedAt?: string;
  totalMarks: number;
  score: number | null;
  questions: TestQuestion[];
}

const LEGACY_STORAGE_KEY = "cbse_tests";

let storageNamespace: string | null = null;

export function setTestStorageNamespace(namespace: string | null) {
  storageNamespace = namespace;
}

function storageKey(): string {
  // Per-user isolation: each signed-in account gets its own local store,
  // falling back to the legacy shared key when there is no user context.
  return storageNamespace
    ? `cbse_tests_${storageNamespace}`
    : LEGACY_STORAGE_KEY;
}

type TestMutation =
  | { type: "upsert"; test: PersistedTest }
  | { type: "delete"; id: string };

let mutationListener: ((mutation: TestMutation) => void) | null = null;

export function setTestMutationListener(
  listener: ((mutation: TestMutation) => void) | null
) {
  mutationListener = listener;
}

function notify(mutation: TestMutation) {
  mutationListener?.(mutation);
}

function readTests(): PersistedTest[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(storageKey());
    const tests = raw ? (JSON.parse(raw) as PersistedTest[]) : [];
    return tests.map((t) => ({
      ...t,
      updatedAt: t.updatedAt ?? t.createdAt,
    }));
  } catch {
    return [];
  }
}

function writeTests(tests: PersistedTest[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(storageKey(), JSON.stringify(tests));
}

export function saveTest(test: PersistedTest) {
  const tests = readTests();
  const stored: PersistedTest = {
    ...test,
    updatedAt: test.updatedAt ?? new Date().toISOString(),
  };
  const idx = tests.findIndex((t) => t.id === stored.id);
  if (idx >= 0) tests[idx] = stored;
  else tests.unshift(stored);
  writeTests(tests);
  notify({ type: "upsert", test: stored });
}

export function getTest(id: string): PersistedTest | undefined {
  return readTests().find((t) => t.id === id);
}

export function getAllTests(): PersistedTest[] {
  return readTests();
}

export function deleteTest(id: string) {
  writeTests(readTests().filter((t) => t.id !== id));
  notify({ type: "delete", id });
}

export function completeInProgressTest(id: string): PersistedTest | undefined {
  const test = getTest(id);
  if (!test || test.status !== "in_progress") return undefined;
  const completed: PersistedTest = {
    ...test,
    status: "completed",
    completedAt: new Date().toISOString(),
    score: test.questions.reduce((s, tq) => s + (tq.marksAwarded ?? 0), 0),
  };
  saveTest(completed);
  return completed;
}

export function replaceAllTests(tests: PersistedTest[]) {
  writeTests(tests);
}

export function retakeTest(id: string) {
  const tests = readTests();
  const idx = tests.findIndex((t) => t.id === id);
  if (idx === -1) return;
  const test: PersistedTest = {
    ...tests[idx],
    status: "in_progress",
    startedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    completedAt: undefined,
    score: null,
    questions: tests[idx].questions.map((tq) => ({
      ...tq,
      userAnswer: null,
      isCorrect: null,
      marksAwarded: 0,
    })),
  };
  tests[idx] = test;
  writeTests(tests);
  notify({ type: "upsert", test });
}

export function gradeAnswer(question: Question, answer: string | null) {
  if (answer === null || answer === "") {
    return { isCorrect: null, marksAwarded: 0 };
  }
  if (question.correctAnswer === undefined) {
    // Non-MCQ questions are auto-marked as 'seen'; model answers shown on review
    return { isCorrect: null as boolean | null, marksAwarded: 0 };
  }
  const correct = answer === String(question.correctAnswer);
  return {
    isCorrect: correct,
    marksAwarded: correct ? question.marks : 0,
  };
}

export function buildQuestionSelection(
  questions: Question[],
  config: { mcq?: number; assertion?: number; short?: number; long?: number }
): Question[] {
  const byType = (type: string) => questions.filter((q) => q.type === type);

  const selected: Question[] = [];
  for (const [type, limit] of Object.entries(config)) {
    const pool = byType(type);
    const count = Math.min(limit ?? 0, pool.length);
    for (let i = 0; i < count; i++) selected.push(pool[i]);
  }
  return selected;
}

export { readTests };

export function generateTestId() {
  return `test-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 7)}`;
}