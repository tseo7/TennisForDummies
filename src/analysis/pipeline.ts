import * as tf from '@tensorflow/tfjs';

import { getMoveNetDetector } from '../vision/poseModel';
import { loadJpegUriToTensor } from '../vision/imageTensor';
import { smoothKeypointSeries } from './smoothing';
import {
  dominantWristSide,
  estimatePhases,
  racketForearmAngleAtTime,
  racketHorizontalAngleAtTime,
  trunkRotationAtTime,
  wristSpeedSeries,
} from './phases';
import { buildTips, calibrationToRacketTipPixel } from './rules';
import { sampleVideoFrames } from './sampleFrames';
import type { NormalizedPoint, SwingAnalysis, TimedKeypoints } from './types';

const DEFAULT_STEP_MS = 120;
const DEFAULT_MAX_DURATION_MS = 15_000;

export async function analyzeRecordedVideo(
  videoUri: string,
  options: {
    /** Normalized tap on first thumbnail (0–1) marking racket tip; omit to skip racket metrics. */
    calibration: NormalizedPoint | null;
    stepMs?: number;
    maxDurationMs?: number;
    onProgress?: (stage: 'sample' | 'pose', fraction: number) => void;
  },
): Promise<SwingAnalysis> {
  const stepMs = options.stepMs ?? DEFAULT_STEP_MS;
  const maxDurationMs = options.maxDurationMs ?? DEFAULT_MAX_DURATION_MS;

  const samples = await sampleVideoFrames(videoUri, {
    stepMs,
    maxDurationMs,
    onProgress: (f) => options.onProgress?.('sample', f * 0.25),
  });

  if (samples.length === 0) {
    throw new Error('Could not read any frames from the recording.');
  }

  const detector = await getMoveNetDetector();
  const rawFrames: TimedKeypoints[] = [];

  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    let tensor: tf.Tensor3D | null = null;
    try {
      tensor = await loadJpegUriToTensor(s.uri);
      const poses = await detector.estimatePoses(tensor, { maxPoses: 1, flipHorizontal: false }, s.timeMs);
      const pose = poses[0];
      rawFrames.push({
        timeMs: s.timeMs,
        keypoints: pose?.keypoints ?? [],
        score: pose?.score,
      });
    } finally {
      if (tensor) {
        tensor.dispose();
      }
    }
    options.onProgress?.('pose', 0.25 + ((i + 1) / samples.length) * 0.75);
  }

  const smoothedKps = smoothKeypointSeries(rawFrames, 0.4);
  const timeline: TimedKeypoints[] = rawFrames.map((f, idx) => ({
    timeMs: f.timeMs,
    keypoints: smoothedKps[idx] ?? f.keypoints,
    score: f.score,
  }));

  const wrist = dominantWristSide(timeline);
  const phases = estimatePhases(timeline, wrist);
  const speeds = wristSpeedSeries(timeline, wrist);
  let peakIdx = 0;
  let peakVal = -1;
  for (let i = 0; i < speeds.length; i++) {
    if (speeds[i] > peakVal) {
      peakVal = speeds[i];
      peakIdx = i;
    }
  }
  const peakSpeedMs = timeline[peakIdx]?.timeMs ?? timeline[0].timeMs;

  const forwardSeg = phases.find((p) => p.phase === 'forward');
  const forwardMidMs = forwardSeg
    ? (forwardSeg.startMs + forwardSeg.endMs) / 2
    : peakSpeedMs;

  const first = samples[0];
  let racketTip: { x: number; y: number } | null = null;
  if (options.calibration) {
    racketTip = calibrationToRacketTipPixel(
      options.calibration.nx,
      options.calibration.ny,
      first.width,
      first.height,
    );
  }

  const metrics = {
    dominantWrist: wrist,
    peakSpeedMs,
    peakSpeedPxPerSec: peakVal,
    trunkRotationAtForwardDeg: trunkRotationAtTime(timeline, forwardMidMs),
    racketForearmAngleDeg:
      racketTip !== null ? racketForearmAngleAtTime(timeline, peakSpeedMs, wrist, racketTip) : null,
    racketHorizontalAngleDeg:
      racketTip !== null ? racketHorizontalAngleAtTime(timeline, peakSpeedMs, wrist, racketTip) : null,
  };

  const tips = buildTips(metrics, peakVal);

  return {
    createdAt: new Date().toISOString(),
    videoUri,
    frameStepMs: stepMs,
    phases,
    metrics,
    tips,
    timeline,
  };
}
