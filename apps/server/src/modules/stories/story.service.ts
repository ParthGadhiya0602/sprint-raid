import { BadRequestError } from '../../shared/http-errors';
import { parseStoriesCsv, type CsvError } from './csv-parser';
import * as storyRepository from './story.repository';

export async function importCsv(teamId: string, csv: unknown): Promise<{ imported: number; errors: CsvError[] }> {
  if (typeof csv !== 'string') throw new BadRequestError('Send the CSV as text/csv');
  const { stories, errors } = parseStoriesCsv(csv);
  return { imported: await storyRepository.insertMany(teamId, stories), errors };
}

export const listAll = (teamId: string) => storyRepository.list(teamId, { unestimatedOnly: false });
export const listUnestimated = (teamId: string) => storyRepository.list(teamId, { unestimatedOnly: true });
