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

async function load<T>(file: string): Promise<T> {
  const response = await fetch(`${import.meta.env.BASE_URL}data/scriptures/${file}.json`);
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

export function loadScripture(id: string) {
  return load<ScriptureBook>(encodeURIComponent(id));
}

export function nextActiveBook(catalog: ScriptureMeta[], progress: ScriptureProgress[]) {
  const ordered = progress.filter((item) => item.active)
    .sort((a, b) => (b.lastReadAt ?? 0) - (a.lastReadAt ?? 0));
  for (const item of ordered) {
    const book = catalog.find((entry) => entry.id === item.scriptureId && entry.sectionCount > item.completed.length);
    if (book) return book;
  }
}
