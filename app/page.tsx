"use client";

import { useCallback, useEffect, useState } from "react";
import { Home } from "@/components/Home";
import { Setup } from "@/components/Setup";
import { Interview } from "@/components/Interview";
import { Report } from "@/components/Report";
import { SCREEN_ORDER, type AnswerRecord, type PublicQuestion, type Screen, type Session, type Settings } from "@/lib/types";

const DEFAULT_SETTINGS: Settings = { round: "technical", topic: "DBMS", count: 3, followUps: true, speakQuestions: true, lang: "en-IN", camera: true };
const HISTORY_KEY = "mockroom.history.v1";

const FX: Record<Screen, string> = { home: "", setup: "", interview: "fx fxC", analysing: "fx fxD", report: "fx fxH" };
const FX_COLOR: Record<Screen, string> = { home: "#cde2ee", setup: "#dcd5f2", interview: "#cfe0c8", analysing: "#f5d3c0", report: "#f2e6ae" };

function loadHistory(): Session[] {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
  } catch {
    return [];
  }
}

export default function Page() {
  const [screen, setScreen] = useState<Screen>("home");
  const [dir, setDir] = useState<"L" | "R">("R");
  const [nonce, setNonce] = useState(0);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [questions, setQuestions] = useState<PublicQuestion[]>([]);
  const [session, setSession] = useState<Session | null>(null);
  const [history, setHistory] = useState<Session[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => setHistory(loadHistory()), []);

  const go = useCallback(
    (next: Screen) => {
      setDir(SCREEN_ORDER.indexOf(next) >= SCREEN_ORDER.indexOf(screen) ? "R" : "L");
      setScreen(next);
      setNonce((n) => n + 1);
      window.scrollTo({ top: 0 });
    },
    [screen]
  );

  const begin = useCallback(async () => {
    setLoadError(null);
    const topic = settings.round === "hr" ? "Behavioural" : settings.topic;
    try {
      const res = await fetch(`/api/questions?round=${settings.round}&topic=${encodeURIComponent(topic)}&count=${settings.count}`);
      const data = await res.json();
      if (!res.ok || !data.questions?.length) throw new Error("No questions available for that choice.");
      setQuestions(data.questions);
      go("interview");
    } catch (e) {
      setLoadError((e as Error).message || "Couldn't load questions.");
    }
  }, [settings, go]);

  const finish = useCallback(
    (answers: AnswerRecord[]) => {
      const s: Session = { id: crypto.randomUUID(), at: new Date().toISOString(), settings, answers };
      setSession(s);
      go("analysing");
      setTimeout(() => {
        const next = [s, ...loadHistory()].slice(0, 20);
        try { localStorage.setItem(HISTORY_KEY, JSON.stringify(next)); } catch { /* storage full or blocked */ }
        setHistory(next);
        setScreen("report");
        setDir("R");
        setNonce((n) => n + 1);
      }, 1600);
    },
    [settings, go]
  );

  const openSession = useCallback((s: Session) => { setSession(s); go("report"); }, [go]);

  const tabs: { label: string; id: Screen; enabled: boolean }[] = [
    { label: "Home", id: "home", enabled: true },
    { label: "Setup", id: "setup", enabled: true },
    { label: "Interview", id: "interview", enabled: screen === "interview" },
    { label: "Report", id: "report", enabled: !!session },
  ];

  const fxClass = screen === "home" || screen === "setup" ? `fx fx${dir}` : FX[screen];

  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden">
      <header className="relative z-50 flex flex-wrap items-center justify-between gap-4 px-6 md:px-10 py-4 border-b border-line bg-stone">
        <button type="button" onClick={() => go("home")} className="font-display font-bold text-[22px] tracking-tight min-h-11">
          mock<span className="text-lav-deep">/</span>room
        </button>
        <nav aria-label="Main" className="flex flex-wrap gap-1.5 bg-[#e4e0d8] p-1.5 rounded-full">
          {tabs.map((t) => {
            const on = screen === t.id || (t.id === "report" && screen === "analysing");
            return (
              <button
                key={t.id}
                type="button"
                disabled={!t.enabled}
                aria-current={on ? "page" : undefined}
                onClick={() => (t.id === "interview" ? undefined : go(t.id))}
                className={`min-h-10 px-4 rounded-full text-sm font-semibold transition-colors ${on ? "bg-ink text-paper" : "text-mute hover:text-ink disabled:opacity-40 disabled:hover:text-mute"}`}
              >
                {t.label}
              </button>
            );
          })}
        </nav>
        <button type="button" onClick={() => go("setup")} className="min-h-11 px-5 rounded-full border border-ink font-semibold text-sm">
          New interview
        </button>
      </header>

      <main key={`${screen}-${nonce}`} className="relative flex-1 flex flex-col">
        <div className={fxClass} style={{ background: FX_COLOR[screen] }} aria-hidden="true" />
        {screen === "home" && <Home onStart={() => go("setup")} history={history} onOpen={openSession} />}
        {screen === "setup" && <Setup settings={settings} onChange={setSettings} onBegin={begin} error={loadError} />}
        {screen === "interview" && <Interview settings={settings} questions={questions} onFinish={finish} onLeave={() => go("setup")} />}
        {screen === "analysing" && (
          <section className="flex-1 flex flex-col items-center justify-center gap-7 px-10 py-20 text-center">
            <div className="w-24 h-24 rounded-full border-[6px] border-line border-t-[#8fb384] border-r-[#b4a6e6] animate-[spin_.9s_linear_infinite]" aria-hidden="true" />
            <h1 className="r1 font-display text-5xl tracking-tight">Building your report…</h1>
            <p className="r2 text-mute text-lg">Every score comes from the key points you actually said</p>
          </section>
        )}
        {screen === "report" && session && <Report session={session} onAgain={begin} onSetup={() => go("setup")} />}
      </main>
    </div>
  );
}
