import { Router, type Request, type Response } from 'express';
import express from 'express';
import type { ScaleId } from '@sprint-raid/game';
import * as repo from './db/repo';
import { parseStoriesCsv } from './import/csv';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SCALES: ScaleId[] = ['fibonacci', 'tshirt'];

type TeamReq = Request<{ teamId: string }>;

/** 404 for malformed ids so they never reach Postgres as invalid uuids. */
async function requireTeam(req: TeamReq, res: Response) {
  const team = UUID.test(req.params.teamId) ? await repo.getTeam(req.params.teamId) : null;
  if (!team) res.status(404).json({ error: 'Team not found' });
  return team;
}

async function requireFacilitator(req: TeamReq, res: Response) {
  const team = await requireTeam(req, res);
  if (!team) return null;
  const key = req.get('x-facilitator-key');
  if (!key || !(await repo.verifyFacilitator(team.id, key))) {
    res.status(401).json({ error: 'Facilitator key required' });
    return null;
  }
  return team;
}

export function apiRouter() {
  const r = Router();
  r.use(express.json({ limit: '100kb' }));
  r.use(express.text({ type: 'text/csv', limit: '1mb' }));

  r.post('/teams', async (req, res) => {
    const name = String(req.body?.name ?? '').trim();
    const scaleId = (req.body?.scaleId ?? 'fibonacci') as ScaleId;
    if (!name || name.length > 80) return void res.status(400).json({ error: 'Team name is required (max 80 characters)' });
    if (!SCALES.includes(scaleId)) return void res.status(400).json({ error: 'Unknown scale' });
    res.json(await repo.createTeam(name, scaleId));
  });

  r.get('/teams/:teamId', async (req: TeamReq, res) => {
    const team = await requireTeam(req, res);
    if (team) res.json(team);
  });

  r.get('/teams/:teamId/roster', async (req: TeamReq, res) => {
    const team = await requireTeam(req, res);
    if (team) res.json(await repo.listRoster(team.id));
  });

  r.post('/teams/:teamId/roster', async (req: TeamReq, res) => {
    const team = await requireTeam(req, res);
    if (!team) return;
    const name = String(req.body?.name ?? '').trim();
    if (!name || name.length > 40) return void res.status(400).json({ error: 'Name is required (max 40 characters)' });
    res.json(await repo.addRosterMember(team.id, name));
  });

  r.get('/teams/:teamId/stories', async (req: TeamReq, res) => {
    const team = await requireFacilitator(req, res);
    if (team) res.json(await repo.listStories(team.id, { unestimatedOnly: false }));
  });

  r.post('/teams/:teamId/stories/import', async (req: TeamReq, res) => {
    const team = await requireFacilitator(req, res);
    if (!team) return;
    if (typeof req.body !== 'string') return void res.status(400).json({ error: 'Send the CSV as text/csv' });
    const { stories, errors } = parseStoriesCsv(req.body);
    res.json({ imported: await repo.insertStories(team.id, stories), errors });
  });

  r.post('/teams/:teamId/sessions', async (req: TeamReq, res) => {
    const team = await requireFacilitator(req, res);
    if (!team) return;
    const threshold = Number(req.body?.threshold ?? 2);
    if (!Number.isInteger(threshold) || threshold < 0 || threshold > 6) {
      return void res.status(400).json({ error: 'Threshold must be 0-6' });
    }
    res.json(await repo.createSession(team.id, threshold));
  });

  r.get('/sessions/:code', async (req, res) => {
    const s = await repo.getSessionByCode(req.params.code);
    if (!s) return void res.status(404).json({ error: 'Room not found' });
    res.json({ teamId: s.teamId, scaleId: s.scaleId, ended: !!s.endedAt });
  });

  return r;
}
