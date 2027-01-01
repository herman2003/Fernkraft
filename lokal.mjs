// Kleiner Server zum Ansehen auf dem eigenen Computer: npm start
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { erstelleHandler } from './api/kontakt.js';

const port = process.env.PORT || 3000;
const typen = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain' };
const kopf = JSON.parse(await readFile('vercel.json', 'utf8')).headers[0].headers;
// Lokal wird nichts verschickt, die Nachricht erscheint nur im Terminal.
const kontakt = erstelleHandler(async (d) => console.log('Nachricht (nicht verschickt):', d));

createServer(async (req, res) => {
  const pfad = new URL(req.url, 'http://x').pathname;
  kopf.forEach((h) => res.setHeader(h.key, h.value));
  if (pfad === '/api/kontakt') {
    let roh = '';
    for await (const t of req) roh += t;
    try { req.body = String(req.headers['content-type']).includes('json') ? JSON.parse(roh) : Object.fromEntries(new URLSearchParams(roh)); } catch { req.body = {}; }
    res.status = (s) => { res.statusCode = s; return res; };
    res.json = (o) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); };
    res.send = (s) => { res.setHeader('Content-Type', 'text/plain; charset=utf-8'); res.end(s); };
    res.redirect = (s, u) => { res.statusCode = s; res.setHeader('Location', u); res.end(); };
    return kontakt(req, res);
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
}).listen(port, () => console.log(`http://localhost:${port}`));
