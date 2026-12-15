// Decides from one camera frame whether the candidate is looking at the camera.
// Uses head pose (from MediaPipe's facial transformation matrix) and eye
// direction (from the eyeLook* blendshapes). Pure functions, so they're testable.

export const MAX_YAW_DEG = 20;
export const MAX_PITCH_DEG = 18;
export const MAX_EYE_LOOK = 0.55;

/** Head yaw and pitch in degrees from a 4×4 column-major transformation matrix. */
export function headAngles(m: number[]): { yaw: number; pitch: number } {
  // Third column of the rotation part = the face's forward direction.
  const r02 = m[8];
  const r12 = m[9];
  const r22 = m[10];
  const yaw = (Math.atan2(r02, r22) * 180) / Math.PI;
  const pitch = (Math.asin(Math.max(-1, Math.min(1, -r12))) * 180) / Math.PI;
  return { yaw, pitch };
}

export function eyesAway(blend: Record<string, number>): boolean {
  const keys = ["eyeLookInLeft", "eyeLookOutLeft", "eyeLookUpLeft", "eyeLookDownLeft", "eyeLookInRight", "eyeLookOutRight", "eyeLookUpRight", "eyeLookDownRight"];
  // Both eyes must agree, so a single noisy value doesn't count as looking away.
  const left = keys.slice(0, 4).some((k) => (blend[k] ?? 0) > MAX_EYE_LOOK);
  const right = keys.slice(4).some((k) => (blend[k] ?? 0) > MAX_EYE_LOOK);
  return left && right;
}

export function isLookingAtCamera(angles: { yaw: number; pitch: number }, blend: Record<string, number>): boolean {
  return Math.abs(angles.yaw) <= MAX_YAW_DEG && Math.abs(angles.pitch) <= MAX_PITCH_DEG && !eyesAway(blend);
}

export type GazeCounts = { samples: number; looking: number; noFace: number };

/** Share of sampled frames spent looking at the camera; frames with no face count as looking away. */
export function eyeContactPct(c: GazeCounts): number | null {
  if (c.samples < 10) return null; // under ~2 seconds of video: too little to judge
  return Math.round((c.looking / c.samples) * 100);
}
