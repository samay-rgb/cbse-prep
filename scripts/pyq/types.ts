import type { Difficulty, QuestionType } from "../../src/lib/types";

export interface CuratedQuestion {
  chapterId: string;
  type: QuestionType;
  difficulty: Difficulty;
  marks: number;
  text: string;
  passage?: string;
  options?: string[];
  correctAnswer?: string | number;
  solution?: string;
  qNumber?: string;
  section?: string;
}

export interface CuratedSource {
  exam: string;
  year: number;
  set?: string;
  fileName?: string;
}

export interface CuratedPaper {
  subjectId: string;
  source: CuratedSource;
  status: "draft" | "ready";
  questions: CuratedQuestion[];
}