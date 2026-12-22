import type { ScriptureProgress, ScriptureSection } from '../types';

export interface ScriptureMeta {
  id: string;
  title: string;
  fullTitle: string;
  sectionCount: number;
}

export interface ScriptureBook {
  id: string;
  title: string;
  source: string;
  sections: ScriptureSection[];
}

async function load<T>(file: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${import.meta.env.BASE_URL}data/scriptures/${file}.json`, { signal });
  if (!response.ok) throw new Error('经卷暂不可用');
  return response.json();
}

let catalog: Promise<ScriptureMeta[]> | undefined;
export function loadCatalog() {
  return catalog ??= load<ScriptureMeta[]>('catalog').catch((error) => {
    catalog = undefined;
    throw error;
  });
}

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isTextArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(entry => typeof entry === 'string');
}

function isSection(value: unknown): value is ScriptureSection {
  if (!isObject(value)) return false;
  const { paragraphs, glossary, keyTakeaways, microPractice } = value;
  return typeof value.id === 'string' && typeof value.title === 'string'
    && typeof value.chapterTitle === 'string' && typeof value.translation === 'string'
    && Number.isInteger(value.sectionIndex) && typeof value.estimatedMinutes === 'number'
    && isTextArray(paragraphs) && paragraphs.some(text => text.trim())
    && isTextArray(keyTakeaways)
    && isObject(glossary) && Object.values(glossary).every(entry =>
      isObject(entry) && typeof entry.pinyin === 'string' && typeof entry.meaning === 'string')
    && (microPractice === undefined || (isObject(microPractice) && typeof microPractice.prompt === 'string'
      && (microPractice.recommendedMethod === undefined || ['nose', 'breath_count', 'thoughts'].some(method => method === microPractice.recommendedMethod))));
}

export async function loadScripture(id: string, signal?: AbortSignal): Promise<ScriptureBook> {
  const book = await load<unknown>(encodeURIComponent(id), signal);
  if (!isObject(book) || book.id !== id || typeof book.title !== 'string' || typeof book.source !== 'string'
    || !Array.isArray(book.sections) || book.sections.length === 0 || !book.sections.every(isSection)) {
    throw new Error('经卷格式有误');
  }
  return { id, title: book.title, source: book.source, sections: book.sections };
}

export function nextActiveBook(catalog: ScriptureMeta[], progress: ScriptureProgress[]) {
  const ordered = progress.filter((item) => item.active)
    .sort((a, b) => (b.lastReadAt ?? 0) - (a.lastReadAt ?? 0));
  for (const item of ordered) {
    const book = catalog.find((entry) => entry.id === item.scriptureId && entry.sectionCount > item.completed.length);
    if (book) return book;
  }
}
