import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { setzeDatenbank } from '../lib/db.js';
import kontakt, { pruefe } from '../api/kontakt.js';
import sitzung from '../api/admin/sitzung.js';
import anfragen from '../api/admin/anfragen.js';
import { angemeldet, neuesCookie } from '../lib/sitzung.js';

const gut = { seite: 'talent', name: 'Ada', email: 'ada@example.com', nachricht: 'Ich suche eine Stelle im Backoffice.' };
const zugang = { benutzer: 'chef', passwort: 'ein-langes-passwort' };
beforeEach(() => {
  process.env.ADMIN_BENUTZER = zugang.benutzer; process.env.ADMIN_PASSWORT = zugang.passwort;
  const db = new PGlite();
  setzeDatenbank(async (t, w) => (await db.query(t, w)).rows);
});
async function ruf(handler, method, body, headers = {}) {
  const res = { kopf: {}, setHeader(k, v) { this.kopf[k] = v; }, status(s) { this.code = s; return this; }, json(o) { this.body = o; }, send(o) { this.body = o; }, redirect(s, u) { this.code = s; this.ziel = u; } };
  await handler({ method, body, headers: { accept: 'application/json', host: 'a.de', 'x-real-ip': '1.2.3.4', ...headers } }, res);
  return res;
}
const login = async () => ({ cookie: (await ruf(sitzung, 'POST', zugang)).kopf['Set-Cookie'].split(';')[0] });

test('Anfrage speichern, lesen, ändern, löschen', async () => {
  assert.equal((await ruf(kontakt, 'POST', gut)).code, 200);
  const c = await login();
  const [a] = (await ruf(anfragen, 'GET', undefined, c)).body.anfragen;
  assert.equal(a.name, 'Ada'); assert.equal(a.status, 'neu');
  assert.equal((await ruf(anfragen, 'PATCH', { id: a.id, status: 'kontaktiert' }, c)).code, 200);
  assert.equal((await ruf(anfragen, 'PATCH', { id: a.id, status: 'x' }, c)).code, 400);
  assert.equal((await ruf(anfragen, 'GET', undefined, c)).body.anfragen[0].status, 'kontaktiert');
  assert.equal((await ruf(anfragen, 'DELETE', { id: a.id }, c)).code, 200);
  assert.equal((await ruf(anfragen, 'DELETE', { id: a.id }, c)).code, 404);
  assert.equal((await ruf(anfragen, 'DELETE', { id: '1 OR 1=1' }, c)).code, 400);
});
test('ohne Anmeldung kein Zugriff', async () => {
  for (const m of ['GET', 'PATCH', 'DELETE']) assert.equal((await ruf(anfragen, m, { id: '1', status: 'neu' })).code, 401);
  assert.equal((await ruf(anfragen, 'GET', undefined, { cookie: 'fk_admin=9999999999.falsch' })).code, 401);
});
test('Sitzung läuft ab und endet bei neuem Passwort', () => {
  const req = { headers: { cookie: neuesCookie().split(';')[0] } };
  assert.equal(angemeldet(req), true);
  assert.equal(angemeldet(req, Date.now() + 13 * 3600e3), false);
  process.env.ADMIN_PASSWORT = 'ein-anderes-passwort';
  assert.equal(angemeldet(req), false);
});
test('falsches Passwort und zu viele Versuche', async () => {
  for (let i = 0; i < 8; i++) assert.equal((await ruf(sitzung, 'POST', { ...zugang, passwort: 'x' })).code, 401);
  assert.equal((await ruf(sitzung, 'POST', zugang)).code, 429);
});
test('ohne eingerichteten Zugang ist die Anmeldung gesperrt', async () => {
  process.env.ADMIN_PASSWORT = ''; assert.equal((await ruf(sitzung, 'POST', { benutzer: 'chef', passwort: '' })).code, 503);
  process.env.ADMIN_PASSWORT = 'neun-zei.'; assert.equal((await ruf(sitzung, 'POST', { benutzer: 'chef', passwort: 'neun-zei.' })).code, 503);
});
test('ungültige Anfragen, Spam und fremde Seiten', async () => {
  for (const x of [{ name: '' }, { email: 'falsch' }, { nachricht: 'kurz' }]) assert.equal((await ruf(kontakt, 'POST', { ...gut, ...x })).code, 400);
  assert.equal((await ruf(kontakt, 'POST', undefined)).code, 400);
  assert.equal((await ruf(kontakt, 'POST', { ...gut, website: 'x' })).code, 200);
  for (const h of [kontakt, sitzung, anfragen]) assert.equal((await ruf(h, 'POST', gut, { origin: 'https://b.de' })).code, 403);
  assert.equal((await ruf(kontakt, 'GET')).code, 405);
  assert.equal((await ruf(anfragen, 'GET', undefined, await login())).body.anfragen.length, 0);
  assert.equal(pruefe({ ...gut, name: 'A\r\nB' }).daten.name, 'A B');
});
test('höchstens fünf Anfragen pro Stunde', async () => {
  for (let i = 0; i < 5; i++) assert.equal((await ruf(kontakt, 'POST', gut)).code, 200);
  assert.equal((await ruf(kontakt, 'POST', gut)).code, 429);
});
test('Datenbankfehler wird ehrlich gemeldet', async () => {
  setzeDatenbank(async () => { throw new Error('weg'); });
  assert.equal((await ruf(kontakt, 'POST', gut)).code, 503);
});
test('ohne JavaScript folgt die Danke-Seite', async () => { assert.equal((await ruf(kontakt, 'POST', gut, { accept: 'text/html' })).ziel, '/danke'); });
test('ein Passwort mit zehn Zeichen reicht', async () => {
  process.env.ADMIN_PASSWORT = 'zehn-zeich';
  assert.equal((await ruf(sitzung, 'POST', { benutzer: 'chef', passwort: 'zehn-zeich' })).code, 200);
});
test('nur genau die Zugangsdaten aus der Umgebung öffnen den Admin-Bereich', async () => {
  const falsch = [
    { benutzer: 'chef', passwort: 'irgendetwas' }, { benutzer: 'jemand', passwort: zugang.passwort },
    { benutzer: 'chef', passwort: '' }, { benutzer: '', passwort: '' }, {},
    { benutzer: 'chef', passwort: zugang.passwort.toUpperCase() }, { benutzer: ['chef'], passwort: { a: 1 } },
  ];
  for (const f of falsch) {
    const r = await ruf(sitzung, 'POST', f);
    assert.equal(r.code, 401); assert.equal(r.kopf['Set-Cookie'], undefined);
  }
  assert.equal((await ruf(sitzung, 'POST', zugang)).code, 200);
});
