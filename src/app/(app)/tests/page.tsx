"use client";

import { useState } from "react";
import Link from "next/link";
import {
  FileQuestion,
  Clock,
  CheckCircle2,
  TrendingUp,
  Trash2,
} from "lucide-react";
import { useAllTests, deleteTest } from "@/lib/test-store";
import { getSubject } from "@/lib/data";
import { cn } from "@/lib/utils";
import { useMounted } from "@/lib/use-mounted";

export default function MyTestsPage() {
  const mounted = useMounted();
  const [, setRefresh] = useState(0);
  const tests = useAllTests();

  if (!mounted) {
    return (
      <div className="py-20 text-center text-sm text-slate-500 dark:text-slate-400">
        Loading your tests…
      </div>
    );
  }

  if (tests.length === 0) {
    return (
      <div className="mx-auto max-w-md py-20 text-center">
        <FileQuestion className="mx-auto h-12 w-12 text-slate-300 dark:text-slate-600" />
        <h1 className="mt-4 text-xl font-bold text-slate-900 dark:text-slate-100">No tests yet</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Create your first practice test to start assessing your preparation.
        </p>
        <Link
          href="/tests/create"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Create a Test
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">My Tests</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            All practice tests you&apos;ve started on this device.
          </p>
        </div>
        <Link
          href="/tests/create"
          className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Create Test
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tests.map((test) => {
          const subject = getSubject(test.subjectId);
          const completed = test.status === "completed";
          const answered = test.questions.filter(
            (q) => q.userAnswer !== null
          ).length;
          const maxMarks = test.totalMarks;
          const maxPossible = test.questions.length;
          const percentage =
            maxPossible > 0 && completed && test.score !== null
              ? Math.round((test.score / Math.max(1, maxMarks)) * 100)
              : null;

          return (
            <div
              key={test.id}
              className="rounded-xl border border-slate-200 bg-white p-5 transition hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                    {test.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {subject?.name ?? "Subject"} ·{" "}
                    {new Date(test.startedAt).toISOString().slice(0, 10)}
                  </p>
                </div>
                <button
                  onClick={() => {
                    deleteTest(test.id);
                    setRefresh((n) => n + 1);
                  }}
                  title="Delete test"
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                <span className="flex items-center gap-1">
                  <FileQuestion className="h-3.5 w-3.5" />
                  {test.questions.length} questions
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {test.durationMinutes} min
                </span>
              </div>

              <div className="mt-4 flex items-center justify-between">
                <span
                  className={cn(
                    "flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
                    completed
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
                      : "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400"
                  )}
                >
                  {completed ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <TrendingUp className="h-3.5 w-3.5" />
                  )}
                  {completed ? "Completed" : "In progress"}
                </span>

                {completed && percentage !== null ? (
                  <span
                    className={cn(
                      "text-sm font-bold",
                      percentage >= 60
                        ? "text-emerald-600"
                        : percentage >= 40
                          ? "text-amber-600"
                          : "text-rose-600"
                    )}
                  >
                    {percentage}%
                  </span>
                ) : (
                  <span className="text-xs text-slate-400 dark:text-slate-500">
                    {answered}/{test.questions.length} answered
                  </span>
                )}
              </div>

              <Link
                href={
                  completed
                    ? `/results/${test.id}`
                    : `/tests/${test.id}`
                }
                className="mt-4 block rounded-lg bg-slate-100 py-2 text-center text-sm font-semibold text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {completed ? "View Results" : "Continue Test"}
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}