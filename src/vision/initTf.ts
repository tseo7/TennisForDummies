import * as tf from '@tensorflow/tfjs';
import '@tensorflow/tfjs-react-native';

let tfInitialized = false;

/** Prepare TensorFlow.js + rn-webgl (expo-gl) for pose inference. */
export async function ensureTfReady(): Promise<void> {
  if (tfInitialized) {
    return;
  }
  await tf.ready();
  const ok = await tf.setBackend('rn-webgl');
  if (!ok) {
    throw new Error('Could not set TensorFlow.js backend to rn-webgl');
  }
  await tf.ready();
  tfInitialized = true;
}
