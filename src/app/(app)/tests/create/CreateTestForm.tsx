"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ListChecks,
  Timer,
  FileQuestion,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { getSubjects, getChapters, getQuestions } from "@/lib/data";
import {
  saveTest,
  buildQuestionSelection,
  generateTestId,
  MAX_TEST_QUESTIONS,
  type PersistedTest,
} from "@/lib/test-store";

const typeLabels = [
  "mcq",
  "assertion_reason",
  "short_answer",
  "long_answer",
  "numerical",
];

interface Config {
  mcq: number;
  assertion_reason: number;
  short_answer: number;
  long_answer: number;
  numerical: number;
}

export default function CreateTestForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const subjects = getSubjects();

  const [subjectId, setSubjectId] = useState(
    searchParams.get("subject") ?? "english-core"
  );
  const [selectedChapters, setSelectedChapters] = useState<Set<string>>(
    new Set()
  );
  const [difficulty, setDifficulty] = useState("all");
  const [duration, setDuration] = useState(30);
  const [config, setConfig] = useState<Config>({
    mcq: 10,
    assertion_reason: 5,
    short_answer: 3,
    long_answer: 2,
    numerical: 3,
  });
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const chapters = getChapters(subjectId);

  function toggleChapter(id: string) {
    setSelectedChapters((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectAll() {
    setSelectedChapters(new Set(chapters.map((c) => c.id)));
  }

  function changeConfig(type: keyof Config, delta: number) {
    setConfig((prev) => ({
      ...prev,
      [type]: Math.max(0, prev[type] + delta),
    }));
  }

  async function handleCreate() {
    setError(null);

    const filter: {
      subjectId: string;
      chapterId?: string | string[];
      difficulty?: string;
    } = { subjectId };

    if (selectedChapters.size > 0) {
      filter.chapterId = [...selectedChapters];
    }

    const available = getQuestions({
      ...filter,
      subjectId,
      difficulty: difficulty === "all" ? undefined : difficulty,
    });

    if (available.length === 0) {
      setError("No questions match your selection. Adjust filters first.");
      return;
    }

    const selected = buildQuestionSelection(available, config);

    if (selected.length === 0) {
      setError(
        "No questions selected. Increase the count for at least one question type."
      );
      return;
    }

    setCreating(true);
    const questionPool = selected.slice(0, MAX_TEST_QUESTIONS);

    const test: PersistedTest = {
      id: generateTestId(),
      title: `${getSubjects().find((s) => s.id === subjectId)?.name ?? "Subject"} Practice Test`,
      subjectId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      durationMinutes: duration,
      status: "in_progress",
      startedAt: new Date().toISOString(),
      totalMarks: questionPool.reduce((s, q) => s + q.marks, 0),
      score: null,
      questions: questionPool.map((q, i) => ({
        questionId: q.id,
        order: i,
        userAnswer: null,
        isCorrect: null,
        marksAwarded: 0,
      })),
    };

    saveTest(test);
    router.push(`/tests/${test.id}`);
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        href="/subjects"
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </Link>

      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Create a Test</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Select the subject, chapters and question mix to build a practice
          test.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {/* Subject */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <FileQuestion className="h-4 w-4 text-indigo-600" />
            1. Subject
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {subjects.map((subject) => {
              const empty = subject.questionCount === 0;
              const selected = subjectId === subject.id;
              return (
                <button
                  key={subject.id}
                  onClick={() => {
                    if (empty) return;
                    setSubjectId(subject.id);
                    setSelectedChapters(new Set());
                  }}
                  disabled={empty}
                  title={
                    empty
                      ? "No questions available for this subject yet."
                      : undefined
                  }
                  className={`rounded-lg border px-3 py-2 text-left text-sm transition ${
                    selected
                      ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-400"
                      : empty
                        ? "cursor-not-allowed border-slate-200 text-slate-400 opacity-60 dark:border-slate-700 dark:text-slate-500"
                        : "border-slate-200 text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:text-slate-300 dark:hover:border-slate-600"
                  }`}
                >
                  <span className="font-medium">{subject.name}</span>
                  <span className="block text-xs text-slate-400 dark:text-slate-500">
                    {subject.questionCount > 0
                      ? `${subject.questionCount} questions`
                      : "Coming soon"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Chapters */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <ListChecks className="h-4 w-4 text-indigo-600" />
              2. Chapters{" "}
              {selectedChapters.size > 0 && (
                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
                  {selectedChapters.size} selected
                </span>
              )}
            </h2>
            <button
              onClick={selectAll}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-500"
            >
              Select all
            </button>
          </div>

          {chapters.length === 0 ? (
            <p className="mt-3 rounded-lg bg-slate-50 p-4 text-sm text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              No chapters seeded for this subject yet. Choose a different
              subject.
            </p>
          ) : (
            <div className="mt-3 max-h-64 grid grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2">
              {chapters.map((chapter) => (
                <label
                  key={chapter.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition ${
                    selectedChapters.has(chapter.id)
                      ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-500/10"
                      : "border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedChapters.has(chapter.id)}
                    onChange={() => toggleChapter(chapter.id)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-600 dark:bg-slate-700"
                  />
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {chapter.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {chapter.questionCount} questions
                    </p>
                  </div>
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Question mix */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <FileQuestion className="h-4 w-4 text-indigo-600" />
            3. Question Mix
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Questions are sampled randomly. A test can include up to{" "}
            {MAX_TEST_QUESTIONS} questions.
          </p>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {typeLabels.map((type) => (
              <div
                key={type}
                className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3 dark:border-slate-700"
              >
                <span className="text-sm font-medium capitalize text-slate-700 dark:text-slate-200">
                  {type.replace("_", " ")}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => changeConfig(type as keyof Config, -1)}
                    className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 text-slate-600 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    −
                  </button>
                  <span className="w-8 text-center text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {config[type as keyof Config]}
                  </span>
                  <button
                    onClick={() => changeConfig(type as keyof Config, 1)}
                    className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 text-slate-600 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Difficulty & duration */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              4. Difficulty
            </h2>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {["all", "easy", "medium", "hard"].map((d) => (
                <button
                  key={d}
                  onClick={() => setDifficulty(d)}
                  className={`rounded-lg border px-3 py-2 text-sm capitalize transition ${
                    difficulty === d
                      ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-400"
                      : "border-slate-200 text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:text-slate-300 dark:hover:border-slate-600"
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <Timer className="h-4 w-4 text-indigo-600" />
              5. Duration
            </h2>
            <div className="mt-3 flex items-center gap-3">
              <select
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
              >
                {[15, 30, 45, 60, 90, 120].map((d) => (
                  <option key={d} value={d}>
                    {d} minutes
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {error && (
          <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-400">
            {error}
          </div>
        )}

        <button
          onClick={handleCreate}
          disabled={creating}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-base font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {creating ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              Building test...
            </>
          ) : (
            <>
              <CheckCircle2 className="h-5 w-5" />
              Start Test
            </>
          )}
        </button>
      </div>
    </div>
  );
}