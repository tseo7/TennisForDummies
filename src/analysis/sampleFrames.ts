import * as VideoThumbnails from 'expo-video-thumbnails';

export type VideoFrameSample = {
  timeMs: number;
  uri: string;
  width: number;
  height: number;
};

/**
 * Sample JPEG thumbnails along the recorded clip timeline (cheap frame access without FFmpeg).
 */
export async function sampleVideoFrames(
  videoUri: string,
  options: {
    stepMs: number;
    maxDurationMs: number;
    onProgress?: (fraction: number) => void;
  },
): Promise<VideoFrameSample[]> {
  const { stepMs, maxDurationMs, onProgress } = options;
  const frames: VideoFrameSample[] = [];
  const steps = Math.ceil(maxDurationMs / stepMs);

  for (let i = 0; i < steps; i++) {
    const timeMs = i * stepMs;
    try {
      const { uri, width, height } = await VideoThumbnails.getThumbnailAsync(videoUri, {
        time: timeMs,
        quality: 0.75,
      });
      frames.push({ timeMs, uri, width, height });
    } catch {
      break;
    }
    onProgress?.((i + 1) / steps);
  }

  return frames;
}
