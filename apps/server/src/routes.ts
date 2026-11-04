import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { ScaleId } from '@sprint-raid/game';
import * as repo from './db/repo';
import { parseStoriesCsv } from './import/csv';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SCALES: ScaleId[] = ['fibonacci', 'tshirt'];

type TeamParams = { Params: { teamId: string } };

function badRequest(reply: FastifyReply, message: string) {
  return reply.code(400).send({ error: message });
}

/** 404 for malformed ids so they never reach Postgres as invalid uuids. */
async function requireTeam(req: FastifyRequest<TeamParams>, reply: FastifyReply) {
  const team = UUID.test(req.params.teamId) ? await repo.getTeam(req.params.teamId) : null;
  if (!team) {
    reply.code(404).send({ error: 'Team not found' });
    return null;
  }
  return team;
}

async function requireFacilitator(req: FastifyRequest<TeamParams>, reply: FastifyReply) {
  const team = await requireTeam(req, reply);
  if (!team) return null;
  const key = req.headers['x-facilitator-key'];
  if (typeof key !== 'string' || !(await repo.verifyFacilitator(team.id, key))) {
    reply.code(401).send({ error: 'Facilitator key required' });
    return null;
  }
  return team;
}

export function registerRoutes(app: FastifyInstance) {
  app.addContentTypeParser('text/csv', { parseAs: 'string', bodyLimit: 1024 * 1024 }, (_req, body, done) => done(null, body));

  app.post<{ Body: { name?: string; scaleId?: ScaleId } }>('/api/teams', async (req, reply) => {
    const name = String(req.body?.name ?? '').trim();
    const scaleId = req.body?.scaleId ?? 'fibonacci';
    if (!name || name.length > 80) return badRequest(reply, 'Team name is required (max 80 characters)');
    if (!SCALES.includes(scaleId)) return badRequest(reply, 'Unknown scale');
    return repo.createTeam(name, scaleId);
  });

  app.get<TeamParams>('/api/teams/:teamId', async (req, reply) => {
    const team = await requireTeam(req, reply);
    return team ?? reply;
  });

  app.get<TeamParams>('/api/teams/:teamId/roster', async (req, reply) => {
    const team = await requireTeam(req, reply);
    return team ? repo.listRoster(team.id) : reply;
  });

  app.post<TeamParams & { Body: { name?: string } }>('/api/teams/:teamId/roster', async (req, reply) => {
    const team = await requireTeam(req, reply);
    if (!team) return reply;
    const name = String(req.body?.name ?? '').trim();
    if (!name || name.length > 40) return badRequest(reply, 'Name is required (max 40 characters)');
    return repo.addRosterMember(team.id, name);
  });

  app.get<TeamParams>('/api/teams/:teamId/stories', async (req, reply) => {
    const team = await requireFacilitator(req, reply);
    return team ? repo.listStories(team.id, { unestimatedOnly: false }) : reply;
  });

  app.post<TeamParams & { Body: string }>('/api/teams/:teamId/stories/import', async (req, reply) => {
    const team = await requireFacilitator(req, reply);
    if (!team) return reply;
    if (typeof req.body !== 'string') return badRequest(reply, 'Send the CSV as text/csv');
    const { stories, errors } = parseStoriesCsv(req.body);
    const imported = await repo.insertStories(team.id, stories);
    return { imported, errors };
  });

  app.post<TeamParams & { Body: { threshold?: number } }>('/api/teams/:teamId/sessions', async (req, reply) => {
    const team = await requireFacilitator(req, reply);
    if (!team) return reply;
    const threshold = Number(req.body?.threshold ?? 2);
    if (!Number.isInteger(threshold) || threshold < 0 || threshold > 6) return badRequest(reply, 'Threshold must be 0-6');
    return repo.createSession(team.id, threshold);
  });

  app.get<{ Params: { code: string } }>('/api/sessions/:code', async (req, reply) => {
    const s = await repo.getSessionByCode(req.params.code);
    if (!s) return reply.code(404).send({ error: 'Room not found' });
    return { teamId: s.teamId, scaleId: s.scaleId, ended: !!s.endedAt };
  });
}
