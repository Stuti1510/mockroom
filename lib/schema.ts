import { z } from "zod";

// What the model must return. Anything else is rejected and retried.
export const RawGradeSchema = z.object({
  covered: z
    .array(
      z.object({
        pointId: z.string().max(40),
        evidence: z.string().max(400),
      })
    )
    .max(12),
  errors: z
    .array(
      z.object({
        quote: z.string().max(400),
        correction: z.string().max(500),
      })
    )
    .max(8),
  feedback: z.string().max(700),
  followUp: z
    .object({
      question: z.string().max(300),
      targets: z.array(z.string().max(40)).max(4),
    })
    .nullable(),
});
export type RawGrade = z.infer<typeof RawGradeSchema>;

export const GradeRequestSchema = z.object({
  questionId: z.string().max(60),
  // For follow-ups: the question text asked and which key points it probes.
  followUp: z
    .object({
      question: z.string().max(300),
      targets: z.array(z.string().max(40)).max(4),
    })
    .nullable()
    .optional(),
  answer: z.string().max(5000),
  allowFollowUp: z.boolean().default(true),
});
export type GradeRequest = z.infer<typeof GradeRequestSchema>;
