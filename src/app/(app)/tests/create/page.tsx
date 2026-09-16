import { Suspense } from "react";
import CreateTestForm from "./CreateTestForm";

export default function CreateTestPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-sm text-slate-500 dark:text-slate-400">
          Loading test builder...
        </div>
      }
    >
      <CreateTestForm />
    </Suspense>
  );
}