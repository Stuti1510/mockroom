import type { KeyPoint } from "./questions";
import type { CoveredPoint, ErrorFinding } from "./scoring";

export type Screen = "home" | "setup" | "interview" | "analysing" | "report";
export const SCREEN_ORDER: Screen[] = ["home", "setup", "interview", "analysing", "report"];

export type Settings = {
  round: "technical" | "hr";
  topic: string; // a technical topic, "Mixed", or "Behavioural"
  count: number;
  followUps: boolean;
  speakQuestions: boolean;
  lang: "en-IN" | "en-US" | "en-GB";
  camera: boolean;
};

export type PublicQuestion = { id: string; text: string; topic: string };

export type GradeResponse = {
  score: number;
  verdict: "correct" | "partly correct" | "incorrect" | "no answer";
  covered: CoveredPoint[];
  missed: KeyPoint[];
  errors: ErrorFinding[];
  feedback: string;
  followUp: { question: string; targets: string[] } | null;
  modelAnswer: string;
};

export type AnswerRecord = {
  questionId: string;
  asked: string;
  topic: string;
  isFollowUp: boolean;
  parent: number | null; // index of the main answer this follows up
  answer: string;
  mode: "voice" | "typed";
  speakingSec: number | null;
  fillers: { total: number; byWord: Record<string, number> };
  wpm: number | null;
  eyeContact: number | null; // % of answer time looking at the camera
  eyeSamples: number;
  grade: GradeResponse | null;
  error: string | null;
};

export type Session = {
  id: string;
  at: string;
  settings: Settings;
  answers: AnswerRecord[];
};
