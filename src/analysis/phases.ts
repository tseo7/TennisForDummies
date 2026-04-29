import type { Keypoint } from '@tensorflow-models/pose-detection';

import type { PhaseSegment, SwingPhase, TimedKeypoints } from './types';

function getKp(kps: Keypoint[], name: string): Keypoint | undefined {
  return kps.find((k) => k.name === name);
}

function dist(a: { x: number; y: number }, b: { x: number; y: number }): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

function angleDeg(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
): number {
  const v1x = ax - bx;
  const v1y = ay - by;
  const v2x = cx - bx;
  const v2y = cy - by;
  const dot = v1x * v2x + v1y * v2y;
  const m1 = Math.hypot(v1x, v1y);
  const m2 = Math.hypot(v2x, v2y);
  if (m1 < 1e-6 || m2 < 1e-6) {
    return NaN;
  }
  const c = Math.max(-1, Math.min(1, dot / (m1 * m2)));
  return (Math.acos(c) * 180) / Math.PI;
}

export function dominantWristSide(frames: TimedKeypoints[]): 'left' | 'right' {
  let leftM = 0;
  let rightM = 0;
  for (let i = 1; i < frames.length; i++) {
    const lw = getKp(frames[i].keypoints, 'left_wrist');
    const lwp = getKp(frames[i - 1].keypoints, 'left_wrist');
    const rw = getKp(frames[i].keypoints, 'right_wrist');
    const rwp = getKp(frames[i - 1].keypoints, 'right_wrist');
    if (lw && lwp && (lw.score ?? 0) > 0.25 && (lwp.score ?? 0) > 0.25) {
      leftM += dist(lw, lwp);
    }
    if (rw && rwp && (rw.score ?? 0) > 0.25 && (rwp.score ?? 0) > 0.25) {
      rightM += dist(rw, rwp);
    }
  }
  return leftM >= rightM ? 'left' : 'right';
}

/** Wrist speed (px/sec) series aligned with frames. */
export function wristSpeedSeries(frames: TimedKeypoints[], wrist: 'left' | 'right'): number[] {
  const name = wrist === 'left' ? 'left_wrist' : 'right_wrist';
  const speeds: number[] = [];
  for (let i = 0; i < frames.length; i++) {
    if (i === 0) {
      speeds.push(0);
      continue;
    }
    const w = getKp(frames[i].keypoints, name);
    const wp = getKp(frames[i - 1].keypoints, name);
    const dt = Math.max(1, frames[i].timeMs - frames[i - 1].timeMs);
    if (!w || !wp || (w.score ?? 0) < 0.2 || (wp.score ?? 0) < 0.2) {
      speeds.push(0);
    } else {
      speeds.push((dist(w, wp) / dt) * 1000);
    }
  }
  return speeds;
}

export function estimatePhases(frames: TimedKeypoints[], wrist: 'left' | 'right'): PhaseSegment[] {
  if (frames.length < 4) {
    return [{ phase: 'unknown', startMs: frames[0]?.timeMs ?? 0, endMs: frames.at(-1)?.timeMs ?? 0 }];
  }
  const speeds = wristSpeedSeries(frames, wrist);
  let peakIdx = 0;
  let peakVal = -1;
  for (let i = 0; i < speeds.length; i++) {
    if (speeds[i] > peakVal) {
      peakVal = speeds[i];
      peakIdx = i;
    }
  }
  const startMs = frames[0].timeMs;
  const endMs = frames[frames.length - 1].timeMs;
  const peakMs = frames[peakIdx].timeMs;
  const preEnd = frames[Math.max(0, peakIdx - 1)].timeMs;
  const forwardStart = peakMs;
  const followStart = frames[Math.min(frames.length - 1, peakIdx + 1)].timeMs;

  const segments: PhaseSegment[] = [
    { phase: 'preparation', startMs, endMs: preEnd },
    { phase: 'backswing', startMs: preEnd, endMs: peakMs },
    { phase: 'forward', startMs: forwardStart, endMs: followStart },
    { phase: 'followThrough', startMs: followStart, endMs },
  ];
  return mergeTinySegments(segments);
}

function mergeTinySegments(segments: PhaseSegment[]): PhaseSegment[] {
  const minDur = 40;
  const out: PhaseSegment[] = [];
  for (const s of segments) {
    if (s.endMs - s.startMs < minDur && out.length > 0) {
      out[out.length - 1].endMs = s.endMs;
    } else {
      out.push({ ...s });
    }
  }
  return out;
}

/** Approximate shoulder line rotation vs horizontal at a given time (2D proxy). */
export function trunkRotationAtTime(frames: TimedKeypoints[], tMs: number): number | null {
  const frame = frames.reduce((best, f) => (Math.abs(f.timeMs - tMs) < Math.abs(best.timeMs - tMs) ? f : best));
  const ls = getKp(frame.keypoints, 'left_shoulder');
  const rs = getKp(frame.keypoints, 'right_shoulder');
  if (!ls || !rs || (ls.score ?? 0) < 0.2 || (rs.score ?? 0) < 0.2) {
    return null;
  }
  const dx = rs.x - ls.x;
  const dy = rs.y - ls.y;
  return (Math.atan2(dy, dx) * 180) / Math.PI;
}

export function racketForearmAngleAtTime(
  frames: TimedKeypoints[],
  tMs: number,
  wrist: 'left' | 'right',
  racketTip: { x: number; y: number },
): number | null {
  const frame = frames.reduce((best, f) => (Math.abs(f.timeMs - tMs) < Math.abs(best.timeMs - tMs) ? f : best));
  const elbowName = wrist === 'left' ? 'left_elbow' : 'right_elbow';
  const wristName = wrist === 'left' ? 'left_wrist' : 'right_wrist';
  const elbow = getKp(frame.keypoints, elbowName);
  const wr = getKp(frame.keypoints, wristName);
  if (!elbow || !wr || (elbow.score ?? 0) < 0.2 || (wr.score ?? 0) < 0.2) {
    return null;
  }
  return angleDeg(elbow.x, elbow.y, wr.x, wr.y, racketTip.x, racketTip.y);
}

export function racketHorizontalAngleAtTime(
  frames: TimedKeypoints[],
  tMs: number,
  wrist: 'left' | 'right',
  racketTip: { x: number; y: number },
): number | null {
  const frame = frames.reduce((best, f) => (Math.abs(f.timeMs - tMs) < Math.abs(best.timeMs - tMs) ? f : best));
  const wristName = wrist === 'left' ? 'left_wrist' : 'right_wrist';
  const wr = getKp(frame.keypoints, wristName);
  if (!wr || (wr.score ?? 0) < 0.2) {
    return null;
  }
  const dx = racketTip.x - wr.x;
  const dy = racketTip.y - wr.y;
  return (Math.atan2(dy, dx) * 180) / Math.PI;
}
