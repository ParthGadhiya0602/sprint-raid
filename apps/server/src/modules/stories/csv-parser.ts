import Papa from 'papaparse';

export interface ParsedStory { key: string | null; title: string; description: string }
export interface CsvError { row: number; message: string }

export const MAX_IMPORT_ROWS = 500;

/** Header row required; columns key, title (alias: summary), description — case-insensitive. */
export function parseStoriesCsv(text: string): { stories: ParsedStory[]; errors: CsvError[] } {
  const parsed = Papa.parse<Record<string, string>>(text.replace(/^﻿/, ''), {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => {
      const k = h.trim().toLowerCase();
      return k === 'summary' ? 'title' : k;
    },
  });
  if (parsed.data.length > MAX_IMPORT_ROWS) {
    return { stories: [], errors: [{ row: 0, message: `Max ${MAX_IMPORT_ROWS} stories per import` }] };
  }
  const stories: ParsedStory[] = [];
  const errors: CsvError[] = [];
  parsed.data.forEach((r, i) => {
    const row = i + 2; // header is row 1
    const title = (r.title ?? '').trim();
    if (!title) {
      errors.push({ row, message: `Row ${row} has no title` });
      return;
    }
    stories.push({ key: (r.key ?? '').trim() || null, title, description: (r.description ?? '').trim() });
  });
  return { stories, errors };
}
