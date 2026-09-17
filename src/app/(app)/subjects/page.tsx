import Link from "next/link";
import {
  BookOpen,
  Layers,
  FileQuestion,
  ArrowRight,
  Lock,
} from "lucide-react";
import { getSubjects } from "@/lib/data";
import { getSubjectIcon } from "@/lib/subject-icons";

export default function SubjectsPage() {
  const subjects = getSubjects();

  const grouped = subjects.reduce<Record<string, typeof subjects>>(
    (acc, subject) => {
      if (!acc[subject.stream]) acc[subject.stream] = [];
      acc[subject.stream].push(subject);
      return acc;
    },
    {}
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Subjects</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          CBSE Class 12 curriculum — all streams.
        </p>
      </div>

      {Object.entries(grouped).map(([stream, items]) => (
        <div key={stream}>
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-slate-900 dark:text-slate-100">
            <BookOpen className="h-5 w-5 text-indigo-600" />
            {stream}
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((subject) => {
              const Icon = getSubjectIcon(subject.icon);
              return subject.questionCount > 0 ? (
                <Link
                  key={subject.id}
                  href={`/subjects/${subject.id}`}
                  className="group rounded-xl border border-slate-200 bg-white p-5 transition hover:border-indigo-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/50"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      <span className="rounded-lg bg-indigo-50 p-2 dark:bg-indigo-500/10">
                        <Icon className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                      </span>
                      <div>
                        <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                          {subject.name}
                        </h3>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          Code: {subject.code}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-5 w-5 text-indigo-600 opacity-0 transition group-hover:opacity-100" />
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">
                    {subject.description}
                  </p>
                  <div className="mt-4 flex items-center gap-4 text-xs">
                    <span className="flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      <Layers className="h-3.5 w-3.5" />
                      {subject.chapterCount} chapters
                    </span>
                    <span className="flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-1 font-medium text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300">
                      <FileQuestion className="h-3.5 w-3.5" />
                      {subject.questionCount} questions
                    </span>
                  </div>
                </Link>
              ) : (
                <div
                  key={subject.id}
                  className="relative rounded-xl border border-slate-200 bg-slate-50 p-5 opacity-70 dark:border-slate-800 dark:bg-slate-900/50"
                  aria-disabled="true"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-3">
                      <span className="rounded-lg bg-slate-200 p-2 dark:bg-slate-800">
                        <Icon className="h-5 w-5 text-slate-500 dark:text-slate-400" />
                      </span>
                      <div>
                        <h3 className="font-semibold text-slate-500 dark:text-slate-400">
                          {subject.name}
                        </h3>
                        <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                          Code: {subject.code}
                        </p>
                      </div>
                    </div>
                    <span className="flex items-center gap-1 rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      <Lock className="h-3 w-3" />
                      Coming soon
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm text-slate-400 dark:text-slate-500">
                    {subject.description}
                  </p>
                  <div className="mt-4 flex items-center gap-4 text-xs">
                    <span className="flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                      <Layers className="h-3.5 w-3.5" />
                      {subject.chapterCount} chapters
                    </span>
                    <span className="flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                      <FileQuestion className="h-3.5 w-3.5" />
                      0 questions
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}