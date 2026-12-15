"use client";

import type { Settings } from "@/lib/types";
import { useSpeechSupport } from "./useSpeech";

const ROUNDS = [
  { id: "technical" as const, num: "01", name: "Technical", desc: "DBMS, OS, networks and OOP. Graded against the facts a correct answer must include." },
  { id: "hr" as const, num: "02", name: "HR", desc: "Behavioural questions graded on structure: situation, action, result and what you learned." },
];
const TOPICS = ["DBMS", "Operating Systems", "Computer Networks", "OOP", "Mixed"];

export function Setup({ settings, onChange, onBegin, error }: { settings: Settings; onChange: (s: Settings) => void; onBegin: () => void; error: string | null }) {
  const support = useSpeechSupport();
  const set = (patch: Partial<Settings>) => onChange({ ...settings, ...patch });

  return (
    <section className="flex-1">
      <div className="max-w-[1100px] mx-auto px-6 md:px-10 py-14 flex flex-col gap-8">
        <div className="r1 flex flex-col gap-2.5">
          <span className="text-[13px] font-semibold tracking-[.14em] text-lav-deep">SET UP YOUR INTERVIEW</span>
          <h1 className="font-display text-5xl md:text-6xl leading-none tracking-[-0.04em]">Pick your round.</h1>
        </div>

        <div className="r2 grid gap-4.5 grid-cols-[repeat(auto-fit,minmax(280px,1fr))]">
          {ROUNDS.map((r) => {
            const on = settings.round === r.id;
            return (
              <button
                key={r.id}
                type="button"
                aria-pressed={on}
                onClick={() => set({ round: r.id })}
                className={`lift text-left min-h-[190px] p-6 rounded-3xl border-2 flex flex-col gap-3 ${on ? "bg-lav border-[#8e7fd0]" : "bg-paper border-line"}`}
              >
                <span className="font-display text-[44px] font-bold leading-none">{r.num}</span>
                <span className="text-[22px] font-bold">{r.name}</span>
                <span className="text-[15px] leading-normal text-[#3f3b35]">{r.desc}</span>
              </button>
            );
          })}
        </div>

        {settings.round === "technical" && (
          <fieldset className="r3 flex flex-col gap-3">
            <legend className="text-[15px] font-semibold mb-3">Topic</legend>
            <div className="flex flex-wrap gap-2.5">
              {TOPICS.map((t) => {
                const on = settings.topic === t;
                return (
                  <button key={t} type="button" aria-pressed={on} onClick={() => set({ topic: t })} className={`min-h-11 px-4.5 rounded-full border text-[15px] font-semibold ${on ? "bg-sage border-[#7fa374]" : "bg-paper border-line-2"}`}>
                    {t}
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}

        <div className="r3 grid gap-4 grid-cols-[repeat(auto-fit,minmax(240px,1fr))]">
          <label className="bg-paper border border-line rounded-2xl p-4 flex flex-col gap-2">
            <span className="text-sm font-semibold">Number of questions</span>
            <select value={settings.count} onChange={(e) => set({ count: Number(e.target.value) })} className="min-h-11 rounded-xl border border-line-2 bg-stone px-3">
              {[3, 4, 5].map((n) => <option key={n} value={n}>{n} questions</option>)}
            </select>
          </label>
          <label className="bg-paper border border-line rounded-2xl p-4 flex flex-col gap-2">
            <span className="text-sm font-semibold">Your accent (for voice input)</span>
            <select value={settings.lang} onChange={(e) => set({ lang: e.target.value as Settings["lang"] })} className="min-h-11 rounded-xl border border-line-2 bg-stone px-3">
              <option value="en-IN">English (India)</option>
              <option value="en-US">English (US)</option>
              <option value="en-GB">English (UK)</option>
            </select>
          </label>
          <div className="bg-paper border border-line rounded-2xl p-4 flex flex-col gap-3">
            <label className="flex items-center gap-3 min-h-8">
              <input type="checkbox" checked={settings.followUps} onChange={(e) => set({ followUps: e.target.checked })} className="w-5 h-5 accent-[#5b4fa0]" />
              <span className="text-sm font-semibold">Ask follow-up questions</span>
            </label>
            <label className="flex items-center gap-3 min-h-8">
              <input type="checkbox" checked={settings.speakQuestions} onChange={(e) => set({ speakQuestions: e.target.checked })} className="w-5 h-5 accent-[#5b4fa0]" />
              <span className="text-sm font-semibold">Read questions aloud</span>
            </label>
            <label className="flex items-center gap-3 min-h-8">
              <input type="checkbox" checked={settings.camera} onChange={(e) => set({ camera: e.target.checked })} className="w-5 h-5 accent-[#5b4fa0]" />
              <span className="text-sm font-semibold">Track eye contact (camera stays on your device)</span>
            </label>
          </div>
        </div>

        {support.checked && !support.stt && (
          <p className="r4 bg-peach rounded-2xl p-4 text-[15px]">
            Voice answers need Chrome or Edge. In this browser you can still type your answers.
          </p>
        )}
        {error && <p role="alert" className="bg-peach rounded-2xl p-4 text-[15px] text-peach-deep font-semibold">{error}</p>}

        <div className="r4 flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#ddd8cf]">
          <span className="text-[15px] text-mute">About {settings.count * 2} minutes · microphone recommended</span>
          <button type="button" onClick={onBegin} className="min-h-15 px-8 rounded-full bg-ink text-paper text-[17px] font-bold">
            Enter the room →
          </button>
        </div>
      </div>
    </section>
  );
}
