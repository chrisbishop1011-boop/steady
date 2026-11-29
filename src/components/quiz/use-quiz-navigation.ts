"use client";

import { useState } from "react";

import {
  applicableQuestions,
  findQuestion,
  nextQuestionId,
  optionsFor,
  positionOf,
  previousQuestionId,
  visibleAnswer,
  firstUnansweredId,
  type AnswerMap,
  type AnswerValue,
} from "@/lib/questions";

/**
 * Walks the questions that apply to this person.
 *
 * Navigation is by question id, not index: answering "Remote" removes the
 * commute question from the list, so any index held across that change would
 * point at the wrong question.
 */
export function useQuizNavigation(initialAnswers: AnswerMap) {
  const [answers, setAnswers] = useState<AnswerMap>(initialAnswers);
  const [currentId, setCurrentId] = useState(() =>
    firstUnansweredId(initialAnswers),
  );
  // High-water mark: shortening the quiz must never slide the bar backwards.
  const [floor, setFloor] = useState(0);

  const applicable = applicableQuestions(answers);
  const stillApplies = applicable.some((item) => item.id === currentId);
  const question =
    (stillApplies ? findQuestion(currentId) : undefined) ?? applicable[0];

  const position = positionOf(answers, question.id);
  const total = applicable.length;
  const options = optionsFor(question, answers);
  const selected = visibleAnswer(question, answers);

  const isAnswered =
    selected !== undefined &&
    !(Array.isArray(selected) && selected.length === 0);

  const raw = ((position - 1 + (isAnswered ? 1 : 0)) / total) * 100;
  const progressPercent = Math.max(raw, floor);

  /** Records the answer and moves on. Returns the updated map, and whether
   *  that was the last question. */
  function answer(value: AnswerValue): { answers: AnswerMap; done: boolean } {
    const updated = { ...answers, [question.id]: value };
    setAnswers(updated);

    const settled =
      (positionOf(updated, question.id) /
        applicableQuestions(updated).length) *
      100;
    setFloor(Math.max(progressPercent, settled));

    const next = nextQuestionId(updated, question.id);
    if (next) setCurrentId(next);

    return { answers: updated, done: next === null };
  }

  function goBack() {
    const previous = previousQuestionId(answers, question.id);
    if (!previous) return;
    setCurrentId(previous);
    // Going back may legitimately lower the bar.
    setFloor(0);
  }

  function jumpToLast() {
    const last = applicable[applicable.length - 1];
    if (last) setCurrentId(last.id);
  }

  return {
    answers,
    setAnswers,
    question,
    position,
    total,
    options,
    selected,
    progressPercent,
    canGoBack: previousQuestionId(answers, question.id) !== null,
    answer,
    goBack,
    jumpToLast,
    setCurrentId,
  };
}
