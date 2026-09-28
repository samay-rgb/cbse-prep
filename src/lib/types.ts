export type QuestionType = "mcq" | "assertion_reason" | "short_answer" | "long_answer" | "numerical";

export type Difficulty = "easy" | "medium" | "hard";

export type Stream = "Science" | "Commerce" | "Humanities" | "Languages" | "Electives";

export interface Subject {
  id: string;
  name: string;
  code: string;
  stream: Stream;
  description: string;
  icon: string;
  chapters: Chapter[];
}

export interface Chapter {
  id: string;
  subjectId: string;
  name: string;
  description: string;
  order: number;
  questionCount?: number;
}

export interface Question {
  id: string;
  chapterId: string;
  subjectId: string;
  type: QuestionType;
  difficulty: Difficulty;
  text: string;
  passage?: string;
  options?: string[];
  correctAnswer?: string | number;
  solution?: string;
  marks: number;
  source?: string;
}

export interface TestSession {
  id: string;
  userId: string;
  title: string;
  subjectId?: string;
  chapterIds: string[];
  durationMinutes: number;
  totalMarks: number;
  status: "in_progress" | "completed";
  startedAt: string;
  completedAt?: string;
  score?: number;
}

export interface AttemptStats {
  totalQuestions: number;
  answered: number;
  correct: number;
  wrong: number;
  skipped: number;
  percentage: number;
}