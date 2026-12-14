// Turns the model's raw judgement into a score using fixed rules, after
// checking every claim it makes against the candidate's actual words.

import type { KeyPoint } from "./questions";
import type { RawGrade } from "./schema";

export type CoveredPoint = { id: string; text: string; evidence: string };
export type ErrorFinding = { quote: string; correction: string };

export type Grade = {
  score: number; // 0–10, one decimal
  verdict: "correct" | "partly correct" | "incorrect" | "no answer";
  covered: CoveredPoint[];
  missed: KeyPoint[];
  errors: ErrorFinding[];
  feedback: string;
  followUp: { question: string; targets: string[] } | null;
};

export function normalise(s: string): string {
  return s
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[^\p{L}\p{N}'\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * True when the quoted evidence really appears in the answer. Speech-to-text
 * and the model may differ in punctuation, so we compare normalised text and
 * accept a quote if at least 85% of its words appear in order in the answer.
 */
export function evidenceFound(quote: string, answer: string): boolean {
  const q = normalise(quote);
  const a = normalise(answer);
  if (!q || q.split(" ").length < 2) return false;
  if (a.includes(q)) return true;
  const qw = q.split(" ");
  const aw = a.split(" ");
  let best = 0;
  for (let start = 0; start < aw.length; start++) {
    let i = 0;
    for (let j = start; j < aw.length && i < qw.length; j++) {
      if (aw[j] === qw[i]) i++;
      else if (j - start > qw.length * 1.5) break;
    }
    best = Math.max(best, i);
    if (best === qw.length) break;
  }
  return best / qw.length >= 0.85;
}

const ERROR_PENALTY = 1.5;

export function scoreAnswer(answer: string, keyPoints: KeyPoint[], raw: RawGrade): Grade {
  const words = normalise(answer).split(" ").filter(Boolean).length;
  if (words < 3) {
    return { score: 0, verdict: "no answer", covered: [], missed: keyPoints, errors: [], feedback: "No answer was given, so nothing could be graded.", followUp: null };
  }

  const valid = new Map(keyPoints.map((k) => [k.id, k]));
  const covered: CoveredPoint[] = [];
  const seen = new Set<string>();
  for (const c of raw.covered) {
    const kp = valid.get(c.pointId);
    if (!kp || seen.has(kp.id)) continue; // unknown or duplicate point id
    if (!evidenceFound(c.evidence, answer)) continue; // model cited words the candidate never said
    seen.add(kp.id);
    covered.push({ id: kp.id, text: kp.text, evidence: c.evidence });
  }
  const missed = keyPoints.filter((k) => !seen.has(k.id));

  // An error only counts if the quoted statement is really in the answer.
  const errors: ErrorFinding[] = raw.errors.filter((e) => evidenceFound(e.quote, answer)).slice(0, 4);

  const total = keyPoints.reduce((s, k) => s + k.weight, 0);
  const got = covered.reduce((s, c) => s + (valid.get(c.id)?.weight ?? 0), 0);
  const base = total === 0 ? 0 : (got / total) * 10;
  const score = Math.max(0, Math.round((base - errors.length * ERROR_PENALTY) * 10) / 10);

  const verdict: Grade["verdict"] = score >= 8 && errors.length === 0 ? "correct" : score >= 4 ? "partly correct" : "incorrect";

  return {
    score,
    verdict,
    covered,
    missed,
    errors,
    feedback: raw.feedback.trim(),
    followUp: raw.followUp && raw.followUp.question.trim() ? raw.followUp : null,
  };
}
