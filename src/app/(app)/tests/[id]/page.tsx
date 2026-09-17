"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Clock,
  CheckCircle2,
  Circle,
  MinusCircle,
  Flag,
  ChevronLeft,
  ChevronRight,
  Loader2,
  RefreshCcw,
  ClipboardList,
  FileQuestion,
  Timer,
  Lightbulb,
  AlertTriangle,
  X,
} from "lucide-react";
import { getQuestionById, getSubject } from "@/lib/data";
import {
  useAllTests,
  saveTest,
  gradeAnswer,
  retakeTest,
  completeInProgressTest,
} from "@/lib/test-store";
import { getDemoTest, DEMO_TEST_ID } from "@/lib/demo-test";
import { cn } from "@/lib/utils";
import { useMounted } from "@/lib/use-mounted";
import MathText from "@/components/MathText";

export default function TestTakingPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const mounted = useMounted();
  const [, forceRender] = useState(0);
  const timerRef = useRef<number | null>(null);

  const allTests = useAllTests();

  const loadTest = () =>
    String(id) === DEMO_TEST_ID
      ? getDemoTest()
      : allTests.find((t) => t.id === String(id));

  const test = loadTest();
  const questions = (test?.questions ?? []).map((tq) =>
    getQuestionById(tq.questionId)
  );

  const [current, setCurrent] = useState(0);
  const [timeLeft, setTimeLeft] = useState(
    (test?.durationMinutes ?? 30) * 60
  );
  const [started, setStarted] = useState(false);
  const [endOpen, setEndOpen] = useState(false);
  const submittedRef = useRef(false);

  const completeTest = useCallback(() => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    const completed = completeInProgressTest(String(id));
    if (!completed) {
      submittedRef.current = false;
      return;
    }
    forceRender((n) => n + 1);
    router.push(`/results/${completed.id}`);
  }, [id, router]);

  useEffect(() => {
    if (test?.status !== "in_progress" || !started) return;
    timerRef.current = window.setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [test?.id, test?.status, started]);

  useEffect(() => {
    if (timeLeft !== 0 || test?.status !== "in_progress" || !started) return;
    const t = window.setTimeout(completeTest, 0);
    return () => window.clearTimeout(t);
  }, [timeLeft, test?.id, test?.status, started, completeTest]);

  // Warn before closing/refreshing the tab while the test is in session.
  useEffect(() => {
    if (test?.status !== "in_progress" || !started) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [test?.id, test?.status, started]);

  if (!mounted) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-slate-500 dark:text-slate-400">
        Loading your test…
      </div>
    );
  }

  if (!test || test.status !== "in_progress") {
    if (test?.status === "completed") {
      return (
        <div className="mx-auto max-w-md space-y-4 py-20 text-center">
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            This test is already completed
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            You can review the results or retake the same test from scratch.
          </p>
          <div className="flex flex-col items-center gap-3">
            <Link
              href={`/results/${test.id}`}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              View results
            </Link>
            <button
              onClick={retake}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RefreshCcw className="h-4 w-4" />
              Retake this test
            </button>
          </div>
        </div>
      );
    }
    return (
      <div className="py-20 text-center text-sm text-slate-600 dark:text-slate-400">
        Test not found.{" "}
        <Link href="/tests/create" className="text-indigo-600">
          Create a new test
        </Link>
      </div>
    );
  }

  const question = questions[current];
  const testQuestion = test.questions[current];

  function answer(optionIndex: string) {
    if (!question || !test) return;
    const graded = gradeAnswer(question, optionIndex);
    const updated = {
      ...test,
      questions: test.questions.map((tq) =>
        tq.questionId === question.id
          ? {
              ...tq,
              userAnswer: optionIndex,
              isCorrect: graded.isCorrect,
              marksAwarded: graded.marksAwarded,
            }
          : tq
      ),
    };
    saveTest(updated);
    forceRender((n) => n + 1);
  }

  function retake() {
    submittedRef.current = false;
    retakeTest(String(id));
    forceRender((n) => n + 1);
  }

  function takeTest() {
    if (!test || test.status !== "in_progress") return;
    const updated = {
      ...test,
      startedAt: new Date().toISOString(),
    };
    saveTest(updated);
    setStarted(true);
    forceRender((n) => n + 1);
  }

  function submitExam() {
    if (submittedRef.current) return;
    submittedRef.current = true;
    const completed = completeInProgressTest(String(id));
    if (!completed) {
      submittedRef.current = false;
      return;
    }
    if (timerRef.current) window.clearInterval(timerRef.current);
    setEndOpen(false);
    forceRender((n) => n + 1);
    router.push(`/results/${completed.id}`);
  }

  function answerText() {
    if (!question) return "";
    if (question.options) {
      const idx = Number(testQuestion.userAnswer);
      if (testQuestion.userAnswer === null) return "";
      return question.options[idx] ?? "";
    }
    return (testQuestion.userAnswer ?? "").toString();
  }

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  return (
    <div className="flex min-h-screen flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-3">
          <div>
            <h1 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {test.title}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Question {current + 1} of {test.questions.length}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div
              className={cn(
                "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold",
                timeLeft < 60
                  ? "bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400"
                  : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
              )}
            >
              <Clock className="h-4 w-4" />
              {minutes}:{seconds.toString().padStart(2, "0")}
            </div>
            <button
              onClick={() => setEndOpen(true)}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              End Test
            </button>
          </div>
        </div>
      </header>

      {/* Progress */}
      <div className="mx-auto w-full max-w-5xl px-6 pt-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-2 flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
            <Flag className="h-3.5 w-3.5" />
            Palette:
          </span>
          <span className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> Answered
          </span>
          <span className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
            <Circle className="h-3.5 w-3.5 text-slate-300 dark:text-slate-600" /> Unanswered
          </span>
        </div>
        <div className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(34px,1fr))] gap-1.5">
          {test.questions.map((tq, i) => (
            <button
              key={tq.questionId}
              onClick={() => setCurrent(i)}
              className={cn(
                "flex h-9 items-center justify-center rounded-lg border text-xs font-semibold transition",
                i === current
                  ? "border-indigo-500 bg-indigo-600 text-white"
                  : tq.userAnswer !== null
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-400"
                    : "border-slate-200 bg-white text-slate-500 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:border-slate-600"
              )}
            >
              {i + 1}
            </button>
          ))}
        </div>
      </div>

      {/* Question */}
      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold capitalize text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400">
              {question?.type.replace("_", " ") ?? ""}
            </span>
            <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 dark:bg-amber-500/10 dark:text-amber-400">
              {question?.marks} mark{question && question.marks > 1 ? "s" : ""}
            </span>
          </div>

          <p className="mt-5 text-lg font-medium leading-relaxed whitespace-pre-wrap text-slate-900 dark:text-slate-100">
            {question?.text ? <MathText text={question.text} /> : null}
          </p>

          {question?.options && (
            <div className="mt-6 space-y-3">
              {question.options.map((option, i) => {
                const optIndex = String(i);
                const isSelected = testQuestion.userAnswer === optIndex;
                return (
                  <button
                    key={i}
                    onClick={() => answer(optIndex)}
                    className={cn(
                      "flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left transition",
                      isSelected
                        ? "border-indigo-500 bg-indigo-50 text-indigo-900 dark:bg-indigo-500/10 dark:text-indigo-100"
                        : "border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-800"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                        isSelected
                          ? "bg-indigo-600 text-white"
                          : "bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300"
                      )}
                    >
                      {String.fromCharCode(65 + i)}
                    </span>
                    <MathText text={option} />
                  </button>
                );
              })}
            </div>
          )}

          {!question?.options && (
            <div className="mt-6">
              <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Your answer
              </label>
              <textarea
                rows={5}
                value={answerText()}
                onChange={(e) => {
                  const updated = {
                    ...test,
                    questions: test.questions.map((tq) =>
                      tq.questionId === question!.id
                        ? { ...tq, userAnswer: e.target.value }
                        : tq
                    ),
                  };
                  saveTest(updated);
                  forceRender((n) => n + 1);
                }}
                placeholder="Type your answer here. For MCQs and assertion-reason questions, select the correct option."
                className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
              />
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Your answer is saved automatically. You can review the model
                answer after submitting.
              </p>
            </div>
          )}

          <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-6 dark:border-slate-800">
            <button
              onClick={() => setCurrent((c) => Math.max(0, c - 1))}
              disabled={current === 0}
              className="flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </button>

            <div className="flex items-center gap-2">
              {testQuestion.userAnswer === null ? (
                <span className="flex items-center gap-1 text-xs text-slate-400 dark:text-slate-500">
                  <MinusCircle className="h-4 w-4" />
                  Not answered
                </span>
              ) : (
                <span className="flex items-center gap-1 text-xs text-emerald-600">
                  <CheckCircle2 className="h-4 w-4" />
                  Answered
                </span>
              )}
            </div>

            {current < test.questions.length - 1 ? (
              <button
                onClick={() => setCurrent((c) => c + 1)}
                className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                onClick={submitExam}
                className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
              >
                <Loader2 className="h-4 w-4" />
                Finish
              </button>
            )}
          </div>
        </div>
      </main>

      {/* Pre-test instructions */}
      {!started && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-y-auto rounded-2xl bg-white shadow-xl dark:bg-slate-900">
            <div className="flex items-start justify-between border-b border-slate-100 p-6 dark:border-slate-800">
              <div className="flex items-start gap-3">
                <div className="rounded-lg bg-indigo-50 p-2.5 dark:bg-indigo-500/10">
                  <ClipboardList className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    Test Instructions
                  </h2>
                  <p className="mt-0.5 text-sm font-medium text-indigo-700 dark:text-indigo-300">
                    {getSubject(test.subjectId)?.name ?? ""} · {test.title}
                  </p>
                </div>
              </div>
              <Link
                href="/tests"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </Link>
            </div>

            <div className="flex-1 space-y-5 p-6">
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-lg bg-slate-50 p-3 text-center dark:bg-slate-800">
                  <FileQuestion className="mx-auto h-5 w-5 text-indigo-600" />
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Questions
                  </p>
                  <p className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    {test.questions.length}
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 p-3 text-center dark:bg-slate-800">
                  <Timer className="mx-auto h-5 w-5 text-indigo-600" />
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Duration
                  </p>
                  <p className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    {test.durationMinutes} min
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 p-3 text-center dark:bg-slate-800">
                  <ClipboardList className="mx-auto h-5 w-5 text-indigo-600" />
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Total marks
                  </p>
                  <p className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    {test.totalMarks}
                  </p>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Instructions
                </h3>
                <ul className="mt-2 space-y-2">
                  {[
                    "MCQs and assertion-reason questions have a single correct option — select one.",
                    "Short and long answers are typed below the question and saved automatically. They are reviewed against the model answer after submission.",
                    "Use the number palette at the top to jump between questions and track what you have answered.",
                    "Keep an eye on the timer — your test auto-submits when time runs out.",
                    "Use the End Test button anytime to submit your answers and immediately view your results.",
                  ].map((point) => (
                    <li
                      key={point}
                      className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                      {point}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-lg bg-amber-50 p-4 dark:bg-amber-500/10">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-amber-800 dark:text-amber-300">
                  <Lightbulb className="h-4 w-4" />
                  Suggestions
                </h3>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-amber-800/90 dark:text-amber-200/80">
                  <li>Attempt easier questions first, then spend time on subjective ones.</li>
                  <li>For long answers, write structured, to-the-point responses.</li>
                  <li>You can write short and long answers in your notebook too, then compare them with the model answers after submitting.</li>
                  <li>Make sure no question is left unanswered before ending the test.</li>
                </ul>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-100 p-6 dark:border-slate-800">
              <Link
                href="/tests"
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Not now
              </Link>
              <button
                onClick={takeTest}
                className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                Take Test
              </button>
            </div>
          </div>
        </div>
      )}

      {/* End test confirmation */}
      {endOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-900">
            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-amber-50 p-2.5 dark:bg-amber-500/10">
                <AlertTriangle className="h-6 w-6 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  End your test?
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  You have answered{" "}
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {test.questions.filter(
                      (tq) => tq.userAnswer !== null && tq.userAnswer !== ""
                    ).length}
                  </span>{" "}
                  of {test.questions.length} questions. Ending will submit your
                  answers and take you to your results.
                </p>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setEndOpen(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Keep Taking Test
              </button>
              <button
                onClick={submitExam}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
              >
                End Test &amp; Submit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}