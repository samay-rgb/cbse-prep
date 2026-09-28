import type { Question } from "@/lib/types";
import { pyqEnglishCoreQuestions } from "./pyq-english-core-questions";

export const pyqQuestionsBySubject: Record<string, Question[]> = {
  "english-core": pyqEnglishCoreQuestions,
};
