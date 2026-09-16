"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Target,
  TrendingUp,
  Flame,
  BookOpen,
  PieChart,
  CheckCircle2,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart as RePieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getAllTests } from "@/lib/test-store";
import { getQuestionById } from "@/lib/data";
import { getSubject } from "@/lib/data";
import { getChapter } from "@/lib/data";
import { useMounted } from "@/lib/use-mounted";

export default function AnalyticsPage() {
  const mounted = useMounted();
  const [view, setView] = useState<"overview" | "chapters">("overview");
  const tests = getAllTests().filter((t) => t.status === "completed");

  const stats = useMemo(() => {
    if (tests.length === 0) return null;

    const subjectAccuracy: Record<string, { name: string; correct: number; total: number }> =
      {};
    const chapterAccuracy: Record<string, { chapterId: string; name: string; correct: number; total: number }> =
      {};
    const overTime = [...tests].reverse().map((t) => {
      const maxPossible = t.questions.reduce(
        (s, tq) => s + (getQuestionById(tq.questionId)?.marks ?? 0),
        0
      );
      const pct =
        maxPossible > 0 && t.score !== null
          ? Math.round((t.score / maxPossible) * 100)
          : 0;
      return {
        name: new Date(t.startedAt).toISOString().slice(5, 10),
        score: pct,
      };
    });

    let totalCorrect = 0;
    let totalAnswered = 0;

    for (const t of tests) {
      for (const tq of t.questions) {
        const q = getQuestionById(tq.questionId);
        if (!q) continue;

        const subjId = q.subjectId;
        const sbj = subjectAccuracy[subjId] ?? {
          name: getSubject(subjId)?.name ?? subjId,
          correct: 0,
          total: 0,
        };
        if (tq.isCorrect !== null) {
          sbj.total += 1;
          totalAnswered += 1;
          if (tq.isCorrect) {
            sbj.correct += 1;
            totalCorrect += 1;
          }
        }
        subjectAccuracy[subjId] = sbj;

        const ch = chapterAccuracy[q.chapterId] ?? {
          chapterId: q.chapterId,
          name:
            getChapter(q.subjectId, q.chapterId)?.name ?? q.chapterId,
          correct: 0,
          total: 0,
        };
        if (tq.isCorrect !== null) {
          ch.total += 1;
          if (tq.isCorrect) ch.correct += 1;
        }
        chapterAccuracy[q.chapterId] = ch;
      }
    }

    const subjectPct = Object.values(subjectAccuracy).map((s) => ({
      name: s.name,
      accuracy: s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0,
    }));
    const chapterPct = Object.values(chapterAccuracy)
      .map((c) => ({
        name: c.name.length > 18 ? c.name.slice(0, 18) + "…" : c.name,
        accuracy: c.total > 0 ? Math.round((c.correct / c.total) * 100) : 0,
        total: c.total,
      }))
      .filter((c) => c.total > 0)
      .sort((a, b) => a.accuracy - b.accuracy);

    return {
      subjectPct,
      chapterPct,
      overTime,
      totalCorrect,
      totalAnswered,
      overallAccuracy:
        totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0,
      testsCompleted: tests.length,
      streak: 0,
    };
  }, [tests]);

  if (!mounted) {
    return (
      <div className="py-20 text-center text-sm text-slate-500 dark:text-slate-400">
        Loading your analytics…
      </div>
    );
  }

  if (!stats || stats.testsCompleted === 0) {
    return (
      <div className="mx-auto max-w-md py-20 text-center">
        <BarChart3 className="mx-auto h-12 w-12 text-slate-300 dark:text-slate-600" />
        <h1 className="mt-4 text-xl font-bold text-slate-900 dark:text-slate-100">
          No analytics yet
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Complete at least one test to see your performance analytics.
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

  const pieData = [
    { name: "Correct", value: stats.totalCorrect },
    {
      name: "Incorrect",
      value: stats.totalAnswered - stats.totalCorrect,
    },
  ];
  const PIE_COLORS = ["#10b981", "#f43f5e"];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Analytics</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Track your progress, identify weak areas and improve.
          </p>
        </div>
        <div className="flex rounded-lg border border-slate-300 bg-white p-1 dark:border-slate-700 dark:bg-slate-900">
          <button
            onClick={() => setView("overview")}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
              view === "overview"
                ? "bg-indigo-600 text-white"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setView("chapters")}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
              view === "chapters"
                ? "bg-indigo-600 text-white"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
            }`}
          >
            Chapters
          </button>
        </div>
      </div>

      {/* Top stats */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-indigo-50 p-2.5 dark:bg-indigo-500/10">
              <CheckCircle2 className="h-6 w-6 text-indigo-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">Overall Accuracy</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {stats.overallAccuracy}%
              </p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-emerald-50 p-2.5 dark:bg-emerald-500/10">
              <Target className="h-6 w-6 text-emerald-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">Tests Completed</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {stats.testsCompleted}
              </p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-amber-50 p-2.5 dark:bg-amber-500/10">
              <TrendingUp className="h-6 w-6 text-amber-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">Total Answers</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {stats.totalAnswered}
              </p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-rose-50 p-2.5 dark:bg-rose-500/10">
              <Flame className="h-6 w-6 text-rose-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">Practice Streak</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {stats.streak} days
              </p>
            </div>
          </div>
        </div>
      </div>

      {view === "overview" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Score over time */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <TrendingUp className="h-4 w-4 text-indigo-600" />
              Score Progress
            </h2>
            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={stats.overTime}
                  margin={{ top: 10, right: 20, left: -20, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 12, fill: "#64748b" }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 12, fill: "#64748b" }}
                  />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="score"
                    name="Score %"
                    stroke="#4f46e5"
                    strokeWidth={2}
                    dot={{ r: 4, fill: "#4f46e5" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Correct vs incorrect */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <PieChart className="h-4 w-4 text-indigo-600" />
              Correct vs Incorrect (auto-graded)
            </h2>
            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <RePieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    label={(e) =>
                      `${e.name}: ${e.value}`
                    }
                  >
                    {pieData.map((_, index) => (
                      <Cell
                        key={index}
                        fill={PIE_COLORS[index % PIE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </RePieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Subject accuracy */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <BookOpen className="h-4 w-4 text-indigo-600" />
              Subject-wise Accuracy
            </h2>
            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={stats.subjectPct}
                  margin={{ top: 10, right: 20, left: -20, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: "#64748b" }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 12, fill: "#64748b" }}
                  />
                  <Tooltip />
                  <Bar dataKey="accuracy" name="Accuracy %" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <BookOpen className="h-4 w-4 text-indigo-600" />
            Chapter-wise Accuracy
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Chapters sorted from lowest to highest accuracy — focus on the top
            (weak) areas first.
          </p>
          <div className="mt-6 space-y-4">
            {stats.chapterPct.map((chapter) => (
              <div key={chapter.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    {chapter.name}
                  </span>
                  <span
                    className={
                      chapter.accuracy < 40
                        ? "font-semibold text-rose-600"
                        : chapter.accuracy < 60
                          ? "font-semibold text-amber-600"
                          : "font-semibold text-emerald-600"
                    }
                  >
                    {chapter.accuracy}%
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all ${
                      chapter.accuracy < 40
                        ? "bg-rose-500"
                        : chapter.accuracy < 60
                          ? "bg-amber-500"
                          : "bg-emerald-500"
                    }`}
                    style={{ width: `${chapter.accuracy}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}