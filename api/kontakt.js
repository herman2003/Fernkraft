// Speichert Anfragen aus dem Kontaktformular in der Datenbank.
import { sql, zuViele } from '../lib/db.js';
import { absender, fremd } from '../lib/http.js';

const einzeilig = (wert, max) => String(wert ?? '').replace(/[\r\n\t\0]+/g, ' ').trim().slice(0, max);

export function pruefe(body) {
  const b = body && typeof body === 'object' ? body : {};
  const daten = {
    seite: b.seite === 'talent' ? 'talent' : 'unternehmen',
    name: einzeilig(b.name, 120),
    email: einzeilig(b.email, 200),
    nachricht: String(b.nachricht ?? '').replace(/\0/g, '').trim().slice(0, 5000),
  };
  if (!daten.name) return { fehler: 'Bitte geben Sie Ihren Namen an.' };
  if (!/^[^\s@<>,;:"]+@[^\s@<>,;:"]+\.[^\s@<>,;:"]{2,}$/.test(daten.email)) return { fehler: 'Bitte prüfen Sie Ihre E-Mail-Adresse.' };
  if (daten.nachricht.length < 10) return { fehler: 'Bitte schreiben Sie kurz, was Sie suchen.' };
  return { daten };
}

export default async function handler(req, res) {
  const alsJson = String(req.headers.accept || '').includes('application/json');
  const antwort = (status, inhalt) => {
    if (alsJson) return res.status(status).json(inhalt);
    if (status === 200) return res.redirect(303, '/danke');
    return res.status(status).send(inhalt.fehler);
  };
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ fehler: 'Nicht erlaubt.' });
  }
  if (fremd(req)) return antwort(403, { fehler: 'Nicht erlaubt.' });
  // Unsichtbares Feld: nur automatische Programme füllen es aus
  if (req.body?.website) return antwort(200, { ok: true });
  const { daten, fehler } = pruefe(req.body);
  if (fehler) return antwort(400, { fehler });
  try {
    if (await zuViele('kontakt', absender(req), 5, 60)) return antwort(429, { fehler: 'Sie haben gerade mehrere Nachrichten gesendet. Bitte versuchen Sie es in einer Stunde noch einmal.' });
    await sql('INSERT INTO anfragen (seite, name, email, nachricht) VALUES ($1, $2, $3, $4)', [daten.seite, daten.name, daten.email, daten.nachricht]);
    return antwort(200, { ok: true });
  } catch (err) {
    console.error('Kontaktformular:', err.code || err.message);
    return antwort(503, { fehler: 'Ihre Anfrage konnte nicht gespeichert werden. Bitte rufen Sie uns an oder versuchen Sie es später noch einmal.' });
  }
}
