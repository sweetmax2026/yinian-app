import { Dexie, type EntityTable } from 'dexie';
import type { PracticeLog, ReadingNote } from '../types';
import { getDayInfo } from './lunar';
import type { ConfessionDetails, Mood, prayerLabels } from './prayers';

const db = new Dexie('yinian') as Dexie & {
  practiceLogs: EntityTable<PracticeLog, 'id'>;
  readingNotes: EntityTable<ReadingNote, 'id'>;
};

db.version(1).stores({
  practiceLogs: '++id, type, dateKey, timestamp',
  readingNotes: '++id, scriptureId, sectionId, createdAt',
});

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
}

export function recordCrack(details: CrackDetails) {
  return recordPractice('crack', { ...details });
}
