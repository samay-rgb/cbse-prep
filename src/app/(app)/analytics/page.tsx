"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  Target,
  TrendingUp,
  Flame,
  BookOpen,
  CheckCircle2,
  ArrowRight,
  Trophy,
  AlertTriangle,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useAllTests } from "@/lib/test-store";
import { getChapter, getQuestionById, getSubject } from "@/lib/data";
import { getSubjectIcon } from "@/lib/subject-icons";
import { useMounted } from "@/lib/use-mounted";

function accuracyTone(pct: number) {
  if (pct < 40) {
    return {
      text: "text-rose-600 dark:text-rose-400",
      bar: "bg-rose-500",
      soft: "bg-rose-50 dark:bg-rose-500/10",
    };
  }
  if (pct < 60) {
    return {
      text: "text-amber-600 dark:text-amber-400",
      bar: "bg-amber-500",
      soft: "bg-amber-50 dark:bg-amber-500/10",
    };
  }
  return {
    text: "text-emerald-600 dark:text-emerald-400",
    bar: "bg-emerald-500",
    soft: "bg-emerald-50 dark:bg-emerald-500/10",
  };
}

function formatDate(d: Date) {
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function AnalyticsPage() {
  const mounted = useMounted();
  const [view, setView] = useState<"overview" | "chapters">("overview");
  const allTests = useAllTests();

  const stats = useMemo(() => {
    const tests = allTests.filter((t) => t.status === "completed");
    if (tests.length === 0) return null;

    const dayKey = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
        d.getDate()
      ).padStart(2, "0")}`;

    // Consecutive-day practice streak, counted back from the latest
    // completed test (only counts if that was today or yesterday).
    const activeDays = new Set(
      tests.map((t) => dayKey(new Date(t.completedAt ?? t.startedAt)))
    );
    const sortedDays = [...activeDays].sort((a, b) => b.localeCompare(a));
    let streak = 0;
    if (sortedDays.length > 0) {
      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(today.getDate() - 1);
      if (
        sortedDays[0] === dayKey(today) ||
        sortedDays[0] === dayKey(yesterday)
      ) {
        streak = 1;
        let cursor = new Date(`${sortedDays[0]}T00:00:00`);
        for (let i = 1; i < sortedDays.length; i++) {
          const prev = new Date(cursor);
          prev.setDate(cursor.getDate() - 1);
          if (sortedDays[i] === dayKey(prev)) {
            streak += 1;
            cursor = prev;
          } else break;
        }
      }
    }

    const scoreOf = (t: (typeof tests)[number]) => {
      const maxPossible = t.questions.reduce(
        (s, tq) => s + (getQuestionById(tq.questionId)?.marks ?? 0),
        0
      );
      return maxPossible > 0 && t.score !== null
        ? Math.round((t.score / maxPossible) * 100)
        : 0;
    };

    const byOldest = [...tests].sort(
      (a, b) =>
        new Date(a.completedAt ?? a.startedAt).getTime() -
        new Date(b.completedAt ?? b.startedAt).getTime()
    );
    const overTime = byOldest.map((t) => ({
      name: new Date(t.startedAt).toISOString().slice(5, 10),
      score: scoreOf(t),
    }));

    const subjectAccuracy: Record<
      string,
      { name: string; correct: number; total: number }
    > = {};
    const chapterAccuracy: Record<
      string,
      { chapterId: string; name: string; correct: number; total: number }
    > = {};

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
          name: getChapter(q.subjectId, q.chapterId)?.name ?? q.chapterId,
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

    const subjectPct = Object.entries(subjectAccuracy)
      .map(([subjectId, s]) => ({
        subjectId,
        name: s.name,
        accuracy: s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0,
        correct: s.correct,
        total: s.total,
      }))
      .sort((a, b) => b.accuracy - a.accuracy);

    const chapterPct = Object.values(chapterAccuracy)
      .map((c) => ({
        name: c.name,
        accuracy: c.total > 0 ? Math.round((c.correct / c.total) * 100) : 0,
        correct: c.correct,
        total: c.total,
      }))
      .filter((c) => c.total > 0)
      .sort((a, b) => a.accuracy - b.accuracy);

    const recentTests = [...tests]
      .sort(
        (a, b) =>
          new Date(b.completedAt ?? b.startedAt).getTime() -
          new Date(a.completedAt ?? a.startedAt).getTime()
      )
      .slice(0, 5)
      .map((t) => ({
        id: t.id,
        subjectId: t.subjectId,
        subjectName: getSubject(t.subjectId)?.name ?? t.subjectId,
        date: new Date(t.completedAt ?? t.startedAt),
        score: scoreOf(t),
        questionCount: t.questions.length,
      }));

    const avgScore =
      overTime.length > 0
        ? Math.round(
            overTime.reduce((s, x) => s + x.score, 0) / overTime.length
          )
        : 0;
    const bestScore = overTime.reduce((m, x) => Math.max(m, x.score), 0);

    return {
      subjectPct,
      chapterPct,
      overTime,
      recentTests,
      totalCorrect,
      totalAnswered,
      incorrect: totalAnswered - totalCorrect,
      overallAccuracy:
        totalAnswered > 0
          ? Math.round((totalCorrect / totalAnswered) * 100)
          : 0,
      testsCompleted: tests.length,
      avgScore,
      bestScore,
      streak,
    };
  }, [allTests]);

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

  const weakest = stats.chapterPct[0];
  const strongest = stats.chapterPct[stats.chapterPct.length - 1];

  const kpis = [
    {
      label: "Overall Accuracy",
      value: `${stats.overallAccuracy}%`,
      sub: `${stats.totalCorrect} of ${stats.totalAnswered} correct`,
      icon: CheckCircle2,
      tone: "bg-indigo-50 dark:bg-indigo-500/10",
      iconColor: "text-indigo-600",
    },
    {
      label: "Average Score",
      value: `${stats.avgScore}%`,
      sub: `Best ${stats.bestScore}%`,
      icon: Target,
      tone: "bg-emerald-50 dark:bg-emerald-500/10",
      iconColor: "text-emerald-600",
    },
    {
      label: "Tests Completed",
      value: String(stats.testsCompleted),
      sub: `${stats.totalAnswered} answers logged`,
      icon: TrendingUp,
      tone: "bg-amber-50 dark:bg-amber-500/10",
      iconColor: "text-amber-600",
    },
    {
      label: "Practice Streak",
      value: `${stats.streak} ${stats.streak === 1 ? "day" : "days"}`,
      sub: stats.streak > 0 ? "Keep the momentum going" : "Take a test today",
      icon: Flame,
      tone: "bg-rose-50 dark:bg-rose-500/10",
      iconColor: "text-rose-600",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Analytics
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Track your progress, identify weak areas and improve.
          </p>
        </div>
        <div className="flex rounded-lg border border-slate-300 bg-white p-1 dark:border-slate-700 dark:bg-slate-900">
          {(["overview", "chapters"] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium capitalize transition ${
                view === v
                  ? "bg-indigo-600 text-white"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center gap-3">
              <div className={`rounded-lg p-2.5 ${kpi.tone}`}>
                <kpi.icon className={`h-6 w-6 ${kpi.iconColor}`} />
              </div>
              <div className="min-w-0">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {kpi.label}
                </p>
                <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {kpi.value}
                </p>
              </div>
            </div>
            <p className="mt-3 truncate text-xs text-slate-500 dark:text-slate-400">
              {kpi.sub}
            </p>
          </div>
        ))}
      </div>

      {view === "overview" ? (
        <>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Score over time */}
            <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  <TrendingUp className="h-4 w-4 text-indigo-600" />
                  Score Progress
                </h2>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Last {stats.overTime.length} test
                  {stats.overTime.length === 1 ? "" : "s"}
                </span>
              </div>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={stats.overTime}
                    margin={{ top: 10, right: 20, left: -20, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient
                        id="scoreFill"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="0%"
                          stopColor="#4f46e5"
                          stopOpacity={0.35}
                        />
                        <stop
                          offset="100%"
                          stopColor="#4f46e5"
                          stopOpacity={0}
                        />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 12, fill: "#64748b" }}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tick={{ fontSize: 12, fill: "#64748b" }}
                    />
                    <Tooltip
                      formatter={(value) => [`${value}%`, "Score"]}
                      contentStyle={{ borderRadius: 8, fontSize: 12 }}
                    />
                    <Area
                      type="monotone"
                      dataKey="score"
                      stroke="#4f46e5"
                      strokeWidth={2.5}
                      fill="url(#scoreFill)"
                      dot={{ r: 4, fill: "#4f46e5" }}
                      activeDot={{ r: 6 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Accuracy donut */}
            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                <Target className="h-4 w-4 text-indigo-600" />
                Answer Breakdown
              </h2>
              {stats.totalAnswered > 0 ? (
                <>
                  <div className="relative mt-4 h-52">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={[
                            { name: "Correct", value: stats.totalCorrect },
                            { name: "Incorrect", value: stats.incorrect },
                          ]}
                          dataKey="value"
                          innerRadius={68}
                          outerRadius={92}
                          paddingAngle={2}
                          startAngle={90}
                          endAngle={-270}
                          stroke="none"
                        >
                          <Cell fill="#4f46e5" />
                          <Cell fill="#e2e8f0" />
                        </Pie>
                        <Tooltip
                          formatter={(value) => [`${value} answers`, ""]}
                          contentStyle={{ borderRadius: 8, fontSize: 12 }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-3xl font-bold text-slate-900 dark:text-slate-100">
                        {stats.overallAccuracy}%
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        accuracy
                      </span>
                    </div>
                  </div>
                  <div className="mt-4 flex justify-center gap-5 text-sm">
                    <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                      <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" />
                      {stats.totalCorrect} correct
                    </span>
                    <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                      <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-600" />
                      {stats.incorrect} incorrect
                    </span>
                  </div>
                </>
              ) : (
                <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">
                  No answers recorded yet.
                </p>
              )}
            </div>
          </div>

          {/* Subject accuracy */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                <BookOpen className="h-4 w-4 text-indigo-600" />
                Subject-wise Accuracy
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Strongest first
              </span>
            </div>
            <div className="mt-6 space-y-5">
              {stats.subjectPct.map((subject) => {
                const tone = accuracyTone(subject.accuracy);
                const Icon = getSubjectIcon(
                  getSubject(subject.subjectId)?.icon
                );
                return (
                  <div key={subject.subjectId}>
                    <div className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-200">
                        <Icon className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                        {subject.name}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {subject.correct}/{subject.total} ·{" "}
                        <span className={`font-semibold ${tone.text}`}>
                          {subject.accuracy}%
                        </span>
                      </span>
                    </div>
                    <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full transition-all ${tone.bar}`}
                        style={{ width: `${subject.accuracy}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recent tests */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                <BarChart3 className="h-4 w-4 text-indigo-600" />
                Recent Tests
              </h2>
              <Link
                href="/tests"
                className="flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-500"
              >
                View all
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
              {stats.recentTests.map((test) => {
                const tone = accuracyTone(test.score);
                return (
                  <Link
                    key={test.id}
                    href={`/results/${test.id}`}
                    className="-mx-2 flex items-center justify-between gap-4 rounded-lg px-2 py-3 transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-900 dark:text-slate-100">
                        {test.subjectName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {formatDate(test.date)} · {test.questionCount} questions
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${tone.soft} ${tone.text}`}
                    >
                      {test.score}%
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </>
      ) : (
        <div className="space-y-6">
          {/* Chapter highlights */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-rose-50 p-2.5 dark:bg-rose-500/10">
                  <AlertTriangle className="h-5 w-5 text-rose-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Focus Next
                  </p>
                  <p className="font-semibold text-slate-900 dark:text-slate-100">
                    {weakest?.name ?? "—"}
                  </p>
                </div>
              </div>
              {weakest && (
                <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
                  Lowest accuracy at{" "}
                  <span className="font-semibold text-rose-600 dark:text-rose-400">
                    {weakest.accuracy}%
                  </span>{" "}
                  across {weakest.total} question
                  {weakest.total === 1 ? "" : "s"}.
                </p>
              )}
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-emerald-50 p-2.5 dark:bg-emerald-500/10">
                  <Trophy className="h-5 w-5 text-emerald-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Strongest
                  </p>
                  <p className="font-semibold text-slate-900 dark:text-slate-100">
                    {strongest?.name ?? "—"}
                  </p>
                </div>
              </div>
              {strongest && (
                <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
                  Highest accuracy at{" "}
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    {strongest.accuracy}%
                  </span>{" "}
                  across {strongest.total} question
                  {strongest.total === 1 ? "" : "s"}.
                </p>
              )}
            </div>
          </div>

          {/* Chapter list */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <BookOpen className="h-4 w-4 text-indigo-600" />
              Chapter-wise Accuracy
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Chapters sorted from lowest to highest accuracy — focus on the top
              (weak) areas first.
            </p>
            <div className="mt-6 space-y-5">
              {stats.chapterPct.map((chapter) => {
                const tone = accuracyTone(chapter.accuracy);
                return (
                  <div key={chapter.name}>
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-700 dark:text-slate-200">
                        {chapter.name}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {chapter.correct}/{chapter.total} ·{" "}
                        <span className={`font-semibold ${tone.text}`}>
                          {chapter.accuracy}%
                        </span>
                      </span>
                    </div>
                    <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full transition-all ${tone.bar}`}
                        style={{ width: `${chapter.accuracy}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
