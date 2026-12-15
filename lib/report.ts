import type { AnswerRecord } from "./types";

/** Average score of the graded main questions (follow-ups are shown separately). */
export function overallScore(answers: AnswerRecord[]): number | null {
  const main = answers.filter((a) => !a.isFollowUp && a.grade);
  if (!main.length) return null;
  return Math.round((main.reduce((s, a) => s + (a.grade?.score ?? 0), 0) / main.length) * 10) / 10;
}

export function totals(answers: AnswerRecord[]) {
  const byWord: Record<string, number> = {};
  let fillers = 0;
  let words = 0;
  let secs = 0;
  for (const a of answers) {
    fillers += a.fillers.total;
    for (const [w, n] of Object.entries(a.fillers.byWord)) byWord[w] = (byWord[w] ?? 0) + n;
    if (a.mode === "voice" && a.wpm && a.speakingSec) {
      words += (a.wpm * a.speakingSec) / 60;
      secs += a.speakingSec;
    }
  }
  const topFiller = Object.entries(byWord).sort((x, y) => y[1] - x[1])[0] ?? null;
  const avgWpm = secs >= 5 ? Math.round((words / secs) * 60) : null;
  let eyeW = 0;
  let eyeN = 0;
  for (const a of answers) if (a.eyeContact != null && a.eyeSamples) { eyeW += a.eyeContact * a.eyeSamples; eyeN += a.eyeSamples; }
  const eyeContact = eyeN ? Math.round(eyeW / eyeN) : null;
  const errors = answers.reduce((s, a) => s + (a.grade?.errors.length ?? 0), 0);
  return { fillers, topFiller, avgWpm, errors, eyeContact };
}
