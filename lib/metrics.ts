// Speech metrics computed directly from the transcript, with no AI involved.

const FILLER_PATTERNS: { label: string; re: RegExp }[] = [
  { label: "um", re: /\b(?:um+|umm+)\b/gi },
  { label: "uh", re: /\b(?:uh+|uhh+|erm+|er)\b/gi },
  { label: "hmm", re: /\bhm+\b/gi },
  { label: "basically", re: /\bbasically\b/gi },
  { label: "actually", re: /\bactually\b/gi },
  { label: "literally", re: /\bliterally\b/gi },
  { label: "you know", re: /\byou know\b(?!\s+(?:what|how|why|when|where|that|the|about|if))/gi },
  { label: "I mean", re: /\bi mean\b(?!\s+(?:that|it|the))/gi },
  { label: "kind of", re: /\bkind of\b(?=\s*[,.]|\s+like\b)/gi },
  { label: "sort of", re: /\bsort of\b(?=\s*[,.]|\s+like\b)/gi },
  // "like" only counts when used as a pause word: followed by a comma, or
  // repeated ("like like"). "Works like a stack" is not counted.
  { label: "like", re: /\blike(?=\s*,)|\blike(?=\s+like\b)/gi },
  { label: "so yeah", re: /\bso yeah\b/gi },
];

export type FillerReport = { total: number; byWord: Record<string, number> };

export function countFillers(text: string): FillerReport {
  const byWord: Record<string, number> = {};
  let total = 0;
  for (const { label, re } of FILLER_PATTERNS) {
    const n = (text.match(re) || []).length;
    if (n > 0) {
      byWord[label] = n;
      total += n;
    }
  }
  return { total, byWord };
}

export function wordCount(text: string): number {
  const m = text.trim().match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu);
  return m ? m.length : 0;
}

/** Words per minute. Returns null when the answer was typed or too short to measure. */
export function wordsPerMinute(text: string, speakingSeconds: number | null): number | null {
  if (!speakingSeconds || speakingSeconds < 5) return null;
  const w = wordCount(text);
  if (w < 10) return null;
  return Math.round((w / speakingSeconds) * 60);
}

export type PaceVerdict = "slow" | "good" | "fast" | "n/a";
export function paceVerdict(wpm: number | null): PaceVerdict {
  if (wpm == null) return "n/a";
  if (wpm < 110) return "slow";
  if (wpm > 170) return "fast";
  return "good";
}
