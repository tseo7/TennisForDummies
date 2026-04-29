import { type SQLiteDatabase, openDatabaseAsync } from 'expo-sqlite';

import type { SwingAnalysis } from '../analysis/types';

let dbPromise: Promise<SQLiteDatabase> | null = null;

async function getDb(): Promise<SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = openDatabaseAsync('ai_tennis_coach.db');
    const db = await dbPromise;
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY NOT NULL,
        created_at INTEGER NOT NULL,
        video_uri TEXT NOT NULL,
        summary_json TEXT NOT NULL
      );
    `);
  }
  return dbPromise;
}

export type HistoryRow = {
  id: string;
  createdAt: number;
  videoUri: string;
  summary: SwingAnalysis;
};

function randomId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function saveSession(analysis: SwingAnalysis): Promise<string> {
  const db = await getDb();
  const id = randomId();
  const createdAt = Date.parse(analysis.createdAt) || Date.now();
  const stmt = await db.prepareAsync(
    `INSERT INTO sessions (id, created_at, video_uri, summary_json) VALUES (?, ?, ?, ?);`,
  );
  try {
    await stmt.executeAsync(id, createdAt, analysis.videoUri, JSON.stringify(analysis));
  } finally {
    await stmt.finalizeAsync();
  }
  return id;
}

export async function listSessions(limit = 20): Promise<HistoryRow[]> {
  const db = await getDb();
  const stmt = await db.prepareAsync(
    `SELECT id, created_at, video_uri, summary_json FROM sessions ORDER BY created_at DESC LIMIT ?;`,
  );
  try {
    const rows = await stmt.executeAsync<{ id: string; created_at: number; video_uri: string; summary_json: string }>(
      limit,
    );
    const all = await rows.getAllAsync();
    return all.map((r) => ({
      id: r.id,
      createdAt: r.created_at,
      videoUri: r.video_uri,
      summary: JSON.parse(r.summary_json) as SwingAnalysis,
    }));
  } finally {
    await stmt.finalizeAsync();
  }
}

export async function deleteSession(id: string): Promise<void> {
  const db = await getDb();
  const stmt = await db.prepareAsync(`DELETE FROM sessions WHERE id = ?;`);
  try {
    await stmt.executeAsync(id);
  } finally {
    await stmt.finalizeAsync();
  }
}
