import * as poseDetection from '@tensorflow-models/pose-detection';
import type { PoseDetector } from '@tensorflow-models/pose-detection';

import { ensureTfReady } from './initTf';

let detectorPromise: Promise<PoseDetector> | null = null;

export async function getMoveNetDetector(): Promise<PoseDetector> {
  await ensureTfReady();
  if (!detectorPromise) {
    detectorPromise = poseDetection.createDetector(poseDetection.SupportedModels.MoveNet, {
      modelType: poseDetection.movenet.modelType.SINGLEPOSE_LIGHTNING,
      enableSmoothing: true,
    });
  }
  const d = await detectorPromise;
  d.reset();
  return d;
}
