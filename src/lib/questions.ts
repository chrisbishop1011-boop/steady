/**
 * The onboarding quiz. Twenty questions, one per screen, grouped into
 * sections. Answers are keyed by question id and stored as a jsonb blob.
 */

export const SECTIONS = [
  "Start",
  "Rest",
  "Move",
  "Fuel",
  "People",
  "Play",
  "Finish",
] as const;

export type Section = (typeof SECTIONS)[number];

type Base = { id: string; section: Section; prompt: string };

export type Question =
  | (Base & { kind: "single"; options: readonly string[] })
  | (Base & { kind: "multi"; options: readonly string[] })
  | (Base & {
      kind: "scale";
      min: number;
      max: number;
      minLabel: string;
      maxLabel: string;
    });

export type AnswerValue = string | string[] | number;
export type AnswerMap = Record<string, AnswerValue>;

export const QUESTIONS: readonly Question[] = [
  // ---- Start ----
  {
    id: "q1",
    section: "Start",
    kind: "single",
    prompt: "What do you most want right now?",
    options: [
      "Feel rested",
      "Get fitter",
      "Be more present",
      "More fun in life",
      "Less stress",
    ],
  },
  {
    id: "q2",
    section: "Start",
    kind: "scale",
    prompt: "How's life right now overall?",
    min: 1,
    max: 10,
    minLabel: "Rough",
    maxLabel: "Great",
  },
  {
    id: "q3",
    section: "Start",
    kind: "single",
    prompt: "What's your work pattern?",
    options: ["Office 5 days", "Hybrid", "Remote", "Shifts", "Not working"],
  },
  {
    id: "q4",
    section: "Start",
    kind: "single",
    prompt: "How long is your commute each way?",
    options: ["None", "Under 30 min", "30–60 min", "Over an hour"],
  },

  // ---- Rest ----
  {
    id: "q5",
    section: "Rest",
    kind: "single",
    prompt: "How much sleep on a typical night?",
    options: ["Under 5h", "5–6h", "6–7h", "7–8h", "8h+"],
  },
  {
    id: "q6",
    section: "Rest",
    kind: "single",
    prompt: "What time do you usually go to bed?",
    options: ["Before 10", "10–11", "11–12", "After midnight"],
  },
  {
    id: "q7",
    section: "Rest",
    kind: "single",
    prompt: "Is your phone in bed with you?",
    options: ["Always", "Often", "Sometimes", "Never"],
  },
  {
    id: "q8",
    section: "Rest",
    kind: "scale",
    prompt: "How rested do you feel when you wake?",
    min: 1,
    max: 5,
    minLabel: "Wrecked",
    maxLabel: "Fresh",
  },

  // ---- Move ----
  {
    id: "q9",
    section: "Move",
    kind: "single",
    prompt: "How often do you exercise now?",
    options: ["Rarely", "Once a week", "2–3 times", "4+ times"],
  },
  {
    id: "q10",
    section: "Move",
    kind: "multi",
    prompt: "What movement do you enjoy?",
    options: [
      "Gym",
      "Running",
      "Classes",
      "Team sport",
      "Walking",
      "Yoga",
      "Swimming",
      "Not sure yet",
    ],
  },
  {
    id: "q11",
    section: "Move",
    kind: "multi",
    prompt: "When could you realistically fit it in?",
    options: ["Before work", "Lunchtime", "After work", "Weekends"],
  },

  // ---- Fuel ----
  {
    id: "q12",
    section: "Fuel",
    kind: "single",
    prompt: "What does a normal weekday of eating look like?",
    options: [
      "Mostly home-cooked",
      "Mixed",
      "Mostly grabbed or takeaway",
      "Skip meals and eat late",
    ],
  },
  {
    id: "q13",
    section: "Fuel",
    kind: "single",
    prompt: "Do you eat lunch away from your desk or screen?",
    options: ["Usually", "Sometimes", "Rarely"],
  },
  {
    id: "q14",
    section: "Fuel",
    kind: "single",
    prompt: "How many alcoholic drinks in a normal week?",
    options: ["None", "1–5", "6–14", "15+"],
  },

  // ---- People ----
  {
    id: "q15",
    section: "People",
    kind: "single",
    prompt: "Relationship status?",
    options: ["With a partner", "Single", "Prefer not to say"],
  },
  {
    id: "q16",
    section: "People",
    kind: "single",
    prompt: "How often do you see a close friend one-on-one?",
    options: [
      "Every week",
      "Every few weeks",
      "Every few months",
      "Rarely",
    ],
  },
  {
    id: "q17",
    section: "People",
    kind: "multi",
    prompt: "Who do you want more time with?",
    options: ["Partner", "Family", "Friends", "Kids", "I'm happy as I am"],
  },

  // ---- Play ----
  {
    id: "q18",
    section: "Play",
    kind: "single",
    prompt: "When did you last do something purely for fun?",
    options: ["This week", "This month", "This year", "Can't remember"],
  },
  {
    id: "q19",
    section: "Play",
    kind: "multi",
    prompt: "What brings you joy?",
    options: [
      "Reading",
      "Music",
      "Outdoors",
      "Making things",
      "Games",
      "Theatre and arts",
      "Travel",
      "Cooking",
    ],
  },

  // ---- Finish ----
  {
    id: "q20",
    section: "Finish",
    kind: "single",
    prompt: "How much change can you take on right now?",
    options: ["A little", "A moderate amount", "A lot"],
  },
] as const;

export const TOTAL_QUESTIONS = QUESTIONS.length;

export function findQuestion(id: string): Question | undefined {
  return QUESTIONS.find((question) => question.id === id);
}

export function isValidAnswer(
  question: Question,
  value: unknown,
): value is AnswerValue {
  switch (question.kind) {
    case "single":
      return (
        typeof value === "string" && question.options.includes(value)
      );
    case "multi":
      return (
        Array.isArray(value) &&
        value.length > 0 &&
        value.every(
          (item) => typeof item === "string" && question.options.includes(item),
        )
      );
    case "scale":
      return (
        typeof value === "number" &&
        Number.isInteger(value) &&
        value >= question.min &&
        value <= question.max
      );
  }
}

export function isAnswered(question: Question, answers: AnswerMap): boolean {
  const value = answers[question.id];
  return value !== undefined && isValidAnswer(question, value);
}

/**
 * Why a question isn't being asked, or null if it is. Returning the reason
 * rather than a boolean means the coach can be told what we inferred instead
 * of simply seeing a gap.
 */
export function skipReason(
  question: Question,
  answers: AnswerMap,
): string | null {
  if (question.id === "q4") {
    if (answers.q3 === "Remote") {
      return "not asked — they work remotely, so there is no commute";
    }
    if (answers.q3 === "Not working") {
      return "not asked — they are not working, so there is no commute";
    }
  }

  if (question.id === "q11" && answers.q9 === "4+ times") {
    return "not asked — they already exercise 4+ times a week, so assume an existing routine to build around rather than a new slot to find";
  }

  return null;
}

/** The questions this person actually gets asked, in order. */
export function applicableQuestions(answers: AnswerMap): Question[] {
  return QUESTIONS.filter((question) => skipReason(question, answers) === null);
}

/**
 * The options to show. Some choices stop making sense given an earlier
 * answer — the question still gets asked, just without them.
 */
export function optionsFor(
  question: Question,
  answers: AnswerMap,
): readonly string[] {
  if (!("options" in question)) return [];

  if (question.id === "q17" && answers.q15 === "Single") {
    return question.options.filter((option) => option !== "Partner");
  }

  return question.options;
}

/** Strips a stored choice that is no longer on offer. */
export function visibleAnswer(
  question: Question,
  answers: AnswerMap,
): AnswerValue | undefined {
  const value = answers[question.id];
  if (!Array.isArray(value)) return value;

  const allowed = optionsFor(question, answers);
  return value.filter((item) => allowed.includes(item));
}

/** Where a resumed quiz picks up. */
export function firstUnansweredId(answers: AnswerMap): string {
  const applicable = applicableQuestions(answers);
  const next = applicable.find((question) => !isAnswered(question, answers));
  return (next ?? applicable[applicable.length - 1]).id;
}

/** 1-based position among the questions that apply. */
export function positionOf(answers: AnswerMap, questionId: string): number {
  const index = applicableQuestions(answers).findIndex(
    (question) => question.id === questionId,
  );
  return index === -1 ? 1 : index + 1;
}

export function nextQuestionId(
  answers: AnswerMap,
  questionId: string,
): string | null {
  const applicable = applicableQuestions(answers);
  const index = applicable.findIndex((question) => question.id === questionId);
  return index === -1 || index + 1 >= applicable.length
    ? null
    : applicable[index + 1].id;
}

export function previousQuestionId(
  answers: AnswerMap,
  questionId: string,
): string | null {
  const applicable = applicableQuestions(answers);
  const index = applicable.findIndex((question) => question.id === questionId);
  return index <= 0 ? null : applicable[index - 1].id;
}

/** True once every question that applies has a valid answer. */
export function allAnswered(answers: AnswerMap): boolean {
  return applicableQuestions(answers).every((question) =>
    isAnswered(question, answers),
  );
}

/** How many habits the plan should contain, from the last question. */
export function habitCountForAppetite(answers: AnswerMap): number {
  switch (answers.q20) {
    case "A little":
      return 5;
    case "A lot":
      return 9;
    default:
      return 7;
  }
}

/**
 * Renders the answers as plain Q&A text for the model. A question that
 * wasn't asked carries the reason, so the coach can act on the inference
 * rather than treat it as missing data.
 */
export function formatAnswersForPrompt(answers: AnswerMap): string {
  return QUESTIONS.map((question) => {
    const skipped = skipReason(question, answers);
    const value = visibleAnswer(question, answers);

    const rendered = skipped
      ? `(${skipped})`
      : value === undefined ||
          (Array.isArray(value) && value.length === 0)
        ? "(no answer)"
        : Array.isArray(value)
          ? value.join(", ")
          : question.kind === "scale"
            ? `${value} out of ${question.max}`
            : String(value);

    return `[${question.section}] ${question.prompt}\n  → ${rendered}`;
  }).join("\n");
}
