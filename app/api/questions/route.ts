import { NextResponse } from "next/server";
import { pickQuestions, TECH_TOPICS, type Topic } from "@/lib/questions";

export const dynamic = "force-dynamic";

// Returns only the question text. Key points and model answers stay on the
// server so candidates can't read the answers in the browser.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const round = url.searchParams.get("round") === "hr" ? "hr" : "technical";
  const topicParam = url.searchParams.get("topic") ?? "Mixed";
  const topic = round === "hr" ? "Behavioural" : (TECH_TOPICS as string[]).includes(topicParam) ? (topicParam as Topic) : "Mixed";
  const count = Math.min(Math.max(Number(url.searchParams.get("count")) || 3, 1), 8);
  const qs = pickQuestions(round, topic, count).map((q) => ({ id: q.id, text: q.text, topic: q.topic }));
  return NextResponse.json({ questions: qs });
}
