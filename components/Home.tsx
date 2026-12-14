"use client";

import type { Session } from "@/lib/types";
import { overallScore } from "@/lib/report";

const MARQUEE = ["DBMS", "Operating Systems", "HR Round", "Computer Networks", "OOP", "ACID", "Deadlocks", "TCP vs UDP", "SOLID"];

export function Home({ onStart, history, onOpen }: { onStart: () => void; history: Session[]; onOpen: (s: Session) => void }) {
  return (
    <section className="flex-1 flex flex-col">
      <div className="max-w-[1200px] w-full mx-auto px-6 md:px-10 pt-16 pb-10 flex flex-wrap gap-12 items-center">
        <div className="flex-[999_1_520px] min-w-0 flex flex-col gap-7">
          <span className="r1 self-start text-[13px] font-semibold tracking-[.14em] uppercase bg-lav border border-[#c9c0ea] px-3.5 py-2 rounded-full">
            Placement season prep
          </span>
          <h1 className="r2 font-display font-bold text-[64px] md:text-[96px] leading-[.95] tracking-[-0.045em]">
            Walk in
            <br />
            <span className="bg-sage px-3.5 rounded-[20px]">ready.</span>
          </h1>
          <p className="r3 text-[19px] leading-relaxed text-mute max-w-[520px]">
            An AI interviewer that asks out loud, listens, follows up on what you missed, and checks every answer against the facts a correct answer needs.
          </p>
          <div className="r4 flex flex-wrap gap-3.5">
            <button type="button" onClick={onStart} className="min-h-15 px-8 rounded-full bg-ink text-paper text-[17px] font-bold flex items-center gap-2.5">
              Start a mock interview
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </button>
          </div>
        </div>
        <div className="r3 flex-[1_1_340px] min-w-0 relative h-[380px]" aria-hidden="true">
          <div className="absolute inset-[30px_40px] rounded-full bg-lav blur-[60px] opacity-90" />
          <div className="float absolute left-2.5 top-5 right-10 bg-paper border border-line rounded-[22px] p-5">
            <span className="text-xs font-semibold text-lav-deep">INTERVIEWER · FOLLOW-UP</span>
            <p className="mt-2.5 font-display text-[21px] leading-snug font-semibold">Why a B-tree index and not a hash index here?</p>
          </div>
          <div className="float absolute right-0 top-[190px] w-[200px] bg-peach rounded-[22px] p-5" style={{ animationDelay: ".8s", animationDuration: "6s" }}>
            <span className="text-[13px] font-semibold">Key points covered</span>
            <div className="font-display text-[52px] font-bold leading-none">3/4</div>
          </div>
          <div className="float absolute left-7 bottom-2.5 bg-paper border border-line rounded-[18px] px-4.5 py-4 flex items-center gap-3.5" style={{ animationDelay: ".4s" }}>
            <div className="flex items-center gap-[3px] h-8">
              {Array.from({ length: 12 }).map((_, i) => (
                <span key={i} className="eq-bar w-1 h-8 rounded-sm bg-[#8fb384]" style={{ animationDelay: `${-(i * 0.13) % 0.9}s` }} />
              ))}
            </div>
            <span className="text-sm text-[#3f3b35]">Listening…</span>
          </div>
        </div>
      </div>

      {history.length > 0 && (
        <div className="max-w-[1200px] w-full mx-auto px-6 md:px-10 pb-10">
          <h2 className="font-display text-2xl font-semibold mb-4">Your past interviews</h2>
          <div className="grid gap-3 grid-cols-[repeat(auto-fill,minmax(240px,1fr))]">
            {history.slice(0, 6).map((s) => (
              <button key={s.id} type="button" onClick={() => onOpen(s)} className="lift text-left bg-paper border border-line rounded-2xl p-4 flex flex-col gap-1">
                <span className="text-sm text-mute">{new Date(s.at).toLocaleString()}</span>
                <span className="font-semibold">{s.settings.round === "hr" ? "HR round" : `Technical · ${s.settings.topic}`}</span>
                <span className="font-display text-3xl font-bold">{overallScore(s.answers)?.toFixed(1) ?? "–"}<span className="text-base font-medium text-mute">/10</span></span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-auto border-y border-[#ddd8cf] overflow-hidden py-4.5" aria-hidden="true">
        <div className="flex gap-12 w-max animate-[marq_22s_linear_infinite] font-display text-[26px] font-semibold text-[#8a8378] whitespace-nowrap">
          {[...MARQUEE, ...MARQUEE].map((t, i) => (
            <span key={i}>{t} <span className="text-[#b4a6e6]">✦</span></span>
          ))}
        </div>
      </div>
    </section>
  );
}
