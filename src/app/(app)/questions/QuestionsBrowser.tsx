"use client";

import { useState } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import {
  Filter,
  HelpCircle,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronUp,
  BookMarked,
} from "lucide-react";
import { getQuestions, getChapters, getSubjects, getSubject } from "@/lib/data";
import { useBookmarks, toggleBookmark } from "@/lib/bookmarks";
import { cn } from "@/lib/utils";
import MathText from "@/components/MathText";

const typeLabels: Record<string, string> = {
  mcq: "MCQ",
  assertion_reason: "Assertion-Reason",
  short_answer: "Short Answer",
  long_answer: "Long Answer",
  numerical: "Numerical",
};

const difficultyColors: Record<string, string> = {
  easy: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
  medium: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
  hard: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400",
};

export default function QuestionsPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const [expanded, setExpanded] = useState<string | null>(null);
  const marked = useBookmarks();

  const subjectId = searchParams.get("subject") ?? "english-core";
  const chapterId = searchParams.get("chapter");
  const typeFilter = searchParams.get("type");
  const difficultyFilter = searchParams.get("difficulty");

  const subjects = getSubjects();
  const subject = getSubject(subjectId);
  const chapters = getChapters(subjectId);
  const questions = getQuestions({
    subjectId,
    chapterId: chapterId ?? undefined,
    type: typeFilter ?? undefined,
    difficulty: difficultyFilter ?? undefined,
  });

  function updateParams(updates: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([key, value]) => {
      if (value) params.set(key, value);
      else params.delete(key);
    });
    router.push(`${pathname}?${params.toString()}`);
  }

  function toggleMark(id: string) {
    toggleBookmark(id);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Question Bank</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Browse and practise questions. Filter by subject, chapter, type and
          difficulty.
        </p>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
          <Filter className="h-4 w-4" />
          Filters
        </div>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
              Subject
            </label>
            <select
              value={subjectId}
              onChange={(e) =>
                updateParams({
                  subject: e.target.value || null,
                  chapter: null,
                })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
            >
              {subjects.map((s) => (
                <option
                  key={s.id}
                  value={s.id}
                  disabled={s.questionCount === 0 && s.id !== subjectId}
                >
                  {s.name}
                  {s.questionCount > 0 ? ` (${s.questionCount})` : " — coming soon"}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
              Chapter
            </label>
            <select
              value={chapterId ?? ""}
              onChange={(e) =>
                updateParams({
                  chapter: e.target.value || null,
                })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="">All chapters</option>
              {chapters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
              Type
            </label>
            <select
              value={typeFilter ?? ""}
              onChange={(e) =>
                updateParams({ type: e.target.value || null })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="">All types</option>
              {Object.entries(typeLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
              Difficulty
            </label>
            <select
              value={difficultyFilter ?? ""}
              onChange={(e) =>
                updateParams({ difficulty: e.target.value || null })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="">All levels</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Showing <span className="font-semibold">{questions.length}</span>{" "}
          question{questions.length === 1 ? "" : "s"}
          {subject ? ` in ${subject.name}` : ""}
        </p>
        <Link
          href={`/tests/create?subject=${subjectId}${
            chapterId ? `&chapter=${chapterId}` : ""
          }`}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          Create Test from filtered set
        </Link>
      </div>

      {questions.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          No questions match the current filters.
        </div>
      ) : (
        <div className="space-y-4">
          {questions.map((question, index) => (
            <div
              key={question.id}
              className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-semibold text-indigo-600 dark:bg-indigo-500/10">
                    {index + 1}
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
                        {subject?.name ?? subjectId}
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-xs font-medium",
                          difficultyColors[question.difficulty]
                        )}
                      >
                        {question.difficulty}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {typeLabels[question.type]}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {question.marks} mark
                      </span>
                    </div>
                    <p className="mt-2 text-[15px] font-medium leading-relaxed text-slate-900 dark:text-slate-100">
                      <MathText text={question.text} />
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => toggleMark(question.id)}
                  title={
                    marked.has(question.id)
                      ? "Remove bookmark"
                      : "Bookmark for revision"
                  }
                  className={cn(
                    "shrink-0 rounded-lg p-2 transition",
                    marked.has(question.id)
                      ? "bg-indigo-100 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400"
                      : "text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300"
                  )}
                >
                  <BookMarked className="h-5 w-5" />
                </button>
              </div>

              {/* Options */}
              {question.options && (
                <div className="mt-4 grid grid-cols-1 gap-2 pl-10 sm:grid-cols-2">
                  {question.options.map((option, i) => (
                    <div
                      key={i}
                      className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 dark:border-slate-700 dark:text-slate-300"
                    >
                      <span className="font-semibold text-slate-400 dark:text-slate-500">
                        {String.fromCharCode(65 + i)}.
                      </span>{" "}
                      <MathText text={option} />
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-3 flex items-center gap-2 pl-10">
                <button
                  onClick={() =>
                    setExpanded(expanded === question.id ? null : question.id)
                  }
                  className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-500/10"
                >
                  {expanded === question.id ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                  {expanded === question.id ? "Hide answer" : "Show answer"}
                </button>
              </div>

              {expanded === question.id && (
                <div className="mt-3 space-y-3 rounded-lg bg-slate-50 p-4 pl-10 dark:bg-slate-800">
                  {question.correctAnswer !== undefined && (
                    <div className="flex items-start gap-2 text-sm">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <div>
                        <span className="font-semibold text-emerald-700">
                          Correct answer:{" "}
                        </span>
                        {question.options ? (
                          <span className="text-slate-700 dark:text-slate-200">
                            {String.fromCharCode(
                              65 + Number(question.correctAnswer)
                            )}{" "}
                            —{" "}
                            {question.options[Number(question.correctAnswer)] ? (
                              <MathText
                                text={question.options[Number(question.correctAnswer)]}
                              />
                            ) : null}
                          </span>
                        ) : (
                          <span className="text-slate-700 dark:text-slate-200">
                            {String(question.correctAnswer)}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                  {question.solution && (
                    <div className="flex items-start gap-2 text-sm">
                      <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                      <div>
                        <span className="font-semibold text-indigo-700">
                          Explanation:{" "}
                        </span>
                        <span className="text-slate-700 dark:text-slate-200">
                          <MathText text={question.solution} />
                        </span>
                      </div>
                    </div>
                  )}
                  {question.source && (
                    <div className="flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      Source: {question.source}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}