import { NextResponse } from "next/server";
import { getQuestion } from "@/lib/questions";
import { GradeRequestSchema, RawGradeSchema } from "@/lib/schema";
import { buildGradePrompt, GRADER_SYSTEM } from "@/lib/prompt";
import { generateJson, GeminiError } from "@/lib/gemini";
import { scoreAnswer } from "@/lib/scoring";
import { rateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!rateLimit(ip)) {
    return NextResponse.json({ error: "Too many answers graded from your connection. Try again in a few minutes." }, { status: 429 });
  }

  const parsed = GradeRequestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const { questionId, followUp, answer, allowFollowUp } = parsed.data;

  const question = getQuestion(questionId);
  if (!question) return NextResponse.json({ error: "Unknown question" }, { status: 404 });

  // A follow-up is graded only on the key points it was written to probe.
  let keyPoints = question.keyPoints;
  let askedText = question.text;
  if (followUp) {
    const targeted = question.keyPoints.filter((k) => followUp.targets.includes(k.id));
    keyPoints = targeted.length ? targeted : question.keyPoints;
    askedText = followUp.question;
  }

  // Nothing said: no need to call the model.
  if (answer.trim().split(/\s+/).filter(Boolean).length < 3) {
    return NextResponse.json({ ...scoreAnswer(answer, keyPoints, { covered: [], errors: [], feedback: "", followUp: null }), modelAnswer: question.modelAnswer });
  }

  try {
    const raw = await generateJson({
      system: GRADER_SYSTEM,
      prompt: buildGradePrompt({ question, askedText, keyPoints, answer, allowFollowUp: allowFollowUp && !followUp }),
      schema: RawGradeSchema,
    });
    const grade = scoreAnswer(answer, keyPoints, raw);
    if (followUp || !allowFollowUp) grade.followUp = null;
    // Keep only follow-up targets that are real key point ids.
    if (grade.followUp) {
      const ids = new Set(question.keyPoints.map((k) => k.id));
      grade.followUp = { ...grade.followUp, targets: grade.followUp.targets.filter((t) => ids.has(t)) };
    }
    return NextResponse.json({ ...grade, modelAnswer: question.modelAnswer });
  } catch (e) {
    const status = e instanceof GeminiError ? e.status : 500;
    const message = e instanceof GeminiError ? e.message : "Grading failed";
    console.error("grade error", e);
    return NextResponse.json({ error: message }, { status: status >= 400 ? status : 500 });
  }
}
