import type { Keypoint } from '@tensorflow-models/pose-detection';

/** Simple exponential smoothing on x/y for each named keypoint. */
export function smoothKeypointSeries(
  frames: { timeMs: number; keypoints: Keypoint[] }[],
  alpha = 0.35,
): Keypoint[][] {
  const byName = new Map<string, { x: number; y: number } | null>();

  return frames.map((frame) => {
    return frame.keypoints.map((kp) => {
      const name = kp.name ?? 'unknown';
      const prev = byName.get(name);
      if (!prev || kp.score === undefined || kp.score < 0.2) {
        const next = { x: kp.x, y: kp.y };
        byName.set(name, next);
        return { ...kp };
      }
      const x = alpha * kp.x + (1 - alpha) * prev.x;
      const y = alpha * kp.y + (1 - alpha) * prev.y;
      byName.set(name, { x, y });
      return { ...kp, x, y };
    });
  });
}
