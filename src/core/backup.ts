import { db } from './db';
import { isDateKey, parseLocalSettings, persistSettings, type LocalSettings } from '../store/settings';
import type { PracticeLog, ReadingNote, ScriptureProgress } from '../types';

interface Backup {
  version: 1;
  practiceLogs: PracticeLog[];
  readingNotes: ReadingNote[];
  scriptureProgress: ScriptureProgress[];
  settings: LocalSettings;
}

const logTypes = new Set(['reading', 'meditation', 'crack', 'boredom_observe', 'reflection', 'pureday_vow', 'pureday_close']);
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const numericId = (value: unknown) => Number.isSafeInteger(value) && Number(value) > 0;
const timestamp = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 8.64e15;
const unique = (values: unknown[]) => new Set(values).size === values.length;

export function parseBackup(text: string): Backup {
  const data: unknown = JSON.parse(text);
  const settings = record(data) ? parseLocalSettings(data.settings) : undefined;
  if (!record(data) || data.version !== 1 || !settings
    || !Array.isArray(data.practiceLogs) || !Array.isArray(data.readingNotes) || !Array.isArray(data.scriptureProgress)) throw new Error('备份格式有误');
  if (!data.practiceLogs.every(row => record(row) && numericId(row.id) && timestamp(row.timestamp) && isDateKey(row.dateKey)
    && typeof row.type === 'string' && logTypes.has(row.type) && record(row.payload)
    && (row.type !== 'meditation' || (typeof row.payload.seconds === 'number' && row.payload.seconds >= 0 && Number.isFinite(row.payload.seconds))))
    || !unique(data.practiceLogs.map(row => row.id))) throw new Error('修习记录格式有误');
  if (!data.readingNotes.every(row => record(row) && numericId(row.id) && timestamp(row.createdAt)
    && typeof row.scriptureId === 'string' && typeof row.sectionId === 'string'
    && Number.isSafeInteger(row.paragraphIndex) && Number(row.paragraphIndex) >= 0 && typeof row.quote === 'string'
    && (row.note === undefined || typeof row.note === 'string') && (row.highlighted === undefined || typeof row.highlighted === 'boolean'))
    || !unique(data.readingNotes.map(row => row.id))) throw new Error('读经笔记格式有误');
  if (!data.scriptureProgress.every(row => record(row) && typeof row.scriptureId === 'string' && typeof row.active === 'boolean'
    && Array.isArray(row.completed) && row.completed.every(id => typeof id === 'string') && unique(row.completed)
    && (row.lastReadAt === undefined || timestamp(row.lastReadAt)))
    || !unique(data.scriptureProgress.map(row => row.scriptureId))
    || data.scriptureProgress.filter(row => row.active).length > 2) throw new Error('经卷进度格式有误');
  return { ...(data as unknown as Backup), settings };
}

export async function exportBackup(settings: LocalSettings) {
  const [practiceLogs, readingNotes, scriptureProgress] = await db.transaction(
    'r', [db.practiceLogs, db.readingNotes, db.scriptureProgress],
    () => Promise.all([db.practiceLogs.toArray(), db.readingNotes.toArray(), db.scriptureProgress.toArray()]),
  );
  const data: Backup = { version: 1, practiceLogs, readingNotes, scriptureProgress, settings };
  return JSON.stringify(data, null, 2);
}

export async function restoreBackup(data: Backup, previous: LocalSettings) {
  let settingsWritten = false;
  try {
    await db.transaction('rw', [db.practiceLogs, db.readingNotes, db.scriptureProgress], async () => {
      await Promise.all([db.practiceLogs.clear(), db.readingNotes.clear(), db.scriptureProgress.clear()]);
      await Promise.all([
        db.practiceLogs.bulkAdd(data.practiceLogs), db.readingNotes.bulkAdd(data.readingNotes),
        db.scriptureProgress.bulkAdd(data.scriptureProgress),
      ]);
      persistSettings(data.settings);
      settingsWritten = true;
    });
  } catch (error) {
    if (settingsWritten) persistSettings(previous);
    throw error;
  }
}
