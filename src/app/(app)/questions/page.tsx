import { Suspense } from "react";
import QuestionsBrowser from "./QuestionsBrowser";

export default function QuestionsPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-sm text-slate-500 dark:text-slate-400">
          Loading question bank...
        </div>
      }
    >
      <QuestionsBrowser />
    </Suspense>
  );
}