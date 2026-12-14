import "server-only";
import { z } from "zod";

const DEFAULT_MODEL = "gemini-flash-latest";

export class GeminiError extends Error {
  constructor(message: string, public status = 502) {
    super(message);
  }
}

/**
 * Calls Gemini's REST API and returns JSON that matches `schema`.
 * Uses temperature 0 for repeatable grading and retries once if the reply is
 * not valid JSON or does not match the schema.
 */
export async function generateJson<T>(opts: {
  system: string;
  prompt: string;
  schema: z.ZodType<T>;
  retries?: number;
}): Promise<T> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new GeminiError("The server has no GEMINI_API_KEY set. Add it in your hosting settings.", 503);
  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  const base = process.env.GEMINI_API_BASE?.trim() || "https://generativelanguage.googleapis.com";
  const url = `${base}/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  let lastErr: unknown;
  const attempts = (opts.retries ?? 1) + 1;
  for (let attempt = 0; attempt < attempts; attempt++) {
    const extra = attempt > 0 ? "\n\nYour previous reply was not valid JSON for the schema. Reply with JSON only." : "";
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: opts.system }] },
          contents: [{ role: "user", parts: [{ text: opts.prompt + extra }] }],
          generationConfig: { temperature: 0, responseMimeType: "application/json", maxOutputTokens: 2048 },
        }),
        signal: AbortSignal.timeout(25_000),
      });
      if (res.status === 429) throw new GeminiError("The AI service is rate-limiting requests. Wait a minute and try again.", 429);
      if (!res.ok) {
        const body = await res.text().catch(() => "");
        throw new GeminiError(`Gemini returned ${res.status}: ${body.slice(0, 300)}`, res.status === 404 ? 500 : 502);
      }
      const data = await res.json();
      const text: string | undefined = data?.candidates?.[0]?.content?.parts
        ?.map((p: { text?: string }) => p.text ?? "")
        .join("");
      if (!text) throw new Error("Empty response from Gemini");
      const json = JSON.parse(stripFences(text));
      return opts.schema.parse(json);
    } catch (e) {
      lastErr = e;
      if (e instanceof GeminiError && (e.status === 429 || e.status === 503)) break;
    }
  }
  if (lastErr instanceof GeminiError) throw lastErr;
  throw new GeminiError(`Could not get a valid grade from the AI: ${(lastErr as Error)?.message ?? "unknown error"}`);
}

function stripFences(s: string): string {
  return s.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
}
