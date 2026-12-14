"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// Minimal typings for the Web Speech API, which TypeScript's DOM lib omits.
type SRResult = { isFinal: boolean; 0: { transcript: string } };
type SREvent = { resultIndex: number; results: ArrayLike<SRResult> };
type SR = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SREvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

function getRecognitionCtor(): (new () => SR) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function useSpeechSupport() {
  const [support, setSupport] = useState({ stt: false, tts: false, checked: false });
  useEffect(() => {
    setSupport({ stt: !!getRecognitionCtor(), tts: "speechSynthesis" in window, checked: true });
  }, []);
  return support;
}

/**
 * Continuous speech-to-text. Chrome stops recognition after a pause, so we
 * restart it automatically until the user presses stop. Speaking time is the
 * wall-clock time between start and stop.
 */
export function useRecognition(lang: string) {
  const [listening, setListening] = useState(false);
  const [finalText, setFinalText] = useState("");
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<SR | null>(null);
  const wantRef = useRef(false);
  const startedAt = useRef<number | null>(null);
  const elapsed = useRef(0);

  const start = useCallback(() => {
    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      setError("Voice input isn't supported in this browser. Use Chrome or Edge, or type your answer.");
      return;
    }
    setError(null);
    const rec = new Ctor();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (e) => {
      let fin = "";
      let inter = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) fin += r[0].transcript;
        else inter += r[0].transcript;
      }
      if (fin) setFinalText((t) => (t ? t.trimEnd() + " " : "") + fin.trim());
      setInterim(inter);
    };
    rec.onerror = (e) => {
      if (e.error === "no-speech" || e.error === "aborted") return;
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        wantRef.current = false;
        setError("Microphone access was blocked. Allow it in the address bar, or type your answer.");
      } else {
        setError(`Voice input error: ${e.error}`);
      }
    };
    rec.onend = () => {
      setInterim("");
      if (wantRef.current) {
        try { rec.start(); } catch { /* already restarting */ }
      } else {
        setListening(false);
      }
    };
    recRef.current = rec;
    wantRef.current = true;
    startedAt.current = Date.now();
    try {
      rec.start();
      setListening(true);
    } catch {
      setError("Couldn't start the microphone. Try again.");
    }
  }, [lang]);

  const stop = useCallback(() => {
    wantRef.current = false;
    if (startedAt.current) {
      elapsed.current += (Date.now() - startedAt.current) / 1000;
      startedAt.current = null;
    }
    recRef.current?.stop();
    setListening(false);
  }, []);

  const reset = useCallback(() => {
    wantRef.current = false;
    recRef.current?.abort();
    recRef.current = null;
    startedAt.current = null;
    elapsed.current = 0;
    setFinalText("");
    setInterim("");
    setListening(false);
    setError(null);
  }, []);

  useEffect(() => () => { wantRef.current = false; recRef.current?.abort(); }, []);

  const speakingSeconds = () => elapsed.current + (startedAt.current ? (Date.now() - startedAt.current) / 1000 : 0);

  return { listening, finalText, setFinalText, interim, error, start, stop, reset, speakingSeconds };
}

export function speak(text: string, lang: string, onEnd?: () => void) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    onEnd?.();
    return;
  }
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  u.rate = 1;
  const voices = window.speechSynthesis.getVoices();
  const v = voices.find((x) => x.lang === lang) ?? voices.find((x) => x.lang.startsWith("en"));
  if (v) u.voice = v;
  let done = false;
  const finish = () => { if (!done) { done = true; onEnd?.(); } };
  u.onend = finish;
  u.onerror = finish;
  // Some browsers never fire onend; fall back after a generous estimate.
  setTimeout(finish, Math.max(4000, text.length * 90));
  window.speechSynthesis.speak(u);
}

export function stopSpeaking() {
  if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
}
