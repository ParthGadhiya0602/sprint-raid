import Papa from 'papaparse';

export interface ParsedStory { key: string | null; title: string; description: string }
export interface CsvRowError { row: number; message: string }
export interface CsvParseResult { stories: ParsedStory[]; errors: CsvRowError[] }

/** Header row required; columns key, title (alias: summary), description — case-insensitive. */
export class CsvStoryParser {
  static readonly MAX_ROWS = 500;

  parse(text: string): CsvParseResult {
    const parsed = Papa.parse<Record<string, string>>(text.replace(/^﻿/, ''), {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => {
        const key = h.trim().toLowerCase();
        return key === 'summary' ? 'title' : key;
      },
    });
    if (parsed.data.length > CsvStoryParser.MAX_ROWS) {
      return { stories: [], errors: [{ row: 0, message: `Max ${CsvStoryParser.MAX_ROWS} stories per import` }] };
    }
    const stories: ParsedStory[] = [];
    const errors: CsvRowError[] = [];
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
}
