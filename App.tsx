import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Video, ResizeMode } from 'expo-av';
import {
  CameraView,
  useCameraPermissions,
  useMicrophonePermissions,
} from 'expo-camera';
import * as VideoThumbnails from 'expo-video-thumbnails';

import { analyzeRecordedVideo } from './src/analysis/pipeline';
import type { NormalizedPoint, SwingAnalysis } from './src/analysis/types';
import { deleteSession, listSessions, saveSession, type HistoryRow } from './src/db/history';
import { ensureTfReady } from './src/vision/initTf';
import { getMoveNetDetector } from './src/vision/poseModel';

type UiMode =
  | 'boot'
  | 'needCamera'
  | 'ready'
  | 'recording'
  | 'calibrate'
  | 'analyzing'
  | 'results'
  | 'error';

export default function App() {
  const camRef = useRef<CameraView>(null);
  const recordPromiseRef = useRef<Promise<{ uri: string } | undefined> | null>(null);
  const calibLayoutRef = useRef({ w: 1, h: 1 });

  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [micPermission, requestMicPermission] = useMicrophonePermissions();

  const [mode, setMode] = useState<UiMode>('boot');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [videoUri, setVideoUri] = useState<string | null>(null);
  const [calibThumb, setCalibThumb] = useState<{ uri: string; width: number; height: number } | null>(
    null,
  );
  const [calibration, setCalibration] = useState<NormalizedPoint | null>(null);
  const [analysis, setAnalysis] = useState<SwingAnalysis | null>(null);
  const [progress, setProgress] = useState(0);
  const [history, setHistory] = useState<HistoryRow[]>([]);

  const refreshHistory = useCallback(async () => {
    const rows = await listSessions(25);
    setHistory(rows);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await ensureTfReady();
        await getMoveNetDetector();
        if (!cancelled) {
          setMode('needCamera');
        }
      } catch (e) {
        if (!cancelled) {
          setErrorMessage(e instanceof Error ? e.message : String(e));
          setMode('error');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (mode === 'needCamera' && cameraPermission?.granted) {
      setMode('ready');
    }
  }, [cameraPermission, mode]);

  useEffect(() => {
    void refreshHistory();
  }, [refreshHistory]);

  const requestPermissions = async () => {
    const cam = await requestCameraPermission();
    if (!cam.granted) {
      setErrorMessage('Camera permission is required to record swings.');
      setMode('error');
      return;
    }
    if (micPermission && !micPermission.granted) {
      await requestMicPermission();
    }
    setMode('ready');
  };

  const startRecording = async () => {
    if (!camRef.current) {
      return;
    }
    setErrorMessage(null);
    recordPromiseRef.current = camRef.current.recordAsync({ maxDuration: 15 });
    setMode('recording');
  };

  const stopRecording = async () => {
    if (!camRef.current) {
      return;
    }
    camRef.current.stopRecording();
    const p = recordPromiseRef.current;
    recordPromiseRef.current = null;
    try {
      const result = p ? await p : undefined;
      const uri = result?.uri;
      if (!uri) {
        throw new Error('Recording finished without a file URI.');
      }
      setVideoUri(uri);
      const thumb = await VideoThumbnails.getThumbnailAsync(uri, { time: 0, quality: 0.85 });
      setCalibThumb(thumb);
      setCalibration(null);
      setMode('calibrate');
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : String(e));
      setMode('error');
    }
  };

  const runAnalysis = async (cal: NormalizedPoint | null) => {
    if (!videoUri) {
      return;
    }
    setMode('analyzing');
    setProgress(0);
    setErrorMessage(null);
    try {
      const res = await analyzeRecordedVideo(videoUri, {
        calibration: cal,
        onProgress: (_stage, fraction) => setProgress(fraction),
      });
      setAnalysis(res);
      await saveSession(res);
      await refreshHistory();
      setMode('results');
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : String(e));
      setMode('error');
    }
  };

  const resetFlow = () => {
    setVideoUri(null);
    setCalibThumb(null);
    setCalibration(null);
    setAnalysis(null);
    setProgress(0);
    setErrorMessage(null);
    setMode(cameraPermission?.granted ? 'ready' : 'needCamera');
  };

  if (mode === 'boot') {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator size="large" />
        <Text style={styles.subtle}>Loading on-device models…</Text>
      </SafeAreaView>
    );
  }

  if (mode === 'needCamera') {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.title}>AI Tennis Coach</Text>
        <Text style={styles.body}>Record a swing. Analysis runs on your phone after you stop.</Text>
        <Pressable style={styles.primaryBtn} onPress={requestPermissions}>
          <Text style={styles.primaryBtnText}>Continue</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  if (mode === 'error') {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.title}>Something went wrong</Text>
        <Text style={styles.error}>{errorMessage}</Text>
        <Pressable style={styles.primaryBtn} onPress={resetFlow}>
          <Text style={styles.primaryBtnText}>Start over</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root}>
      <Text style={styles.title}>AI Tennis Coach</Text>

      {(mode === 'ready' || mode === 'recording') && (
        <View style={styles.cameraBox}>
          <CameraView
            ref={camRef}
            style={styles.camera}
            facing="back"
            mode="video"
            mute
            onMountError={(ev) => setErrorMessage(ev.message)}
          />
          <View style={styles.cameraOverlay}>
            {mode === 'ready' ? (
              <Pressable style={styles.recordBtn} onPress={startRecording}>
                <Text style={styles.recordInner}>Record</Text>
              </Pressable>
            ) : (
              <Pressable style={[styles.recordBtn, styles.stopBtn]} onPress={stopRecording}>
                <Text style={styles.recordInner}>Stop</Text>
              </Pressable>
            )}
          </View>
        </View>
      )}

      {mode === 'calibrate' && calibThumb && (
        <View style={styles.calibWrap}>
          <Text style={styles.body}>
            Optional: tap the racket tip on the first frame for better angle hints. Or skip.
          </Text>
          <View
            style={styles.thumbHit}
            onLayout={(e) => {
              calibLayoutRef.current = {
                w: e.nativeEvent.layout.width,
                h: e.nativeEvent.layout.height,
              };
            }}
          >
            <Pressable
              onPress={(e) => {
                const { locationX, locationY } = e.nativeEvent;
                const { w, h } = calibLayoutRef.current;
                setCalibration({
                  nx: Math.max(0, Math.min(1, locationX / w)),
                  ny: Math.max(0, Math.min(1, locationY / h)),
                });
              }}
            >
              <Image
                source={{ uri: calibThumb.uri }}
                style={{
                  width: '100%',
                  aspectRatio: calibThumb.width / calibThumb.height,
                }}
                resizeMode="contain"
              />
            </Pressable>
          </View>
          {calibration && (
            <Text style={styles.subtle}>
              Tip selected ({calibration.nx.toFixed(2)}, {calibration.ny.toFixed(2)})
            </Text>
          )}
          <View style={styles.row}>
            <Pressable style={styles.secondaryBtn} onPress={() => runAnalysis(null)}>
              <Text style={styles.secondaryBtnText}>Skip</Text>
            </Pressable>
            <Pressable style={styles.primaryBtn} onPress={() => runAnalysis(calibration)}>
              <Text style={styles.primaryBtnText}>Analyze</Text>
            </Pressable>
          </View>
        </View>
      )}

      {mode === 'analyzing' && (
        <View style={styles.centered}>
          <ActivityIndicator size="large" />
          <Text style={styles.body}>Analyzing on-device… {Math.round(progress * 100)}%</Text>
        </View>
      )}

      {mode === 'results' && analysis && (
        <ScrollView contentContainerStyle={styles.scroll}>
          <Video
            style={styles.replay}
            source={{ uri: analysis.videoUri }}
            useNativeControls
            resizeMode={ResizeMode.CONTAIN}
            isLooping
          />
          <Text style={styles.section}>Phases</Text>
          {analysis.phases.map((p) => (
            <Text key={`${p.phase}-${p.startMs}`} style={styles.body}>
              {p.phase}: {p.startMs}–{p.endMs} ms
            </Text>
          ))}
          <Text style={styles.section}>Metrics</Text>
          <Text style={styles.body}>Dominant wrist: {analysis.metrics.dominantWrist}</Text>
          <Text style={styles.body}>
            Peak wrist speed: {analysis.metrics.peakSpeedPxPerSec.toFixed(0)} px/s @{' '}
            {analysis.metrics.peakSpeedMs} ms
          </Text>
          {analysis.metrics.trunkRotationAtForwardDeg != null && (
            <Text style={styles.body}>
              Trunk proxy (shoulder line) near forward:{' '}
              {analysis.metrics.trunkRotationAtForwardDeg.toFixed(1)}°
            </Text>
          )}
          {analysis.metrics.racketForearmAngleDeg != null && (
            <Text style={styles.body}>
              Racket–forearm angle @ peak: {analysis.metrics.racketForearmAngleDeg.toFixed(1)}°
            </Text>
          )}
          <Text style={styles.section}>Coach notes</Text>
          {analysis.tips.map((t) => (
            <Text key={t.id} style={[styles.body, t.severity === 'focus' && styles.focusTip]}>
              • {t.message}
            </Text>
          ))}
          <Pressable style={styles.primaryBtn} onPress={resetFlow}>
            <Text style={styles.primaryBtnText}>New recording</Text>
          </Pressable>
        </ScrollView>
      )}

      <Text style={styles.section}>Recent sessions</Text>
      <FlatList
        data={history}
        keyExtractor={(item) => item.id}
        style={styles.list}
        ListEmptyComponent={<Text style={styles.subtle}>No saved sessions yet.</Text>}
        renderItem={({ item }) => (
          <View style={styles.historyRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.body}>{new Date(item.createdAt).toLocaleString()}</Text>
              <Text style={styles.subtle}>
                Peak {item.summary.metrics.peakSpeedPxPerSec.toFixed(0)} px/s ·{' '}
                {item.summary.metrics.dominantWrist} wrist
              </Text>
            </View>
            <Pressable onPress={() => deleteSession(item.id).then(refreshHistory)}>
              <Text style={styles.danger}>Delete</Text>
            </Pressable>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, padding: 16, backgroundColor: '#0b0f14' },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    backgroundColor: '#0b0f14',
  },
  title: { fontSize: 22, fontWeight: '700', color: '#e8eef7', marginBottom: 8 },
  body: { fontSize: 15, color: '#c5ced9', marginBottom: 6 },
  subtle: { fontSize: 13, color: '#7d8a99', marginTop: 8 },
  error: { color: '#ff8a80', textAlign: 'center', marginVertical: 12 },
  cameraBox: {
    borderRadius: 12,
    overflow: 'hidden',
    height: 320,
    marginVertical: 12,
    backgroundColor: '#111822',
  },
  camera: { flex: 1 },
  cameraOverlay: {
    position: 'absolute',
    bottom: 16,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  recordBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#e53935',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: '#ffffffcc',
  },
  stopBtn: { backgroundColor: '#111' },
  recordInner: { color: '#fff', fontWeight: '700' },
  primaryBtn: {
    marginTop: 12,
    backgroundColor: '#1e88e5',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  secondaryBtn: {
    marginTop: 12,
    marginRight: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#3d4f63',
  },
  secondaryBtnText: { color: '#c5ced9', fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  calibWrap: { marginVertical: 8 },
  thumbHit: { borderRadius: 8, overflow: 'hidden', borderWidth: 1, borderColor: '#2a3544' },
  scroll: { paddingBottom: 32 },
  replay: { width: '100%', height: 220, backgroundColor: '#000', marginBottom: 12, borderRadius: 8 },
  section: { marginTop: 12, marginBottom: 4, fontSize: 16, fontWeight: '600', color: '#e8eef7' },
  focusTip: { color: '#ffb74d' },
  list: { maxHeight: 160, marginBottom: 16 },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#2a3544',
  },
  danger: { color: '#ff8a80', paddingHorizontal: 8 },
});
