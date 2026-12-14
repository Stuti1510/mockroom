# mock/room — AI mock interviewer

Practise technical (DBMS, OS, Computer Networks, OOP) and HR interviews out loud. The interviewer reads each question aloud, listens to your spoken answer, asks a follow-up on what you missed, and grades every answer against the facts a correct answer must contain.

## How grading stays precise

Every question in `lib/questions.ts` has **reference key points** (weighted 1 or 2), a list of **common misconceptions**, and a model answer. For each answer:

1. Gemini (temperature 0, JSON-only output validated with Zod) reports which key points you covered and which statements were technically wrong. It must **quote your exact words** as evidence for each.
2. The server **checks every quote against your transcript** (`lib/scoring.ts`). Points or errors backed by words you never said are thrown away, along with unknown point ids.
3. The score is computed by fixed rules, not by the model: `10 × (weight of verified points ÷ total weight) − 1.5 × verified errors`, floored at 0.
4. Filler words and speaking pace are counted from the transcript in code (`lib/metrics.ts`), with no AI.

Key points and model answers never reach the browser before you answer.

## Stack

Next.js (App Router) · TypeScript · Tailwind CSS · Gemini API · Web Speech API (speech-to-text and text-to-speech in the browser) · Vitest

## Run locally

```bash
npm install
cp .env.example .env.local   # then paste your key from https://aistudio.google.com/apikey
npm run dev
```

Voice answers need Chrome or Edge; other browsers can type answers.

```bash
npm test        # unit tests for scoring, evidence checks, metrics and the question bank
npm run build
```

## Deploy on Vercel

1. Import this repo in Vercel.
2. Add the environment variable `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`, default `gemini-flash-latest`).
3. Deploy. Set a spending cap for your key in Google AI Studio.

## Roadmap

- Resume-based questions (PDF upload)
- Eye-contact tracking with MediaPipe Face Landmarker, in the browser
- Accounts and saved history in Postgres (currently saved in your browser)
