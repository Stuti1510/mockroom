"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { eyeContactPct, headAngles, isLookingAtCamera, type GazeCounts } from "@/lib/gaze";

const WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0/wasm";
const MODEL_URL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const SAMPLE_MS = 200;

type Landmarker = {
  detectForVideo: (v: HTMLVideoElement, ts: number) => {
    facialTransformationMatrixes: { data: number[] }[];
    faceBlendshapes: { categories: { categoryName: string; score: number }[] }[];
  };
  close: () => void;
};

/**
 * Runs MediaPipe Face Landmarker in the browser on the camera preview.
 * Nothing is uploaded: only the counts leave this hook.
 * `recording` controls whether frames are counted (only while answering).
 */
export function useEyeContact(videoRef: RefObject<HTMLVideoElement | null>, enabled: boolean, recording: boolean) {
  const [status, setStatus] = useState<"off" | "loading" | "ready" | "error">("off");
  const [livePct, setLivePct] = useState<number | null>(null);
  const [lookingNow, setLookingNow] = useState<boolean | null>(null);
  const lmRef = useRef<Landmarker | null>(null);
  const counts = useRef<GazeCounts>({ samples: 0, looking: 0, noFace: 0 });
  const recordingRef = useRef(recording);
  recordingRef.current = recording;

  // Load the model once the camera is turned on.
  useEffect(() => {
    if (!enabled) {
      setStatus("off");
      setLookingNow(null);
      return;
    }
    if (lmRef.current) {
      setStatus("ready");
      return;
    }
    let cancelled = false;
    setStatus("loading");
    (async () => {
      try {
        const { FaceLandmarker, FilesetResolver } = await import("@mediapipe/tasks-vision");
        const fileset = await FilesetResolver.forVisionTasks(WASM_URL);
        const make = (delegate: "GPU" | "CPU") =>
          FaceLandmarker.createFromOptions(fileset, {
            baseOptions: { modelAssetPath: MODEL_URL, delegate },
            runningMode: "VIDEO",
            numFaces: 1,
            outputFaceBlendshapes: true,
            outputFacialTransformationMatrixes: true,
          });
        const lm = await make("GPU").catch(() => make("CPU"));
        if (cancelled) return lm.close();
        lmRef.current = lm as unknown as Landmarker;
        setStatus("ready");
      } catch (e) {
        console.error("eye tracking failed to load", e);
        if (!cancelled) setStatus("error");
      }
    })();
    return () => { cancelled = true; };
  }, [enabled]);

  // Sample frames.
  useEffect(() => {
    if (status !== "ready" || !enabled) return;
    const t = setInterval(() => {
      const v = videoRef.current;
      const lm = lmRef.current;
      if (!v || !lm || v.readyState < 2 || v.videoWidth === 0) return;
      let looking = false;
      let face = false;
      try {
        const r = lm.detectForVideo(v, performance.now());
        const m = r.facialTransformationMatrixes?.[0]?.data;
        const cats = r.faceBlendshapes?.[0]?.categories ?? [];
        if (m) {
          face = true;
          const blend: Record<string, number> = {};
          for (const c of cats) blend[c.categoryName] = c.score;
          looking = isLookingAtCamera(headAngles(m), blend);
        }
      } catch {
        return;
      }
      setLookingNow(face ? looking : false);
      if (recordingRef.current) {
        const c = counts.current;
        c.samples++;
        if (looking) c.looking++;
        if (!face) c.noFace++;
        setLivePct(eyeContactPct(c));
      }
    }, SAMPLE_MS);
    return () => clearInterval(t);
  }, [status, enabled, videoRef]);

  useEffect(() => () => { lmRef.current?.close(); lmRef.current = null; }, []);

  /** Returns this answer's eye-contact result and starts counting afresh. */
  const take = useCallback((): { pct: number | null; samples: number } => {
    const c = counts.current;
    const out = { pct: enabled && status === "ready" ? eyeContactPct(c) : null, samples: c.samples };
    counts.current = { samples: 0, looking: 0, noFace: 0 };
    setLivePct(null);
    return out;
  }, [enabled, status]);

  const reset = useCallback(() => {
    counts.current = { samples: 0, looking: 0, noFace: 0 };
    setLivePct(null);
  }, []);

  return { status, livePct, lookingNow, take, reset };
}
