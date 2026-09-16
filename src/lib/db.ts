"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { createBrowserClient } from "@supabase/ssr";
import type { PersistedTest, TestQuestion } from "@/lib/test-store";

export interface TestQuestionRow {
  question_id: string;
  order: number;
  user_answer: string | null;
  is_correct: boolean | null;
  score: number;
}

export interface TestRow {
  client_id: string;
  title: string;
  subject_id: string | null;
  duration_minutes: number | null;
  total_marks: number | null;
  status: "in_progress" | "completed";
  started_at: string;
  completed_at: string | null;
  score: number | null;
  updated_at: string;
  test_questions?: TestQuestionRow[];
}

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return (
    !!url &&
    !!anonKey &&
    /^https?:\/\/.+/.test(url) &&
    !url.includes("your-supabase") &&
    !url.includes("your-project")
  );
}

export function createClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

export async function getCurrentUserId(
  client: SupabaseClient
): Promise<string | null> {
  const {
    data: { user },
  } = await client.auth.getUser();
  return user?.id ?? null;
}

export function testRowsToTests(rows: TestRow[]): PersistedTest[] {
  return rows.map((row) => ({
    id: row.client_id,
    title: row.title,
    subjectId: row.subject_id ?? "english-core",
    createdAt: row.started_at,
    updatedAt: row.updated_at ?? row.started_at,
    durationMinutes: row.duration_minutes ?? 30,
    status: row.status,
    startedAt: row.started_at,
    completedAt: row.completed_at ?? undefined,
    totalMarks: row.total_marks ?? 0,
    score: row.score,
    questions: (row.test_questions ?? [])
      .sort((a, b) => a.order - b.order)
      .map((tq): TestQuestion => ({
        questionId: tq.question_id,
        order: tq.order,
        userAnswer: tq.user_answer,
        isCorrect: tq.is_correct,
        marksAwarded: tq.score,
      })),
  }));
}

export function testToTestRow(test: PersistedTest): TestRow {
  return {
    client_id: test.id,
    title: test.title,
    subject_id: test.subjectId,
    duration_minutes: test.durationMinutes,
    total_marks: test.totalMarks,
    status: test.status,
    started_at: test.startedAt,
    completed_at: test.completedAt ?? null,
    score: test.score,
    updated_at: test.updatedAt ?? new Date().toISOString(),
  };
}

export function testToQuestionRows(
  test: PersistedTest
): TestQuestionRow[] {
  return test.questions.map((tq) => ({
    question_id: tq.questionId,
    order: tq.order,
    user_answer: tq.userAnswer,
    is_correct: tq.isCorrect,
    score: tq.marksAwarded,
  }));
}

export { createBrowserClient };