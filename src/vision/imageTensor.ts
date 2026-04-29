import * as tf from '@tensorflow/tfjs';
import { decodeJpeg } from '@tensorflow/tfjs-react-native';

/**
 * Load a JPEG (local file:// or remote) into an int32 RGB tensor [H,W,3].
 * Caller must tf.dispose() the tensor after use.
 */
export async function loadJpegUriToTensor(uri: string): Promise<tf.Tensor3D> {
  const response = await fetch(uri);
  const buf = await response.arrayBuffer();
  return decodeJpeg(new Uint8Array(buf), 3);
}
