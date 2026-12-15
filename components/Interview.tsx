"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { AnswerRecord, GradeResponse, PublicQuestion, Settings } from "@/lib/types";
import { countFillers, paceVerdict, wordsPerMinute } from "@/lib/metrics";
import { speak, stopSpeaking, useRecognition, useSpeechSupport } from "./useSpeech";
import { useEyeContact } from "./useEyeContact";

type Item = { questionId: string; asked: string; topic: string; followUp: { question: string; targets: string[] } | null; parent: number | null };
type Phase = "asking" | "ready" | "listening" | "review" | "grading";

export function Interview({ settings, questions, onFinish, onLeave }: { settings: Settings; questions: PublicQuestion[]; onFinish: (a: AnswerRecord[]) => void; onLeave: () => void }) {
  const support = useSpeechSupport();
  const rec = useRecognition(settings.lang);
  const [queue, setQueue] = useState<Item[]>(() => questions.map((q) => ({ questionId: q.id, asked: q.text, topic: q.topic, followUp: null, parent: null })));
  const [idx, setIdx] = useState(0);
  const [phase, setPhase] = useState<Phase>("asking");
  const [answers, setAnswers] = useState<AnswerRecord[]>([]);
  const [typed, setTyped] = useState(false);
  const [gradeError, setGradeError] = useState<string | null>(null);
  const [clock, setClock] = useState(0);
  const [camOn, setCamOn] = useState(settings.camera);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const eye = useEyeContact(videoRef, camOn, phase === "listening" && !typed);

  const item = queue[idx];
  const mainNumber = queue.slice(0, idx + 1).filter((q) => q.parent === null).length;
  const mainTotal = questions.length;

  // Ask the question (read aloud if enabled).
  useEffect(() => {
    if (!item) return;
    rec.reset();
    eye.reset();
    setTyped(!support.stt && support.checked);
    setGradeError(null);
    setClock(0);
    if (settings.speakQuestions && support.tts) {
      setPhase("asking");
      speak(item.asked, settings.lang, () => setPhase((p) => (p === "asking" ? "ready" : p)));
    } else {
      setPhase("ready");
    }
    return () => stopSpeaking();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, support.checked]);

  // Answer timer.
  useEffect(() => {
    if (phase !== "listening") return;
    const t = setInterval(() => setClock((c) => c + 1), 1000);
    return () => clearInterval(t);
  }, [phase]);

  // Optional camera preview. Video never leaves the browser.
  useEffect(() => {
    if (!camOn) {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      return;
    }
    let cancelled = false;
    navigator.mediaDevices?.getUserMedia({ video: true }).then((s) => {
      if (cancelled) return s.getTracks().forEach((t) => t.stop());
      streamRef.current = s;
      if (videoRef.current) videoRef.current.srcObject = s;
    }).catch(() => setCamOn(false));
    return () => { cancelled = true; };
  }, [camOn]);
  useEffect(() => () => streamRef.current?.getTracks().forEach((t) => t.stop()), []);

  const startAnswer = () => {
    stopSpeaking();
    setPhase("listening");
    if (!typed) rec.start();
  };
  const stopAnswer = () => {
    rec.stop();
    setPhase("review");
  };

  const answerText = (rec.finalText + (rec.interim ? " " + rec.interim : "")).trim();

  const submit = useCallback(async (retry?: AnswerRecord) => {
    if (!item) return;
    rec.stop();
    const text = retry ? retry.answer : rec.finalText.trim();
    const mode: "voice" | "typed" = retry ? retry.mode : typed ? "typed" : "voice";
    const speakingSec = retry ? retry.speakingSec : mode === "voice" ? Math.round(rec.speakingSeconds()) : null;
    const ec = retry ? { pct: retry.eyeContact, samples: retry.eyeSamples } : eye.take();
    const record: AnswerRecord = {
      questionId: item.questionId,
      asked: item.asked,
      topic: item.topic,
      isFollowUp: !!item.followUp,
      parent: item.parent,
      answer: text,
      mode,
      speakingSec,
      fillers: countFillers(text),
      wpm: mode === "voice" ? wordsPerMinute(text, speakingSec) : null,
      eyeContact: mode === "voice" ? ec.pct : null,
      eyeSamples: ec.samples,
      grade: null,
      error: null,
    };
    setPhase("grading");
    setGradeError(null);
    let grade: GradeResponse | null = null;
    try {
      const res = await fetch("/api/grade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId: item.questionId, followUp: item.followUp, answer: text, allowFollowUp: settings.followUps && !item.followUp }),
      });
      const raw = await res.text();
      let data: (GradeResponse & { error?: string }) | null = null;
      try { data = JSON.parse(raw); } catch { /* the host returned a plain-text error, e.g. a timeout */ }
      if (!res.ok || !data) throw new Error(data?.error || (res.status === 504 || !data ? "Grading took too long. Press Retry grading." : "Grading failed"));
      grade = data;
    } catch (e) {
      record.error = (e as Error).message;
      setGradeError(record.error);
      setAnswers((a) => [...a.filter((x) => x !== retry), record]);
      setPhase("review");
      return;
    }
    record.grade = grade;
    const myIndex = answers.filter((x) => x !== retry).length;
    const nextAnswers = [...answers.filter((x) => x !== retry), record];
    setAnswers(nextAnswers);

    let nextQueue = queue;
    if (grade?.followUp && settings.followUps && !item.followUp) {
      nextQueue = [...queue.slice(0, idx + 1), { questionId: item.questionId, asked: grade.followUp.question, topic: item.topic, followUp: grade.followUp, parent: myIndex }, ...queue.slice(idx + 1)];
      setQueue(nextQueue);
    }
    if (idx + 1 < nextQueue.length) setIdx(idx + 1);
    else onFinish(nextAnswers);
  }, [item, rec, eye, typed, settings.followUps, answers, queue, idx, onFinish]);

  const skipAfterError = () => {
    if (idx + 1 < queue.length) setIdx(idx + 1);
    else onFinish(answers);
  };

  if (!item) return null;
  const lastError = gradeError ? answers[answers.length - 1] : null;
  const live = countFillers(answerText);
  const liveWpm = phase === "listening" && !typed ? wordsPerMinute(answerText, rec.speakingSeconds()) : null;
  const mm = Math.floor(clock / 60);
  const ss = String(clock % 60).padStart(2, "0");
  const orbBusy = phase === "asking" || phase === "grading";

  return (
    <section className="flex-1 flex flex-col">
      <div className="max-w-[1200px] w-full mx-auto px-6 md:px-10 py-9 flex flex-wrap gap-8 flex-1">
        <div className="flex-[999_1_560px] min-w-0 flex flex-col items-center gap-6 text-center">
          <div className="relative w-[170px] h-[170px] flex items-center justify-center" aria-hidden="true">
            <div className="absolute inset-0 rounded-full border-2 border-[#b7d0ad]" style={{ animation: orbBusy ? "pulse-ring 1.6s ease-in-out infinite" : "pulse-ring 3.2s ease-in-out infinite" }} />
            <div className="absolute inset-[24px] rounded-full border-2 border-[#9dbe91]" style={{ animation: "pulse-ring 2.4s .4s ease-in-out infinite" }} />
            <div className="w-[78px] h-[78px] rounded-full bg-[#b4a6e6] shadow-[0_0_80px_#dcd5f2]" />
          </div>

          <span className="r1 text-[13px] font-semibold tracking-[.14em] text-sage-deep">
            {item.followUp ? `FOLLOW-UP ON QUESTION ${mainNumber}` : `QUESTION ${mainNumber} OF ${mainTotal}`} · {item.topic.toUpperCase()}
          </span>
          <h1 className="r2 font-display text-3xl md:text-[40px] leading-[1.15] tracking-[-0.025em] max-w-[760px]">{item.asked}</h1>

          <p className="text-sm text-mute min-h-5" aria-live="polite">
            {phase === "asking" && "Interviewer is speaking…"}
            {phase === "ready" && (typed ? "Type your answer, then submit." : "Press Start answering and speak naturally.")}
            {phase === "listening" && !typed && "Listening. Press Stop when you're done."}
            {phase === "review" && "Check the text below (fix any misheard words), then submit."}
            {phase === "grading" && "Checking your answer against the key points…"}
          </p>

          {(phase === "listening" || phase === "review" || (phase === "ready" && typed)) && (
            <div className="w-full max-w-[760px] text-left">
              {typed || phase === "review" ? (
                <>
                  <label htmlFor="answer" className="text-sm font-semibold">Your answer</label>
                  <textarea
                    id="answer"
                    value={rec.finalText}
                    onChange={(e) => { rec.setFinalText(e.target.value); if (typed && phase === "ready") setPhase("listening"); }}
                    rows={6}
                    className="mt-1.5 w-full rounded-2xl border border-line-2 bg-paper p-4 text-[16px] leading-relaxed"
                    placeholder="Type your answer here…"
                  />
                </>
              ) : (
                <div className="rounded-2xl border border-line bg-paper p-4 min-h-[120px] text-[16px] leading-relaxed">
                  {rec.finalText}
                  {rec.interim && <span className="text-mute"> {rec.interim}</span>}
                  {!answerText && <span className="text-mute">Start speaking…</span>}
                </div>
              )}
            </div>
          )}

          {phase === "listening" && !typed && (
            <div className="flex items-center gap-1 h-10" aria-hidden="true">
              {Array.from({ length: 14 }).map((_, i) => (
                <span key={i} className="eq-bar w-1.5 h-10 rounded bg-[#b4a6e6]" style={{ animationDelay: `${-(i * 0.13) % 0.9}s`, animationDuration: ".9s" }} />
              ))}
            </div>
          )}

          {rec.error && <p role="alert" className="bg-peach rounded-xl px-4 py-3 text-sm">{rec.error}</p>}
          {gradeError && (
            <div role="alert" className="bg-peach rounded-2xl p-4 text-sm max-w-[760px] flex flex-col gap-3 items-center">
              <span><strong>Couldn't grade this answer:</strong> {gradeError}</span>
              <div className="flex gap-2 flex-wrap justify-center">
                <button type="button" onClick={() => lastError && submit(lastError)} className="min-h-11 px-5 rounded-full bg-ink text-paper font-semibold">Retry grading</button>
                <button type="button" onClick={skipAfterError} className="min-h-11 px-5 rounded-full border border-line-2 bg-paper font-semibold">Skip it</button>
              </div>
            </div>
          )}

          <div className="flex flex-wrap justify-center gap-3">
            <button type="button" onClick={() => { stopSpeaking(); rec.reset(); onLeave(); }} className="min-h-14 px-6 rounded-full border border-line-2 bg-paper font-semibold">Leave</button>
            {(phase === "asking" || phase === "ready") && settings.speakQuestions && support.tts && (
              <button type="button" onClick={() => { setPhase("asking"); speak(item.asked, settings.lang, () => setPhase((p) => (p === "asking" ? "ready" : p))); }} className="min-h-14 px-6 rounded-full border border-line-2 bg-paper font-semibold">Repeat question</button>
            )}
            {(phase === "asking" || phase === "ready") && !typed && (
              <button type="button" onClick={startAnswer} className="min-h-14 px-8 rounded-full bg-ink text-paper font-bold">Start answering</button>
            )}
            {phase === "listening" && !typed && (
              <button type="button" onClick={stopAnswer} className="min-h-14 px-8 rounded-full bg-ink text-paper font-bold">Stop</button>
            )}
            {(phase === "review" || (typed && (phase === "listening" || phase === "ready"))) && !gradeError && (
              <button type="button" disabled={!rec.finalText.trim()} onClick={() => submit()} className="min-h-14 px-8 rounded-full bg-ink text-paper font-bold disabled:opacity-40">Submit answer</button>
            )}
            {phase === "review" && !typed && !gradeError && (
              <button type="button" onClick={() => { setPhase("listening"); rec.start(); }} className="min-h-14 px-6 rounded-full border border-line-2 bg-paper font-semibold">Keep talking</button>
            )}
            {phase !== "grading" && support.stt && (phase === "ready" || phase === "asking") && (
              <button type="button" onClick={() => setTyped((t) => !t)} className="min-h-14 px-5 rounded-full text-mute font-semibold underline underline-offset-4">
                {typed ? "Answer by voice instead" : "Type instead"}
              </button>
            )}
            {phase === "grading" && (
              <span className="min-h-14 px-6 inline-flex items-center gap-3 font-semibold">
                <span className="w-5 h-5 rounded-full border-[3px] border-line border-t-ink animate-[spin_.8s_linear_infinite]" aria-hidden="true" /> Grading…
              </span>
            )}
          </div>
        </div>

        <aside className="r3 flex-[1_1_280px] min-w-0 flex flex-col gap-3.5">
          <div className="h-[190px] rounded-[22px] bg-paper border border-line relative overflow-hidden flex items-center justify-center">
            {camOn ? (
              <video ref={videoRef} autoPlay muted playsInline className="absolute inset-0 w-full h-full object-cover -scale-x-100" />
            ) : (
              <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="#b9b2a6" strokeWidth="1.2" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>
            )}
            <button type="button" onClick={() => setCamOn((c) => !c)} className="absolute left-3 top-3 text-xs font-semibold bg-ink/80 text-paper px-3 py-1.5 rounded-full min-h-8">
              {camOn ? "Camera off" : "Camera on"}
            </button>
            {camOn && eye.status === "ready" && eye.lookingNow !== null && (
              <span className={`absolute left-3 bottom-3 text-xs font-semibold px-3 py-1.5 rounded-full ${eye.lookingNow ? "bg-sage text-sage-deep" : "bg-peach text-peach-deep"}`}>
                {eye.lookingNow ? "Looking at camera" : "Look at the camera"}
              </span>
            )}
            {camOn && eye.status === "loading" && <span className="absolute left-3 bottom-3 text-xs font-semibold px-3 py-1.5 rounded-full bg-paper/90">Loading eye tracking…</span>}
            {phase === "listening" && (
              <span className="absolute right-3 bottom-3 font-display text-[22px] font-bold tabular-nums bg-paper/85 px-2 rounded-lg">{mm}:{ss}</span>
            )}
          </div>
          <Stat k="Filler words" v={String(live.total)} tone={live.total > 3 ? "text-peach-deep" : "text-ink"} />
          <Stat k="Pace" v={liveWpm ? `${liveWpm} wpm` : "–"} tone={paceVerdict(liveWpm) === "good" ? "text-sage-deep" : "text-ink"} />
          <Stat k="Eye contact" v={!camOn ? "camera off" : eye.status === "error" ? "unavailable" : eye.livePct != null ? `${eye.livePct}%` : "–"} tone={eye.livePct != null && eye.livePct >= 70 ? "text-sage-deep" : "text-ink"} />
          <Stat k="Answered" v={`${answers.filter((a) => a.grade && !a.isFollowUp).length} / ${mainTotal}`} tone="text-ink" />
          <p className="text-xs text-mute leading-relaxed px-1">Eye tracking runs in your browser and video never leaves your device. Only your answer text is sent to the grader.</p>
        </aside>
      </div>
    </section>
  );
}

function Stat({ k, v, tone }: { k: string; v: string; tone: string }) {
  return (
    <div className="bg-paper border border-line rounded-[18px] px-4.5 py-4 flex items-center justify-between">
      <span className="text-sm text-mute">{k}</span>
      <span className={`font-display text-2xl font-bold ${tone}`}>{v}</span>
    </div>
  );
}
