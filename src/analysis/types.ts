import type { Keypoint } from '@tensorflow-models/pose-detection';

export type NormalizedPoint = { nx: number; ny: number };

export type TimedKeypoints = {
  timeMs: number;
  keypoints: Keypoint[];
  score?: number;
};

export type SwingPhase = 'preparation' | 'backswing' | 'forward' | 'followThrough' | 'unknown';

export type PhaseSegment = {
  phase: SwingPhase;
  startMs: number;
  endMs: number;
};

export type SwingMetrics = {
  dominantWrist: 'left' | 'right';
  peakSpeedMs: number;
  peakSpeedPxPerSec: number;
  trunkRotationAtForwardDeg: number | null;
  racketForearmAngleDeg: number | null;
  racketHorizontalAngleDeg: number | null;
};

export type SwingTip = {
  id: string;
  severity: 'info' | 'focus';
  message: string;
  atMs?: number;
};

export type SwingAnalysis = {
  createdAt: string;
  videoUri: string;
  frameStepMs: number;
  phases: PhaseSegment[];
  metrics: SwingMetrics;
  tips: SwingTip[];
  timeline: TimedKeypoints[];
};
