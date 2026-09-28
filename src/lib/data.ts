import { subjects } from "@/data/subjects";
import { englishChapters } from "@/data/english-chapters";
import { englishQuestions } from "@/data/english-questions";
import { historyChapters } from "@/data/history-chapters";
import { historyQuestions } from "@/data/history-questions";
import { geographyChapters } from "@/data/geography-chapters";
import { geographyQuestions } from "@/data/geography-questions";
import { mathsChapters } from "@/data/maths-chapters";
import { mathsQuestions } from "@/data/maths-questions";
import { politicalScienceChapters } from "@/data/political-science-chapters";
import { politicalScienceQuestions } from "@/data/political-science-questions";
import { pyqQuestionsBySubject } from "@/data/pyq-questions";
import type { Question } from "@/lib/types";

const chaptersBySubject: Record<string, typeof englishChapters> = {
  "english-core": englishChapters,
  history: historyChapters,
  geography: geographyChapters,
  mathematics: mathsChapters,
  "political-science": politicalScienceChapters,
};

const questionsBySubject: Record<string, typeof englishQuestions> = {
  "english-core": englishQuestions,
  history: historyQuestions,
  geography: geographyQuestions,
  mathematics: mathsQuestions,
  "political-science": politicalScienceQuestions,
};

const questionBank: Record<string, Question[]> = Object.fromEntries(
  Object.keys({ ...questionsBySubject, ...pyqQuestionsBySubject }).map(
    (id) => [
      id,
      [...(questionsBySubject[id] ?? []), ...(pyqQuestionsBySubject[id] ?? [])],
    ]
  )
);

export function getSubjects() {
  return subjects.map((s) => ({
    ...s,
    questionCount: questionBank[s.id]?.length ?? 0,
    chapterCount: chaptersBySubject[s.id]?.length ?? 0,
  }));
}

export function getSubject(id: string) {
  return getSubjects().find((s) => s.id === id);
}

export function getChapters(subjectId: string) {
  const chapters = chaptersBySubject[subjectId] ?? [];
  return chapters.map((c) => ({
    ...c,
    questionCount: questionBank[subjectId]?.filter(
      (q) => q.chapterId === c.id
    ).length ?? 0,
  }));
}

export function getChapter(subjectId: string, chapterId: string) {
  return getChapters(subjectId).find((c) => c.id === chapterId);
}

export function getQuestions(filter?: {
  subjectId?: string;
  chapterId?: string | string[];
  type?: string;
  difficulty?: string;
}) {
  let questions: Question[] = [];

  if (filter?.subjectId) {
    questions = questionBank[filter.subjectId] ?? [];
  } else {
    Object.values(questionBank).forEach((q) =>
      questions.push(...q)
    );
  }

  if (filter?.chapterId) {
    const chapterIds = Array.isArray(filter.chapterId)
      ? filter.chapterId
      : [filter.chapterId];
    questions = questions.filter((q) => chapterIds.includes(q.chapterId));
  }
  if (filter?.type) {
    questions = questions.filter((q) => q.type === filter.type);
  }
  if (filter?.difficulty) {
    questions = questions.filter((q) => q.difficulty === filter.difficulty);
  }

  return questions;
}

export function getQuestionById(id: string) {
  for (const q of Object.values(questionBank)) {
    const found = q.find((question) => question.id === id);
    if (found) return found;
  }
  return undefined;
}

export function getQuestionCount() {
  return Object.values(questionBank).reduce(
    (sum, q) => sum + q.length,
    0
  );
}

export function getStats() {
  return {
    totalSubjects: subjects.length,
    totalQuestions: getQuestionCount(),
    totalChapters: Object.values(chaptersBySubject).reduce(
      (sum, c) => sum + c.length,
      0
    ),
    populatedSubjects: Object.keys(questionsBySubject).length,
  };
}