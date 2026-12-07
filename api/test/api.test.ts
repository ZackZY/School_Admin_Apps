import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { startTestApp } from './support.js';

let app: Awaited<ReturnType<typeof startTestApp>>;
before(async () => { app = await startTestApp(); });
after(async () => { await app?.close(); });
const mary = { name: 'Mary', subject: 'Mathematics', email: 'teachermary@gmail.com', contactNumber: '68129414' };
const ken = { name: 'Ken', subject: 'Mother Tongue Language', email: 'teacherken@gmail.com', contactNumber: '61824191' };
const classOne = { level: 'Primary 1', name: 'Class 1A', teacherEmail: mary.email };

function post(path: string, body: unknown) {
  return fetch(app.url + '/api/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
}
async function get(path: string) {
  const response = await fetch(app.url + '/api/' + path);
  assert.equal(response.status, 200);
  return response.json();
}
async function expectError(response: Response, status: number) {
  assert.equal(response.status, status);
  const body = await response.json() as { error: string };
  assert.deepEqual(Object.keys(body), ['error']);
  assert.ok(typeof body.error === 'string' && body.error.length > 0);
}

test('PDF examples, list shapes, availability and simultaneous assignment', async () => {
  assert.deepEqual(await get('teachers'), { data: [] });
  assert.deepEqual(await get('classes'), { data: [] });
  for (const teacher of [mary, ken]) {
    const response = await post('teachers', teacher);
    assert.equal(response.status, 201);
    assert.equal(await response.text(), '');
  }
  assert.deepEqual(await get('teachers'), { data: [mary, ken] });
  await expectError(await post('teachers', { ...mary, email: mary.email.toUpperCase() }), 409);
  await expectError(await post('classes', { ...classOne, teacherEmail: 'missing@example.com' }), 400);
  const simultaneous = await Promise.all([post('classes', classOne), post('classes', classOne)]);
  assert.deepEqual(simultaneous.map(r => r.status).sort(), [201, 409]);
  await expectError(simultaneous.find(r => r.status === 409)!, 409);
  assert.deepEqual(await get('teachers?availableForClass=true'), { data: [ken] });
  assert.equal((await post('classes', { level: 'Primary 2', name: 'Class 2B', teacherEmail: ken.email })).status, 201);
  assert.deepEqual(await get('classes'), { data: [
    { level: 'Primary 1', name: 'Class 1A', formTeacher: { name: 'Mary' } },
    { level: 'Primary 2', name: 'Class 2B', formTeacher: { name: 'Ken' } },
  ] });
  assert.deepEqual(await get('teachers?availableForClass=true'), { data: [] });
  assert.deepEqual(await get('teachers'), { data: [mary, ken] });
});

test('invalid values and malformed requests return meaningful JSON errors', async () => {
  for (const record of [{}, { ...mary, email: 'invalid' }, { ...mary, contactNumber: 68129414 },
    { ...mary, contactNumber: '123' }, { ...mary, subject: 'Unknown' }, { ...mary, name: '  ' }]) {
    await expectError(await post('teachers', record), 400);
  }
  await expectError(await post('classes', { ...classOne, level: 'Primary 7' }), 400);
  await expectError(await post('classes', { ...classOne, teacherEmail: '' }), 400);
  await expectError(await fetch(app.url + '/api/classes', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{',
  }), 400);
  await expectError(await fetch(app.url + '/api/teachers', { method: 'POST', body: 'plain text' }), 415);
  await expectError(await fetch(app.url + '/api/unknown'), 404);
});

test('grouped contact numbers keep leading zeros and emails are normalized', async () => {
  const teacher = { ...mary, email: '  LEADING@example.com ', contactNumber: '0123 4567' };
  assert.equal((await post('teachers', teacher)).status, 201);
  const result = await get('teachers') as { data: typeof mary[] };
  assert.deepEqual(result.data.at(-1), { ...teacher, email: 'leading@example.com', contactNumber: '01234567' });
});
