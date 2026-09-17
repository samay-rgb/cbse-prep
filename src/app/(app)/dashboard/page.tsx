import Link from "next/link";
import {
  BookOpen,
  FileQuestion,
  Layers,
  GraduationCap,
  ListChecks,
  ArrowRight,
  BookOpenCheck,
  PlayCircle,
} from "lucide-react";
import {
  getStats,
  getSubjects,
  getQuestions,
  getChapters,
} from "@/lib/data";
import { getSubjectIcon } from "@/lib/subject-icons";

export default function DashboardPage() {
  const stats = getStats();
  const subjects = getSubjects();
  // Quick practice highlights the richest seeded subject.
  const quickSubject = [...subjects].sort(
    (a, b) => b.questionCount - a.questionCount
  )[0];
  const quickChapters = getChapters(quickSubject.id);
  const quickQuestions = getQuestions({ subjectId: quickSubject.id });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Welcome back! Here&apos;s an overview of the question bank.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/tests/demo"
            className="flex items-center gap-2 rounded-lg border border-indigo-200 bg-white px-4 py-2.5 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50 dark:border-indigo-500/40 dark:bg-slate-900 dark:text-indigo-400 dark:hover:bg-indigo-500/10"
          >
            <PlayCircle className="h-4 w-4" />
            Try a Sample
          </Link>
          <Link
            href="/tests/create"
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            <ListChecks className="h-4 w-4" />
            Start a Test
          </Link>
        </div>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-indigo-50 p-2.5 dark:bg-indigo-500/10">
              <BookOpen className="h-6 w-6 text-indigo-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">Subjects</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {stats.totalSubjects}
              </p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-emerald-50 p-2.5 dark:bg-emerald-500/10">
              <Layers className="h-6 w-6 text-emerald-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">Chapters</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {stats.totalChapters}
              </p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-amber-50 p-2.5 dark:bg-amber-500/10">
              <FileQuestion className="h-6 w-6 text-amber-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">Total Questions</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {stats.totalQuestions}
              </p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-rose-50 p-2.5 dark:bg-rose-500/10">
              <GraduationCap className="h-6 w-6 text-rose-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">Populated Subjects</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                {stats.populatedSubjects}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Quick practice */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BookOpenCheck className="h-6 w-6 text-indigo-600" />
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {quickSubject.name} — Quick Practice
            </h2>
          </div>
          <Link
            href={`/subjects/${quickSubject.id}`}
            className="flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-500"
          >
            View all chapters
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {quickQuestions.length > 0
            ? `Choose a chapter to practice ${quickQuestions.length} curated questions.`
            : "Questions for this subject are being prepared."}
        </p>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {quickChapters.slice(0, 9).map((chapter) => (
            <Link
              key={chapter.id}
              href={`/questions?subject=${quickSubject.id}&chapter=${chapter.id}`}
              className="group rounded-lg border border-slate-200 p-4 transition hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-slate-800 dark:hover:border-indigo-500/50 dark:hover:bg-indigo-500/10"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-medium text-slate-900 dark:text-slate-100">
                    {chapter.name}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                    {chapter.description}
                  </p>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between text-xs">
                <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {chapter.questionCount} questions
                </span>
                <span className="flex items-center gap-1 text-indigo-600 opacity-0 transition group-hover:opacity-100">
                  Practice
                  <ArrowRight className="h-3 w-3" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Subject overview */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          Subject Overview
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          All CBSE Class 12 subjects. Click to explore chapters and questions.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map((subject) => {
            const Icon = getSubjectIcon(subject.icon);
            return (
              <Link
                key={subject.id}
                href={`/subjects/${subject.id}`}
                className="group flex items-start justify-between rounded-lg border border-slate-200 p-4 transition hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-slate-800 dark:hover:border-indigo-500/50 dark:hover:bg-indigo-500/10"
              >
                <div className="flex items-start gap-3">
                  <span className="rounded-lg bg-slate-100 p-2 dark:bg-slate-800">
                    <Icon className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  </span>
                  <div>
                    <h3 className="font-medium text-slate-900 dark:text-slate-100">{subject.name}</h3>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {subject.stream}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {subject.questionCount} Q
                  </span>
                  <ArrowRight className="mt-2 ml-auto h-4 w-4 text-indigo-600 opacity-0 transition group-hover:opacity-100" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}