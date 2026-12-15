import "server-only";
import { z } from "zod";

// Tried in order. If one model is overloaded (503), rate-limited (429) or
// times out, the next one answers instead, so a busy model doesn't stop grading.
const DEFAULT_MODELS = ["gemini-flash-latest", "gemini-flash-lite-latest"];
const TOTAL_BUDGET_MS = 52_000;

export class GeminiError extends Error {
  constructor(message: string, public status = 502) {
    super(message);
  }
}

function models(): string[] {
  const env = process.env.GEMINI_MODEL?.split(",").map((s) => s.trim()).filter(Boolean) ?? [];
  return env.length ? [...env, ...DEFAULT_MODELS.filter((m) => !env.includes(m))] : DEFAULT_MODELS;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Calls Gemini's REST API and returns JSON that matches `schema`.
 * Temperature 0 for repeatable grading. Invalid JSON is retried once on the
 * same model; overload, rate limits and timeouts fall through to the next model.
 */
export async function generateJson<T>(opts: { system: string; prompt: string; schema: z.ZodType<T> }): Promise<T> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new GeminiError("The server has no GEMINI_API_KEY set. Add it in your hosting settings.", 503);
  const base = process.env.GEMINI_API_BASE?.trim() || "https://generativelanguage.googleapis.com";
  const started = Date.now();
  let lastErr: unknown = null;
  let busy = false;

  const list = models();
  for (const [mi, model] of list.entries()) {
    // Give the main model 15s; if it's that slow it's usually overloaded, so move on.
    const perCall = mi < list.length - 1 ? 15_000 : 35_000;
    const url = `${base}/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    for (let attempt = 0; attempt < 2; attempt++) {
      const left = TOTAL_BUDGET_MS - (Date.now() - started);
      if (left < 4000) break;
      const extra = attempt > 0 ? "\n\nYour previous reply was not valid JSON for the schema. Reply with JSON only." : "";
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": key },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: opts.system }] },
            contents: [{ role: "user", parts: [{ text: opts.prompt + extra }] }],
            generationConfig: { temperature: 0, responseMimeType: "application/json", maxOutputTokens: 4096 },
          }),
          signal: AbortSignal.timeout(Math.min(left, perCall)),
        });
        if (res.status === 429 || res.status === 503 || res.status >= 500) {
          busy = true;
          lastErr = new GeminiError(`Gemini ${model} returned ${res.status}`, res.status);
          await sleep(600);
          break; // next model
        }
        if (!res.ok) {
          const body = await res.text().catch(() => "");
          lastErr = new GeminiError(`Gemini ${model} returned ${res.status}: ${body.slice(0, 300)}`, 502);
          break; // e.g. 404 for a retired model name: try the next one
        }
        const data = await res.json();
        const parts: { text?: string; thought?: boolean }[] = data?.candidates?.[0]?.content?.parts ?? [];
        const text = parts.filter((p) => !p.thought).map((p) => p.text ?? "").join("");
        if (!text) throw new Error("Empty response from Gemini");
        return opts.schema.parse(JSON.parse(stripFences(text)));
      } catch (e) {
        lastErr = e;
        if ((e as Error)?.name === "TimeoutError" || (e as Error)?.name === "AbortError") {
          busy = true;
          break; // too slow: next model
        }
        // bad JSON or schema mismatch: retry once on the same model
      }
    }
  }

  console.error("gemini failed", lastErr);
  if (busy) throw new GeminiError("Google's AI is very busy right now. Press Retry grading in a few seconds.", 503);
  throw new GeminiError(`Could not get a valid grade from the AI: ${(lastErr as Error)?.message ?? "unknown error"}`);
}

function stripFences(s: string): string {
  return s.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
}
