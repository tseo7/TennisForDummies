# Data handling & store disclosures (draft)

Use this as a starting point for **App Store Privacy Nutrition Labels** and **Google Play Data safety**. Adjust to match your shipping build and legal review.

## What the app collects and processes

| Data | Leaves device? | Purpose |
|------|------------------|---------|
| **Camera video** (recorded swing clips) | **No** (MVP) | Written to app cache; analyzed **on-device** with TensorFlow.js / MoveNet; not uploaded for inference. |
| **Pose keypoints & derived metrics** (angles, timing, phases) | **No** (MVP) | Computed locally; stored in SQLite as JSON summaries. |
| **Optional calibration tap** (normalized screen position for racket tip) | **No** | Used only locally with pose data to estimate racket direction. |

## Model download (first run)

MoveNet may download model weights from **TensorFlow Hub** the **first time** the pose detector is created, unless you bundle a `modelUrl` pointing to assets. That request does **not** include the user’s video—only public model files. Disclose “network usage for optional model download” if you keep Hub loading.

## User controls

- Clips live under the app’s cache/temporary storage; users can delete history entries in-app (removes DB row; optionally extend to delete cached video files).
- No account system in MVP → no server-side profile.

## If you add cloud later

If you later sync accounts, leaderboards, or backup:

- Update this document and store listings.
- Prefer **not** sending raw video to third-party LLMs; keep video on-device if possible.

## Medical disclaimer (product copy)

Swing feedback is **informational**, not medical or professional coaching advice. Users with pain or injury concerns should consult a qualified professional.
