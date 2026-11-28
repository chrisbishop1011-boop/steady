import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";

import { CATEGORIES } from "./categories";
import { clampSummary, planIssues, PlanSchema, type Plan } from "./plan";
import {
  formatAnswersForPrompt,
  habitCountForAppetite,
  type AnswerMap,
} from "./questions";

/**
 * The model that turns quiz answers into a starter plan.
 */
export const PLAN_MODEL = "claude-sonnet-5-5";

export const SYSTEM_PROMPT = `You are a practical wellbeing coach building someone's first week of habits in an app called Steady.

They have answered a twenty-question intake covering five areas: Rest, Move, Fuel, People and Play. Use their actual answers — each habit should be traceable to something they told you.

How to build the plan:
- Cover all five categories. Give each category 1 or 2 habits, never more.
- Make every habit specific and observable, so at the end of a day it is obvious whether it happened. "Phone charges outside the bedroom" is a habit; "sleep better" is not.
- Set weekly targets deliberately below what the person thinks they could manage. A plan they beat is worth more than one they abandon. If they exercise twice a week now, a target of 2 is right, not 4.
- Fit the habits to the life they described — their work pattern, commute, who is at home, what they already enjoy. Do not suggest a 6am gym session to someone who works night shifts.
- Write names and reasons in plain, warm, direct language. Second person. No jargon, no cheerleading, no exclamation marks.

The summary is one short paragraph, at most 60 words, saying what you noticed in their answers and what the plan is aimed at. Address them as "you".

Length limits are enforced and a reply that breaks one is rejected, so leave yourself room:
- "name": aim for about 30 characters, never more than 40.
- "why": aim for about 45 characters, never more than 60. A short fragment is fine — it does not need to be a sentence.`;

type Classified =
  | { kind: "retry"; correction: string }
  | { kind: "fail"; status: number; error: string }
  | { kind: "rethrow" };

/**
 * Sorts a thrown error into retry / give up / not ours.
 *
 * The subtle case is the last one: when the reply doesn't satisfy the zod
 * schema the SDK throws a bare `AnthropicError`, which is the *base* class —
 * not an `APIError` — so it slips past every status-code branch. That is a
 * content problem the model can fix, so it feeds the corrective retry.
 */
export function classifyGenerationError(error: unknown): Classified {
  if (error instanceof Anthropic.RateLimitError) {
    return {
      kind: "fail",
      status: 503,
      error: "Claude is busy right now. Try again in a moment.",
    };
  }
  if (error instanceof Anthropic.AuthenticationError) {
    return { kind: "fail", status: 500, error: "The ANTHROPIC_API_KEY isn't valid." };
  }
  if (error instanceof Anthropic.NotFoundError) {
    return {
      kind: "fail",
      status: 500,
      error: `The configured model "${PLAN_MODEL}" doesn't exist.`,
    };
  }
  if (error instanceof Anthropic.APIConnectionError) {
    return {
      kind: "fail",
      status: 503,
      error: "Couldn't reach Claude. Check your connection.",
    };
  }
  if (error instanceof Anthropic.APIError) {
    return {
      kind: "fail",
      status: 502,
      error: "Claude couldn't build a plan just now.",
    };
  }
  if (error instanceof Anthropic.AnthropicError) {
    const detail = error.message
      .replace(/Failed to parse structured output:\s*/g, "")
      .replace(/^AnthropicError:\s*/, "")
      .slice(0, 500);

    return {
      kind: "retry",
      correction: [
        "Your previous reply did not match the required JSON shape:",
        detail,
        'Remember: "name" is at most 40 characters and "why" at most 60. Shorten them and return the whole plan again.',
      ].join("\n"),
    };
  }

  return { kind: "rethrow" };
}

export type PlanResult =
  | { ok: true; plan: Plan }
  | { ok: false; error: string; status: number };

/**
 * Asks Claude for a plan and validates it. Rules the JSON schema can't
 * express — the habit count, 1-2 per category — get one corrective retry.
 */
export async function requestPlan(answers: AnswerMap): Promise<PlanResult> {
  if (!process.env.ANTHROPIC_API_KEY) {
    return {
      ok: false,
      status: 500,
      error:
        "The plan generator isn't configured yet — ANTHROPIC_API_KEY is missing.",
    };
  }

  const expectedCount = habitCountForAppetite(answers);

  const userContent = [
    `Here are their answers.`,
    ``,
    formatAnswersForPrompt(answers),
    ``,
    `Build a plan of exactly ${expectedCount} habits, spread across ${CATEGORIES.join(", ")}.`,
  ].join("\n");

  const client = new Anthropic();
  let correction: string | null = null;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    let message;

    try {
      message = await client.messages.parse({
        model: PLAN_MODEL,
        max_tokens: 8000,
        system: SYSTEM_PROMPT,
        output_config: {
          effort: "medium",
          format: zodOutputFormat(PlanSchema),
        },
        messages: [
          {
            role: "user",
            content: correction
              ? `${userContent}\n\nYour previous attempt had problems:\n${correction}\n\nReturn a corrected plan.`
              : userContent,
          },
        ],
      });
    } catch (error) {
      const verdict = classifyGenerationError(error);

      if (verdict.kind === "rethrow") throw error;

      if (verdict.kind === "fail") {
        console.error("[plan]", verdict.error, error);
        return { ok: false, status: verdict.status, error: verdict.error };
      }

      console.warn("[plan] schema mismatch, retrying once");
      correction = verdict.correction;
      continue;
    }

    if (message.stop_reason === "refusal") {
      return {
        ok: false,
        status: 422,
        error: "Claude declined to build a plan from those answers.",
      };
    }

    const plan = message.parsed_output;

    if (!plan) {
      correction = "The response was not valid JSON matching the schema.";
      continue;
    }

    const issues = planIssues(plan, expectedCount);
    if (issues.length === 0) {
      return {
        ok: true,
        plan: { ...plan, summary: clampSummary(plan.summary) },
      };
    }

    correction = issues.map((issue) => `- ${issue}`).join("\n");
  }

  return {
    ok: false,
    status: 502,
    error: "Couldn't build a plan that fits. Please try again.",
  };
}
