import {
  findQuestion,
  isValidAnswer,
  type AnswerMap,
  type AnswerValue,
} from "./questions";

/**
 * Answers given before sign-up live in localStorage so a visitor can close
 * the tab and come back. They move into the database the moment an account
 * exists — see importQuizAnswers.
 */
export const QUIZ_STORAGE_KEY = "steady.quiz.answers.v1";

/** Drops anything that isn't a valid answer to a question we still ask. */
export function sanitiseAnswers(raw: unknown): AnswerMap {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};

  const clean: AnswerMap = {};

  for (const [id, value] of Object.entries(raw as Record<string, unknown>)) {
    const question = findQuestion(id);
    if (question && isValidAnswer(question, value)) {
      clean[id] = value;
    }
  }

  return clean;
}

export function readStoredAnswers(): AnswerMap {
  if (typeof window === "undefined") return {};

  try {
    const raw = window.localStorage.getItem(QUIZ_STORAGE_KEY);
    return raw ? sanitiseAnswers(JSON.parse(raw)) : {};
  } catch {
    return {};
  }
}

export function writeStoredAnswer(questionId: string, value: AnswerValue): void {
  if (typeof window === "undefined") return;

  try {
    const answers = readStoredAnswers();
    answers[questionId] = value;
    window.localStorage.setItem(QUIZ_STORAGE_KEY, JSON.stringify(answers));
  } catch {
    // A full or disabled store only costs resume, not the quiz itself.
  }
}

export function clearStoredAnswers(): void {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.removeItem(QUIZ_STORAGE_KEY);
  } catch {
    // Nothing to do.
  }
}
