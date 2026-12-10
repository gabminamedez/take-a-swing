import { z } from "zod";

/** Attributes compared between a guess and the mystery player. */
export const FEEDBACK_ATTRIBUTES = [
  "team",
  "league",
  "division",
  "position",
  "bats",
  "throws",
  "jerseyNumber",
  "birthCountry",
  "age",
] as const;

export const feedbackAttributeSchema = z.enum(FEEDBACK_ATTRIBUTES);

/** hit = exact match, close = partial match (same league, ±2 age/jersey), miss = no match. */
export const feedbackResultSchema = z.enum(["hit", "close", "miss"]);

export const feedbackCellSchema = z.object({
  /** Guessed player's value, rendered as-is (null when unknown, e.g. no jersey number). */
  value: z.union([z.string(), z.number()]).nullable(),
  result: feedbackResultSchema,
  /** For numeric attributes: which way the answer lies relative to the guess. */
  direction: z.enum(["higher", "lower"]).optional(),
});

/** Shape of `attempts.feedback` (jsonb) for a guess attempt. */
export const feedbackSchema = z.object(
  Object.fromEntries(
    FEEDBACK_ATTRIBUTES.map((a) => [a, feedbackCellSchema]),
  ) as Record<(typeof FEEDBACK_ATTRIBUTES)[number], typeof feedbackCellSchema>,
);

export type FeedbackResult = z.infer<typeof feedbackResultSchema>;
export type FeedbackCell = z.infer<typeof feedbackCellSchema>;
export type Feedback = z.infer<typeof feedbackSchema>;
