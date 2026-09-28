"use client";

import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  MinusCircle,
  HelpCircle,
  Target,
  TrendingUp,
  RefreshCcw,
  Share2,
  Check,
} from "lucide-react";
import { getQuestionById } from "@/lib/data";
import { useAllTests, retakeTest } from "@/lib/test-store";
import { getDemoTest, DEMO_TEST_ID } from "@/lib/demo-test";
import { sharedTestUrl } from "@/lib/share";
import { cn } from "@/lib/utils";
import { useMounted } from "@/lib/use-mounted";
import MathText from "@/components/MathText";

export default function ResultsPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const mounted = useMounted();
  const [copied, setCopied] = useState(false);
  const idStr = String(id);
  const allTests = useAllTests();
  const test =
    idStr === DEMO_TEST_ID
      ? getDemoTest()
      : allTests.find((t) => t.id === idStr);

  async function shareResults() {
    try {
      await navigator.clipboard.writeText(sharedTestUrl(test!));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard failures
    }
  }

  if (!mounted) {
    return (
      <div className="py-20 text-center text-sm text-slate-500 dark:text-slate-400">
        Loading your results…
      </div>
    );
  }

  if (!test) {
    return (
      <div className="py-20 text-center text-sm text-slate-600 dark:text-slate-400">
        Result not found.{" "}
        <Link href="/tests/create" className="text-indigo-600">
          Create a new test
        </Link>
      </div>
    );
  }

  const answered = test.questions.filter((tq) => tq.userAnswer !== null);
  const correct = test.questions.filter((tq) => tq.isCorrect === true);
  const wrong = test.questions.filter((tq) => tq.isCorrect === false);
  const skipped = test.questions.filter((tq) => tq.userAnswer === null);
  const totalPossible = test.totalMarks;
  const score = test.score ?? 0;
  const maxMarks = test.questions.reduce(
    (s, tq) => s + (getQuestionById(tq.questionId)?.marks ?? 0),
    0
  );
  const percentage =
    maxMarks > 0 ? Math.round((score / maxMarks) * 100) : 0;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        href="/tests"
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
      >
        <ArrowLeft className="h-4 w-4" />
        My Tests
      </Link>

      {/* Score summary */}
      <div className="rounded-2xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-between">
          <div className="text-center sm:text-left">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              {test.title}
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Completed{" "}
                {test.completedAt
                  ? new Date(test.completedAt).toISOString().slice(0, 16).replace("T", " ")
                  : ""}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3 sm:justify-start">
              <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                Total questions: {test.questions.length}
              </span>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                Auto-graded marks: {score} / {totalPossible}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <div
              className={cn(
                "flex h-28 w-28 flex-col items-center justify-center rounded-full border-4",
                percentage >= 60
                  ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10"
                  : percentage >= 40
                    ? "border-amber-500 bg-amber-50 dark:bg-amber-500/10"
                    : "border-rose-500 bg-rose-50 dark:bg-rose-500/10"
              )}
            >
              <span className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {percentage}%
              </span>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                auto-graded score
              </span>
            </div>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatCard
            icon={<CheckCircle2 className="h-5 w-5 text-emerald-600" />}
            label="Answered"
            value={answered.length}
            sub="questions"
          />
          <StatCard
            icon={<CheckCircle2 className="h-5 w-5 text-emerald-600" />}
            label="Correct (auto)"
            value={correct.length}
            sub="MCQs / A-R"
          />
          <StatCard
            icon={<XCircle className="h-5 w-5 text-rose-600" />}
            label="Wrong"
            value={wrong.length}
            sub="auto-graded"
          />
          <StatCard
            icon={<MinusCircle className="h-5 w-5 text-slate-400 dark:text-slate-500" />}
            label="Skipped"
            value={skipped.length}
            sub="questions"
          />
        </div>
      </div>

      {/* Question review */}
      <div className="rounded-2xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900 dark:text-slate-100">
          <Target className="h-5 w-5 text-indigo-600" />
          Detailed Review
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          For MCQ and Assertion-Reason questions, the answer is auto-graded. For
          short and long answers, compare your response with the model answer.
        </p>

        <div className="mt-6 space-y-5">
          {test.questions.map((tq, index) => {
            const q = getQuestionById(tq.questionId);
            if (!q) return null;
            return (
              <div
                key={tq.questionId}
                className="rounded-xl border border-slate-200 p-5 dark:border-slate-800"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {index + 1}
                    </span>
                    <div>
                      <p className="font-medium text-slate-900 dark:text-slate-100">
                      <MathText text={q.text} />
                    </p>
                    <p className="mt-1 text-xs capitalize text-slate-500 dark:text-slate-400">
                        {q.type.replace("_", " ")} · {q.marks} mark
                        {q.marks > 1 ? "s" : ""}
                      </p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      "flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold",
                      tq.isCorrect === true
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
                        : tq.isCorrect === false
                          ? "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400"
                          : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                    )}
                  >
                    {tq.isCorrect === true ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : tq.isCorrect === false ? (
                      <XCircle className="h-4 w-4" />
                    ) : (
                      <MinusCircle className="h-4 w-4" />
                    )}
                    {tq.isCorrect === true
                      ? `+${q.marks}`
                      : tq.isCorrect === false
                        ? "0"
                        : "Not graded"}
                  </span>
                </div>

                {(q.options || tq.userAnswer !== null) && (
                  <div className="mt-4 grid grid-cols-1 gap-4 pl-10 sm:grid-cols-2">
                    {tq.userAnswer !== null && (
                      <div
                        className={cn(
                          "rounded-lg border px-4 py-3 text-sm",
                          tq.isCorrect === true
                            ? "border-emerald-200 bg-emerald-50 dark:border-emerald-500/40 dark:bg-emerald-500/10"
                            : tq.isCorrect === false
                              ? "border-rose-200 bg-rose-50 dark:border-rose-500/40 dark:bg-rose-500/10"
                              : "border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800"
                        )}
                      >
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                          Your answer
                        </p>
                        {q.options ? (
                          <p className="mt-1 text-slate-700 dark:text-slate-200">
                            {String.fromCharCode(
                              65 + Number(tq.userAnswer)
                            )}{" "}
                            —{" "}
                            {q.options[Number(tq.userAnswer)] ? (
                              <MathText text={q.options[Number(tq.userAnswer)]} />
                            ) : (
                              "—"
                            )}
                          </p>
                        ) : (
                          <p className="mt-1 whitespace-pre-wrap text-slate-700 dark:text-slate-200">
                            {String(tq.userAnswer)}
                          </p>
                        )}
                      </div>
                    )}
                    <div
                      className={cn(
                        "rounded-lg border px-4 py-3 text-sm",
                        tq.isCorrect === false
                          ? "border-emerald-200 bg-emerald-50 dark:border-emerald-500/40 dark:bg-emerald-500/10"
                          : "border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800"
                      )}
                    >
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Model answer
                      </p>
                      {q.options ? (
                        q.correctAnswer !== undefined &&
                        q.correctAnswer !== "" ? (
                          <p className="mt-1 text-slate-700 dark:text-slate-200">
                            {String.fromCharCode(
                              65 + Number(q.correctAnswer)
                            )}{" "}
                            —{" "}
                            {q.options[Number(q.correctAnswer)] ? (
                              <MathText text={q.options[Number(q.correctAnswer)]} />
                            ) : (
                              "—"
                            )}
                          </p>
                        ) : (
                          <p className="mt-1 whitespace-pre-wrap text-slate-700 dark:text-slate-200">
                            {q.options.map((opt, i) => (
                              <span key={i} className="block">
                                {String.fromCharCode(65 + i)} —{" "}
                                <MathText text={opt} />
                              </span>
                            ))}
                          </p>
                        )
                      ) : (
                        <p className="mt-1 whitespace-pre-wrap text-slate-700 dark:text-slate-200">
                          {q.solution ? <MathText text={q.solution} /> : null}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {q.solution && (
                  <div className="mt-4 flex items-start gap-2 rounded-lg bg-indigo-50 p-4 pl-10 text-sm dark:bg-indigo-500/10">
                    <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                    <div>
                      <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                        Explanation:{" "}
                      </span>
                      <span className="text-slate-700 dark:text-slate-200">
                        {q.solution ? <MathText text={q.solution} /> : null}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
        <button
          onClick={shareResults}
          className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-white px-6 py-3 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50 dark:border-emerald-500/40 dark:bg-slate-900 dark:text-emerald-400 dark:hover:bg-emerald-500/10"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4" />
              Link copied!
            </>
          ) : (
            <>
              <Share2 className="h-4 w-4" />
              Share Results
            </>
          )}
        </button>
        <button
          onClick={() => {
            retakeTest(idStr);
            router.push(`/tests/${idStr}`);
          }}
          className="flex items-center gap-2 rounded-lg border border-indigo-200 bg-white px-6 py-3 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50 dark:border-indigo-500/40 dark:bg-slate-900 dark:text-indigo-400 dark:hover:bg-indigo-500/10"
        >
          <RefreshCcw className="h-4 w-4" />
          Retake This Test
        </button>
        <Link
          href="/tests/create"
          className="flex items-center gap-2 rounded-lg bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          <TrendingUp className="h-4 w-4" />
          Take Another Test
        </Link>
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  sub: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center gap-2">{icon}</div>
      <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">{value}</p>
      <p className="text-xs font-medium text-slate-600 dark:text-slate-300">{label}</p>
      <p className="text-xs text-slate-400 dark:text-slate-500">{sub}</p>
    </div>
  );
}