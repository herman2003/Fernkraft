// Vorschau auf dem eigenen Computer: npm start. Die Datenbank ist nur ein Test im Arbeitsspeicher.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { setzeDatenbank } from './lib/db.js';
import kontakt from './api/kontakt.js';
import sitzung from './api/admin/sitzung.js';
import anfragen from './api/admin/anfragen.js';

const test = new PGlite();
setzeDatenbank(async (t, w) => (await test.query(t, w)).rows);
process.env.ADMIN_BENUTZER ||= 'lokal';
process.env.ADMIN_PASSWORT ||= 'nur-lokal-zum-testen';

const port = process.env.PORT || 3000;
const api = { '/api/kontakt': kontakt, '/api/admin/sitzung': sitzung, '/api/admin/anfragen': anfragen };
const typen = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain' };
const kopf = JSON.parse(await readFile('vercel.json', 'utf8')).headers[0].headers;

createServer(async (req, res) => {
  const pfad = new URL(req.url, 'http://x').pathname;
  kopf.forEach((h) => res.setHeader(h.key, h.value));
  if (api[pfad]) {
    let roh = '';
    for await (const t of req) roh += t;
    try { req.body = String(req.headers['content-type']).includes('json') ? JSON.parse(roh) : Object.fromEntries(new URLSearchParams(roh)); } catch { req.body = {}; }
    res.status = (s) => { res.statusCode = s; return res; };
    res.json = (o) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); };
    res.send = (s) => { res.setHeader('Content-Type', 'text/plain; charset=utf-8'); res.end(s); };
    res.redirect = (s, u) => { res.statusCode = s; res.setHeader('Location', u); res.end(); };
    return api[pfad](req, res);
  }
  const sicher = normalize(pfad);
  const datei = sicher === '/' ? '/index.html' : extname(sicher) ? sicher : `${sicher}.html`;
  try {
    const inhalt = await readFile(join('dist', datei));
    res.setHeader('Content-Type', typen[extname(datei)] || 'application/octet-stream');
    res.end(inhalt);
  } catch {
    res.statusCode = 404;
    res.setHeader('Content-Type', typen['.html']);
    res.end(await readFile('dist/404.html'));
  }
}).listen(port, () => console.log(`http://localhost:${port} – Admin: /admin (Benutzer "lokal", Passwort "nur-lokal-zum-testen")`));
