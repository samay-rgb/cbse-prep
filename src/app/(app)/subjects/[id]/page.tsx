import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Layers,
  FileQuestion,
  ArrowRight,
  ListChecks,
} from "lucide-react";
import { getSubject, getChapters, getQuestions } from "@/lib/data";

export default async function SubjectDetailPage(
  props: PageProps<"/subjects/[id]">
) {
  const { id } = await props.params;
  const subject = getSubject(id);

  if (!subject) notFound();

  const chapters = getChapters(id);
  const questions = getQuestions({ subjectId: id });

  const typeBreakdown = questions.reduce<Record<string, number>>(
    (acc, q) => {
      acc[q.type] = (acc[q.type] ?? 0) + 1;
      return acc;
    },
    {}
  );

  return (
    <div className="space-y-6">
      <Link
        href="/subjects"
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
      >
        <ArrowLeft className="h-4 w-4" />
        All subjects
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              {subject.name}
            </h1>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {subject.stream}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{subject.description}</p>
          <div className="mt-3 flex items-center gap-4 text-sm">
            <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
              <Layers className="h-4 w-4" />
              {chapters.length} chapters
            </span>
            <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
              <FileQuestion className="h-4 w-4" />
              {questions.length} questions
            </span>
          </div>
        </div>
        {subject.questionCount > 0 ? (
          <Link
            href={`/tests/create?subject=${subject.id}`}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            <ListChecks className="h-4 w-4" />
            Create Test
          </Link>
        ) : (
          <span
            title="No questions available for this subject yet."
            className="inline-flex cursor-not-allowed items-center gap-2 rounded-lg bg-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400"
          >
            <ListChecks className="h-4 w-4" />
            Create Test
          </span>
        )}
      </div>

      {subject.questionCount > 0 && Object.keys(typeBreakdown).length > 0 && (
        <div className="flex flex-wrap gap-2">
          {Object.entries(typeBreakdown).map(([type, count]) => (
            <span
              key={type}
              className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300"
            >
              {type.replace("_", " ")}: {count}
            </span>
          ))}
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Chapters</h2>
        {chapters.length === 0 ? (
          <div className="mt-4 rounded-lg bg-slate-50 p-6 text-center text-sm text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            Chapters are being added for this subject.
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {chapters.map((chapter) => (
              <Link
                key={chapter.id}
                href={`/questions?subject=${subject.id}&chapter=${chapter.id}`}
                className="group rounded-lg border border-slate-200 p-4 transition hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-slate-700 dark:hover:border-indigo-500/50 dark:hover:bg-indigo-500/5"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-medium text-slate-900 dark:text-slate-100">
                    {chapter.name}
                  </h3>
                  <ArrowRight className="h-4 w-4 text-indigo-600 opacity-0 transition group-hover:opacity-100" />
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                  {chapter.description}
                </p>
                <span className="mt-3 inline-block rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {chapter.questionCount} questions
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}