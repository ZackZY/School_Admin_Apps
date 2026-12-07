import express, { type ErrorRequestHandler, type Request, type Response } from 'express';
import type { Pool } from 'pg';
import { DatabaseError } from 'pg';
import path from 'node:path';
import { validateClass, validateTeacher } from '../../shared/school.js';
import { addClass, addTeacher, listClasses, listTeachers } from './records.js';
import { apiRoot } from './database.js';

function readStrings<K extends string>(req: Request, keys: readonly K[]): Record<K, string> {
  const fields = {} as Record<K, string>;
  for (const key of keys) {
    const value: unknown = req.body?.[key];
    fields[key] = typeof value === 'string' ? value : '';
  }
  return fields;
}

function invalid(res: Response, errors: Partial<Record<string, string>>) {
  const message = Object.values(errors)[0];
  if (message) res.status(400).json({ error: message });
  return Boolean(message);
}

export function createApp(pool: Pool) {
  const app = express();
  app.disable('x-powered-by');
  app.use('/api', express.json({ limit: '32kb' }));
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (req.method === 'POST' && !req.is('application/json')) {
      res.status(415).json({ error: 'Send the request as application/json.' });
      return;
    }
    next();
  });

  app.get('/api/teachers', async (req, res) => {
    res.json({ data: await listTeachers(pool, req.query.availableForClass === 'true') });
  });
  app.post('/api/teachers', async (req, res) => {
    const teacher = readStrings(req, ['name', 'subject', 'email', 'contactNumber'] as const);
    if (invalid(res, validateTeacher(teacher))) return;
    await addTeacher(pool, teacher);
    res.status(201).end();
  });
  app.get('/api/classes', async (_req, res) => {
    res.json({ data: await listClasses(pool) });
  });
  app.post('/api/classes', async (req, res) => {
    const input = readStrings(req, ['level', 'name', 'teacherEmail'] as const);
    if (invalid(res, validateClass(input))) return;
    if (!await addClass(pool, input)) {
      res.status(400).json({ error: 'The selected teacher does not exist.' });
      return;
    }
    res.status(201).end();
  });
  app.use('/api', (_req, res) => { res.status(404).json({ error: 'API endpoint not found.' }); });

  const webRoot = path.resolve(apiRoot, '../web/dist');
  app.use(express.static(webRoot));
  app.get(['/', '/classes', '/classes/new', '/teachers', '/teachers/new'], (_req, res) => {
    res.sendFile(path.join(webRoot, 'index.html'));
  });

  const handleError: ErrorRequestHandler = (error, _req, res, next) => {
    if (res.headersSent) return next(error);
    if (error instanceof DatabaseError && error.code === '23505') {
      const message = error.constraint === 'teachers_email_key'
        ? 'A teacher with this email address already exists.'
        : 'This teacher is already assigned to a class.';
      res.status(409).json({ error: message });
      return;
    }
    if (error.type === 'entity.parse.failed' || error.type === 'entity.too.large') {
      const tooLarge = error.type === 'entity.too.large';
      res.status(tooLarge ? 413 : 400).json({ error: tooLarge ? 'Request body is too large.' : 'Request body must be valid JSON.' });
      return;
    }
    if (error.status === 415) {
      res.status(415).json({ error: 'Unsupported request encoding.' });
      return;
    }
    console.error('Request failed', error);
    res.status(500).json({ error: 'The request could not be completed.' });
  };
  app.use(handleError);
  return app;
}
