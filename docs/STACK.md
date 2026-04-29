# AI Tennis Coach — stack decision

## Cross-platform choice: **Expo (React Native) + TypeScript**

Flutter was not available in the build environment; **Expo SDK 54** provides a single codebase for iOS and Android with straightforward native module access if we later add TFLite binaries.

## Camera & recording

- **`expo-camera`** (`CameraView`): in-app preview, `recordAsync` / `stopRecording`, `maxDuration` for short clips (default 15s), `mute` so we avoid microphone permission where possible.

## Post-record frame sampling (no FFmpeg in MVP)

- **`expo-video-thumbnails`**: sample JPEG thumbnails at fixed time offsets (e.g. every ~120ms) after recording stops. Tradeoff: lower temporal resolution than full 60fps decode, but keeps dependencies small and works in managed Expo.

## On-device pose estimation

- **`@tensorflow/tfjs`** + **`@tensorflow/tfjs-react-native`** + **`expo-gl`**: `rn-webgl` backend for inference on device.
- **`@tensorflow-models/pose-detection`** with **MoveNet SinglePose Lightning** for speed vs. quality balance.

### Model weights

MoveNet weights load from **TensorFlow Hub** on first detector creation, then stay cached on-device by TensorFlow.js. For **fully offline installs**, vendor the TF.js model under `assets/` and pass `modelUrl` into `createDetector` (see TensorFlow pose-detection `MoveNetModelConfig`).

## Session history

- **`expo-sqlite`**: local `sessions` table (id, created_at, summary JSON).

## Peer dependencies

- `@react-native-async-storage/async-storage` (TF.js RN), `react-native-get-random-values` (imported before TF in `index.ts`).

## Alternative considered

- **Flutter** + `camera` + `tflite_flutter`: good fit when the team standardizes on Dart; mirror this architecture (record → decode frames → MoveNet TFLite → same rule engine).
