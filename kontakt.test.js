import test from 'node:test';
import assert from 'node:assert/strict';
import { erstelleHandler, pruefe } from './api/kontakt.js';

const gut = { seite: 'talent', name: 'Ada', email: 'ada@example.com', nachricht: 'Ich suche eine Stelle im Backoffice.' };
async function ruf(body, { headers = {}, method = 'POST', fehler } = {}) {
  const gesendet = [];
  const res = { setHeader() {}, status(s) { this.code = s; return this; }, json(o) { this.body = o; }, send(o) { this.body = o; }, redirect(s, u) { this.code = s; this.ziel = u; } };
  await erstelleHandler(async (d) => { if (fehler) throw new Error('x'); gesendet.push(d); })({ method, body, headers: { accept: 'application/json', host: 'a.de', ...headers } }, res);
  return { res, gesendet };
}
test('gültige Nachricht wird verschickt', async () => {
  const { res, gesendet } = await ruf(gut);
  assert.equal(res.code, 200); assert.equal(gesendet[0].seite, 'Talent');
});
test('ungültige Angaben werden abgelehnt', async () => {
  for (const x of [{ name: '' }, { email: 'falsch' }, { email: 'a@example.com, c@example.com' }, { nachricht: 'kurz' }]) {
    const { res, gesendet } = await ruf({ ...gut, ...x });
    assert.equal(res.code, 400); assert.equal(gesendet.length, 0);
  }
  assert.equal((await ruf(undefined)).res.code, 400);
});
test('Zeilenumbrüche im Namen werden entfernt', () => {
  assert.equal(pruefe({ ...gut, name: 'A\r\nBcc: B' }).daten.name, 'A Bcc: B');
});
test('Spam-Falle verschickt nichts', async () => {
  const { res, gesendet } = await ruf({ ...gut, website: 'x' });
  assert.equal(res.code, 200); assert.equal(gesendet.length, 0);
});
test('fremde Herkunft und falsche Methode', async () => {
  assert.equal((await ruf(gut, { headers: { origin: 'https://b.de' } })).res.code, 403);
  assert.equal((await ruf(gut, { headers: { origin: 'https://a.de' } })).res.code, 200);
  assert.equal((await ruf(gut, { method: 'GET' })).res.code, 405);
});
test('Fehler beim Versand wird gemeldet', async () => { assert.equal((await ruf(gut, { fehler: true })).res.code, 502); });
test('ohne JavaScript folgt die Danke-Seite', async () => { assert.equal((await ruf(gut, { headers: { accept: 'text/html' } })).res.ziel, '/danke'); });
