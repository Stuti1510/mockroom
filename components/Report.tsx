"use client";

import { useState } from "react";
import type { AnswerRecord, Session } from "@/lib/types";
import { overallScore, totals } from "@/lib/report";
import { paceVerdict } from "@/lib/metrics";

const VERDICT_STYLE: Record<string, string> = {
  correct: "bg-sage text-sage-deep",
  "partly correct": "bg-butter text-[#6b5a10]",
  incorrect: "bg-peach text-peach-deep",
  "no answer": "bg-line text-mute",
};

function headline(score: number | null) {
  if (score == null) return "Nothing could be graded this time.";
  if (score >= 8.5) return "Interview-ready on this topic.";
  if (score >= 6.5) return "Solid. A few gaps to close.";
  if (score >= 4) return "Getting there. Fill the missing points.";
  return "Revise this topic before the real thing.";
}

export function Report({ session, onAgain, onSetup }: { session: Session; onAgain: () => void; onSetup: () => void }) {
  const score = overallScore(session.answers);
  const t = totals(session.answers);
  const mains = session.answers.map((a, i) => ({ a, i })).filter(({ a }) => !a.isFollowUp);
  const pace = paceVerdict(t.avgWpm);

  return (
    <section className="flex-1">
      <div className="max-w-[1200px] mx-auto px-6 md:px-10 py-12 flex flex-col gap-7">
        <div className="flex flex-wrap gap-7 items-center">
          <div className="r1 relative w-[190px] h-[190px] shrink-0">
            <svg width="190" height="190" viewBox="0 0 36 36" role="img" aria-label={`Overall score ${score ?? 0} out of 10`}>
              <circle cx="18" cy="18" r="15.9" fill="none" stroke="#e2ddd4" strokeWidth="3" />
              <circle cx="18" cy="18" r="15.9" fill="none" stroke="#8fb384" strokeWidth="3" strokeLinecap="round" strokeDasharray={`${(score ?? 0) * 10} 100`} transform="rotate(-90 18 18)" style={{ animation: "ring 1.6s .4s cubic-bezier(.2,.8,.2,1) both" }} />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-[52px] font-bold leading-none">{score?.toFixed(1) ?? "–"}</span>
              <span className="text-[13px] text-mute">out of 10</span>
            </div>
          </div>
          <div className="r2 flex-[1_1_400px] flex flex-col gap-3">
            <span className="text-[13px] font-semibold tracking-[.14em] text-sage-deep">
              {session.settings.round === "hr" ? "HR ROUND" : `TECHNICAL · ${session.settings.topic.toUpperCase()}`} · {new Date(session.at).toLocaleDateString()}
            </span>
            <h1 className="font-display text-4xl md:text-[56px] leading-none tracking-[-0.04em]">{headline(score)}</h1>
            <p className="text-[16px] leading-relaxed text-mute max-w-[640px]">
              Each score is the share of required key points you actually said, minus 1.5 for every technical error. Every point and error below quotes your own words.
            </p>
          </div>
        </div>

        <div className="r3 grid gap-4 grid-cols-[repeat(auto-fit,minmax(220px,1fr))]">
          <Tile bg="bg-peach" k="Filler words" v={String(t.fillers)} note={t.topFiller ? `most used: "${t.topFiller[0]}" × ${t.topFiller[1]}` : "none detected"} />
          <Tile bg="bg-lav" k="Speaking pace" v={t.avgWpm ? `${t.avgWpm}` : "–"} note={t.avgWpm ? `words per minute · ${pace === "good" ? "comfortable (110–170)" : pace === "fast" ? "too fast, slow down" : "a little slow"}` : "only measured for spoken answers"} />
          <Tile bg="bg-sky" k="Eye contact" v={t.eyeContact != null ? `${t.eyeContact}%` : "–"} note={t.eyeContact == null ? "turn the camera on to measure" : t.eyeContact >= 70 ? "good, keep it up" : "look at the camera more"} />
          <Tile bg="bg-sage" k="Technical errors" v={String(t.errors)} note={t.errors ? "corrections below" : "no wrong statements found"} />
        </div>

        <div className="r4 flex flex-col gap-4">
          <h2 className="font-display text-2xl font-semibold">Answer by answer</h2>
          {mains.map(({ a, i }, n) => (
            <AnswerCard key={i} n={n + 1} a={a} followUps={session.answers.filter((f) => f.isFollowUp && f.parent === i)} />
          ))}
        </div>

        <div className="flex flex-wrap gap-3.5">
          <button type="button" onClick={onAgain} className="min-h-14 px-7 rounded-full bg-ink text-paper font-bold">Practise again</button>
          <button type="button" onClick={onSetup} className="min-h-14 px-6 rounded-full border border-line-2 bg-paper font-semibold">Change topic</button>
        </div>
      </div>
    </section>
  );
}

function Tile({ bg, k, v, note }: { bg: string; k: string; v: string; note: string }) {
  return (
    <div className={`lift ${bg} rounded-[22px] p-5.5 flex flex-col gap-1.5`}>
      <span className="text-sm">{k}</span>
      <span className="font-display text-[44px] font-bold leading-none">{v}</span>
      <span className="text-sm">{note}</span>
    </div>
  );
}

function AnswerCard({ n, a, followUps }: { n: number; a: AnswerRecord; followUps: AnswerRecord[] }) {
  const [open, setOpen] = useState(n === 1);
  const g = a.grade;
  return (
    <article className="bg-paper border border-line rounded-[22px] p-5 md:p-6 flex flex-col gap-4">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex items-start justify-between gap-4 text-left">
        <span className="flex flex-col gap-1">
          <span className="text-[13px] font-semibold text-mute">Q{n} · {a.topic}</span>
          <span className="text-[18px] font-semibold leading-snug">{a.asked}</span>
        </span>
        <span className="flex items-center gap-2 shrink-0">
          {g ? (
            <>
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${VERDICT_STYLE[g.verdict]}`}>{g.verdict}</span>
              <span className="font-display text-2xl font-bold">{g.score}<span className="text-sm text-mute">/10</span></span>
            </>
          ) : (
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-line text-mute">not graded</span>
          )}
        </span>
      </button>

      {open && (
        <div className="flex flex-col gap-4">
          <Block title="What you said">
            <p className="text-[15px] leading-relaxed text-[#3f3b35] whitespace-pre-wrap">{a.answer || "(no answer)"}</p>
            <p className="text-xs text-mute mt-2">
              {a.mode === "voice" ? `Spoken · ${a.speakingSec ?? 0}s${a.wpm ? ` · ${a.wpm} wpm` : ""}` : "Typed"} · {a.fillers.total} filler word{a.fillers.total === 1 ? "" : "s"}{a.eyeContact != null ? ` · ${a.eyeContact}% eye contact` : ""}
            </p>
          </Block>
          {a.error && <p className="bg-peach rounded-xl p-3 text-sm">This answer wasn't graded: {a.error}</p>}
          {g && (
            <>
              {g.feedback && <Block title="Feedback"><p className="text-[15px] leading-relaxed">{g.feedback}</p></Block>}
              {g.covered.length > 0 && (
                <Block title={`Covered (${g.covered.length})`}>
                  <ul className="flex flex-col gap-2">
                    {g.covered.map((c) => (
                      <li key={c.id} className="text-[15px] leading-snug flex gap-2">
                        <span className="text-sage-deep font-bold" aria-hidden="true">✓</span>
                        <span>{c.text}<span className="block text-sm text-mute italic">You said: “{c.evidence}”</span></span>
                      </li>
                    ))}
                  </ul>
                </Block>
              )}
              {g.missed.length > 0 && (
                <Block title={`Missed (${g.missed.length})`}>
                  <ul className="flex flex-col gap-2">
                    {g.missed.map((m) => (
                      <li key={m.id} className="text-[15px] leading-snug flex gap-2"><span className="text-peach-deep font-bold" aria-hidden="true">–</span><span>{m.text}</span></li>
                    ))}
                  </ul>
                </Block>
              )}
              {g.errors.length > 0 && (
                <Block title="Technical errors">
                  <ul className="flex flex-col gap-3">
                    {g.errors.map((e, k) => (
                      <li key={k} className="text-[15px] leading-snug bg-peach/60 rounded-xl p-3">
                        <span className="block italic">“{e.quote}”</span>
                        <span className="block mt-1"><strong>Correct:</strong> {e.correction}</span>
                      </li>
                    ))}
                  </ul>
                </Block>
              )}
              <details className="bg-stone rounded-xl p-4">
                <summary className="cursor-pointer font-semibold text-[15px] min-h-6">See a strong answer</summary>
                <p className="mt-3 text-[15px] leading-relaxed">{g.modelAnswer}</p>
              </details>
            </>
          )}
          {followUps.map((f, k) => (
            <div key={k} className="border-l-4 border-lav pl-4 flex flex-col gap-2">
              <span className="text-[13px] font-semibold text-lav-deep">Follow-up</span>
              <span className="font-semibold">{f.asked}</span>
              <p className="text-[15px] text-[#3f3b35]">{f.answer || "(no answer)"}</p>
              {f.grade && (
                <p className="text-sm">
                  <strong>{f.grade.score}/10 on the points it probed.</strong> {f.grade.feedback}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </article>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-[13px] font-semibold tracking-[.08em] uppercase text-mute">{title}</h3>
      {children}
    </div>
  );
}
