"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Clock,
  HelpCircle,
  MinusCircle,
  XCircle,
} from "lucide-react";
import { computeSharedStats } from "@/lib/share";
import type { SharedTest, SharedQuestion } from "@/lib/share";
import { cn } from "@/lib/utils";
import MathText from "@/components/MathText";

const TYPE_LABEL: Record<string, string> = {
  mcq: "MCQ",
  assertion_reason: "Assertion-Reason",
  short_answer: "Short Answer",
  long_answer: "Long Answer",
  numerical: "Numerical",
};

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}m ${s}s`;
}

function ScoreRing({
  percentage,
  score,
  maxMarks,
}: {
  percentage: number;
  score: number;
  maxMarks: number;
}) {
  const r = 60;
  const c = 2 * Math.PI * r;
  const dash = (percentage / 100) * c;
  return (
    <div className="relative h-40 w-40">
      <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
        <circle
          cx="70"
          cy="70"
          r={r}
          fill="none"
          strokeWidth="12"
          className="stroke-slate-200 dark:stroke-slate-700"
        />
        <circle
          cx="70"
          cy="70"
          r={r}
          fill="none"
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${c}`}
          className={cn(
            "transition-all duration-700",
            percentage >= 60
              ? "stroke-emerald-500"
              : percentage >= 35
                ? "stroke-amber-500"
                : "stroke-rose-500"
          )}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-extrabold text-slate-900 dark:text-slate-100">
          {percentage}%
        </span>
        <span className="text-xs text-slate-500">
          {score}/{maxMarks} marks
        </span>
      </div>
    </div>
  );
}

export default function ShareViewer({
  shared,
}: {
  shared: SharedTest | null;
}) {
  const [copied, setCopied] = useState(false);

  if (!shared) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 dark:bg-slate-950">
        <HelpCircle className="h-12 w-12 text-slate-300" />
        <h1 className="mt-4 text-xl font-bold text-slate-900 dark:text-slate-100">
          Invalid or corrupted share link
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          This link doesn&apos;t contain a readable test result. Try asking for
          a fresh copy of the link.
        </p>
        <Link
          href="/"
          className="mt-6 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Go to CBSE Prep
        </Link>
      </div>
    );
  }

  const stats = computeSharedStats(shared);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10 dark:bg-slate-950">
      <div className="mx-auto max-w-3xl space-y-6 px-4">
        {/* Brand bar */}
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-2 text-slate-900 dark:text-slate-100"
          >
            <BookOpen className="h-7 w-7 text-indigo-600" />
            <span className="text-lg font-bold">CBSE Prep</span>
          </Link>
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
            Shared Result
          </span>
        </div>

        {/* Summary */}
        <div className="rounded-2xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-between">
            <div className="text-center sm:text-left">
              <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {shared.title}
              </h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {shared.subjectName} · Completed{" "}
                {shared.completedAt
                  ? new Date(shared.completedAt)
                      .toISOString()
                      .slice(0, 16)
                      .replace("T", " ")
                  : "—"}
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3 sm:justify-start">
                <span className="flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  <Clock className="h-3.5 w-3.5" />
                  {formatTime(stats.timeTakenSeconds)}
                </span>
                <span className="flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
                  <Award className="h-3.5 w-3.5" />
                  {stats.correct} correct
                </span>
              </div>
            </div>
            <ScoreRing
              percentage={stats.percentage}
              score={stats.score}
              maxMarks={stats.maxMarks}
            />
          </div>

          {/* Stats grid */}
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200 p-4 text-center dark:border-slate-700">
              <CheckCircle2 className="mx-auto h-5 w-5 text-emerald-500" />
              <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">
                {stats.correct}
              </p>
              <p className="text-xs text-slate-500">Correct</p>
            </div>
            <div className="rounded-xl border border-slate-200 p-4 text-center dark:border-slate-700">
              <XCircle className="mx-auto h-5 w-5 text-rose-500" />
              <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">
                {stats.wrong}
              </p>
              <p className="text-xs text-slate-500">Wrong</p>
            </div>
            <div className="rounded-xl border border-slate-200 p-4 text-center dark:border-slate-700">
              <MinusCircle className="mx-auto h-5 w-5 text-slate-400" />
              <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">
                {stats.skipped}
              </p>
              <p className="text-xs text-slate-500">Skipped</p>
            </div>
            <div className="rounded-xl border border-slate-200 p-4 text-center dark:border-slate-700">
              <Award className="mx-auto h-5 w-5 text-indigo-500" />
              <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">
                {stats.total}
              </p>
              <p className="text-xs text-slate-500">
                {stats.total} Questions
              </p>
            </div>
          </div>

          {/* Chapter accuracy */}
          {stats.chapterAccuracy.length > 0 && (
            <div className="mt-6">
              <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Chapter-wise accuracy
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {stats.chapterAccuracy.map((c) => (
                  <span
                    key={c.name}
                    className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                  >
                    {c.name}:{" "}
                    {c.total > 0
                      ? Math.round((c.correct / c.total) * 100)
                      : 0}
                    % ({c.correct}/{c.total})
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Share button */}
        <div className="flex justify-center">
          <button
            onClick={copyLink}
            className="flex items-center gap-2 rounded-lg border border-indigo-200 bg-white px-5 py-2.5 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50 dark:border-indigo-500/30 dark:bg-slate-900 dark:text-indigo-300 dark:hover:bg-indigo-500/10"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-500" />
                Link copied!
              </>
            ) : (
              <>
                <ClipboardCopy className="h-4 w-4" />
                Copy share link
              </>
            )}
          </button>
        </div>

        {/* Question review */}
        <div className="space-y-4">
          {shared.questions.map((q, i) => (
            <ReviewCard key={q.questionId} q={q} index={i} />
          ))}
        </div>

        <p className="pb-6 text-center text-sm text-slate-500 dark:text-slate-400">
          Practice board-pattern questions at{" "}
          <Link href="/" className="font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400">
            CBSE Prep
          </Link>
        </p>
      </div>
    </div>
  );
}

function ReviewCard({ q, index }: { q: SharedQuestion; index: number }) {
  const correct =
    q.isCorrect === true ? "correct" : q.isCorrect === false ? "wrong" : "skipped";

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between gap-4">
        <span className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            Q{index + 1}.
          </span>
          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-medium text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
            {TYPE_LABEL[q.type] ?? q.type}
          </span>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 dark:bg-slate-800">
            {q.difficulty}
          </span>
          <span className="text-xs">{q.chapterName}</span>
        </span>
        <span
          className={cn(
            "flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
            correct === "correct" &&
              "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
            correct === "wrong" &&
              "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300",
            correct === "skipped" &&
              "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
          )}
        >
          {correct === "correct" && <CheckCircle2 className="h-3.5 w-3.5" />}
          {correct === "wrong" && <XCircle className="h-3.5 w-3.5" />}
          {correct === "skipped" && <MinusCircle className="h-3.5 w-3.5" />}
          {correct === "correct"
            ? `Correct · +${q.marksAwarded}`
            : correct === "wrong"
              ? "Wrong"
              : "Skipped"}
        </span>
      </div>

      <p className="mt-4 text-base font-medium leading-relaxed text-slate-900 dark:text-slate-100">
        <MathText text={q.text} />
      </p>

      {q.options && (
        <div className="mt-4 grid gap-2">
          {q.options.map((opt, i) => {
            const optNum = String(i);
            const isUser = q.userAnswer === optNum;
            const isCorrectOpt = q.correctAnswer !== undefined && String(q.correctAnswer) === optNum;
            return (
              <div
                key={i}
                className={cn(
                  "flex items-start gap-3 rounded-lg border px-3 py-2 text-sm",
                  isCorrectOpt
                    ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-200"
                    : isUser
                      ? "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-200"
                      : "border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                )}
              >
                <span className="shrink-0 font-bold">
                  {String.fromCharCode(65 + i)}
                </span>
                <span>
                  <MathText text={opt} />
                </span>
              </div>
            );
          })}
        </div>
      )}

      {!q.options && q.userAnswer !== null && q.userAnswer !== "" && (
        <div className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-700 dark:bg-slate-800 dark:text-slate-200">
          <p className="font-medium text-slate-500 dark:text-slate-400">Your answer</p>
          <p className="mt-1 whitespace-pre-wrap">{q.userAnswer}</p>
        </div>
      )}

      {q.solution && (
        <div className="mt-4 rounded-lg border border-indigo-100 bg-indigo-50/60 p-3 text-sm text-slate-700 dark:border-indigo-500/20 dark:bg-indigo-500/5 dark:text-slate-200">
          <p className="font-medium text-indigo-700 dark:text-indigo-300">Model answer</p>
          <p className="mt-1 whitespace-pre-wrap">
          <MathText text={q.solution} />
        </p>
        </div>
      )}
    </div>
  );
}