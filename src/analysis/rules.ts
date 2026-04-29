import type { SwingMetrics, SwingTip } from './types';

/**
 * Map normalized calibration tap (0–1 in thumbnail image space) to pixel coords.
 */
export function calibrationToRacketTipPixel(
  tapNx: number,
  tapNy: number,
  imageWidth: number,
  imageHeight: number,
): { x: number; y: number } {
  return {
    x: Math.max(0, Math.min(imageWidth, tapNx * imageWidth)),
    y: Math.max(0, Math.min(imageHeight, tapNy * imageHeight)),
  };
}

export function buildTips(metrics: SwingMetrics, peakSpeed: number): SwingTip[] {
  const tips: SwingTip[] = [];

  if (peakSpeed < 120) {
    tips.push({
      id: 'low_speed',
      severity: 'info',
      message: 'Wrist speed through the hitting zone looks moderate. Try a faster, relaxed whip with a stable base.',
      atMs: metrics.peakSpeedMs,
    });
  }

  if (metrics.trunkRotationAtForwardDeg !== null) {
    const absRot = Math.abs(metrics.trunkRotationAtForwardDeg);
    if (absRot < 12) {
      tips.push({
        id: 'unit_turn',
        severity: 'focus',
        message: 'Shoulder line rotation into the forward swing looks limited. Add more unit turn / coil before you fire forward.',
        atMs: metrics.peakSpeedMs,
      });
    }
  }

  if (metrics.racketForearmAngleDeg !== null) {
    const a = metrics.racketForearmAngleDeg;
    if (a < 95) {
      tips.push({
        id: 'lag_proxy',
        severity: 'info',
        message: 'Racket–forearm angle suggests the face may be getting “steep” early. Check that lag feels natural, not forced.',
        atMs: metrics.peakSpeedMs,
      });
    }
    if (a > 150) {
      tips.push({
        id: 'open_face_proxy',
        severity: 'focus',
        message: 'Racket–forearm angle is very wide near contact—watch for an open face or push. Confirm racket tip calibration if this seems off.',
        atMs: metrics.peakSpeedMs,
      });
    }
  }

  tips.push({
    id: 'disclaimer',
    severity: 'info',
    message: '2D phone video cannot see true grip or racket face in 3D. Use this as a training hint, not a substitute for a coach.',
  });

  return tips;
}
