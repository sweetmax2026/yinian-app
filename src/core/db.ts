import { Dexie, type EntityTable } from 'dexie';
import type { PracticeLog, ReadingNote, ScriptureProgress } from '../types';
import { getDayInfo } from './lunar';
import type { ConfessionDetails, Mood, prayerLabels } from './prayers';

const db = new Dexie('yinian') as Dexie & {
  practiceLogs: EntityTable<PracticeLog, 'id'>;
  readingNotes: EntityTable<ReadingNote, 'id'>;
  scriptureProgress: EntityTable<ScriptureProgress, 'scriptureId'>;
};

db.version(1).stores({
  practiceLogs: '++id, type, dateKey, timestamp',
  readingNotes: '++id, scriptureId, sectionId, createdAt',
});

db.version(2).stores({ scriptureProgress: 'scriptureId' }).upgrade(async (tx) => {
  // Preserve the two books already shown as in practice in the previous version.
  await tx.table('scriptureProgress').bulkAdd(initialProgress);
});

const initialProgress: ScriptureProgress[] = ['weimojie', 'xiaozhiguan'].map((scriptureId) => ({ scriptureId, active: true, completed: [] }));
db.on('populate', (tx) => tx.table('scriptureProgress').bulkAdd(initialProgress));

export { db };

export function recordPractice(type: PracticeLog['type'], payload: PracticeLog['payload']) {
  const now = new Date();
  return db.practiceLogs.add({
    type,
    payload,
    timestamp: now.getTime(),
    dateKey: getDayInfo(now).dateKey,
  });
}

interface CrackDetails {
  mood: Mood | null;
  note: string;
  prayer: keyof typeof prayerLabels;
  dharmaName?: string;
  confession?: ConfessionDetails;
  source?: 'evening' | 'pureday';
}

export function recordCrack(details: CrackDetails) {
  return recordPractice('crack', { ...details });
}

export function toggleScripture(id: string) {
  return db.transaction('rw', db.scriptureProgress, async () => {
    const book = await db.scriptureProgress.get(id) ?? { scriptureId: id, active: false, completed: [] };
    if (!book.active && (await db.scriptureProgress.toArray()).filter((item) => item.active).length >= 2) return false;
    await db.scriptureProgress.put({ ...book, active: !book.active });
    return true;
  });
}

export function completeSection(scriptureId: string, sectionId: string, title: string, sectionTitle: string) {
  return db.transaction('rw', [db.scriptureProgress, db.practiceLogs], async () => {
    const book = await db.scriptureProgress.get(scriptureId) ?? { scriptureId, active: false, completed: [] };
    if (book.completed.includes(sectionId)) return false;
    await db.scriptureProgress.put({ ...book, completed: [...book.completed, sectionId], lastReadAt: Date.now() });
    await recordPractice('reading', { scriptureId, sectionId, title, sectionTitle });
    return true;
  });
}

export function updateReadingNote(
  key: Pick<ReadingNote, 'scriptureId' | 'sectionId' | 'paragraphIndex' | 'quote'>,
  change: { note: string } | { toggleHighlight: true },
) {
  return db.transaction('rw', db.readingNotes, async () => {
    const current = await db.readingNotes.where('sectionId').equals(key.sectionId)
      .and((row) => row.scriptureId === key.scriptureId && row.paragraphIndex === key.paragraphIndex).first();
    const wasHighlighted = current?.highlighted ?? Boolean(current && !current.note);
    const highlighted = 'toggleHighlight' in change ? !wasHighlighted : wasHighlighted;
    const note = 'note' in change ? change.note.trim() : current?.note;
    if (!highlighted && !note) {
      if (current?.id !== undefined) await db.readingNotes.delete(current.id);
    } else {
      await db.readingNotes.put({ ...current, ...key, note, highlighted, createdAt: Date.now() });
    }
  });
}

export function recordDaily(type: 'pureday_vow' | 'pureday_close', payload: PracticeLog['payload']) {
  return db.transaction('rw', db.practiceLogs, async () => {
    const previous = await db.practiceLogs.where('dateKey').equals(getDayInfo(new Date()).dateKey)
      .and((item) => item.type === type).first();
    if (previous) return false;
    await recordPractice(type, payload);
    return true;
  });
}
