// Anfragen lesen, Status ändern, löschen. Nur für angemeldete Nutzer.
import { sql } from '../../lib/db.js';
import { fremd } from '../../lib/http.js';
import { angemeldet } from '../../lib/sitzung.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (fremd(req)) return res.status(403).json({ fehler: 'Non autorisé.' });
  if (!angemeldet(req)) return res.status(401).json({ fehler: 'Veuillez vous connecter.' });
  try {
    if (req.method === 'GET') {
      const anfragen = await sql('SELECT id::text AS id, erstellt, seite, name, email, nachricht, status FROM anfragen ORDER BY erstellt DESC, anfragen.id DESC LIMIT 1000');
      return res.status(200).json({ anfragen });
    }
    const id = String(req.body?.id ?? '');
    if (!/^\d{1,18}$/.test(id)) return res.status(400).json({ fehler: 'Demande inconnue.' });
    let zeilen;
    if (req.method === 'PATCH') {
      if (!['neu', 'kontaktiert', 'erledigt'].includes(req.body.status)) return res.status(400).json({ fehler: 'Statut inconnu.' });
      zeilen = await sql('UPDATE anfragen SET status = $2 WHERE id = $1::bigint RETURNING id', [id, req.body.status]);
    } else if (req.method === 'DELETE') {
      zeilen = await sql('DELETE FROM anfragen WHERE id = $1::bigint RETURNING id', [id]);
    } else {
      res.setHeader('Allow', 'GET, PATCH, DELETE');
      return res.status(405).json({ fehler: 'Non autorisé.' });
    }
    return zeilen.length ? res.status(200).json({ ok: true }) : res.status(404).json({ fehler: 'Cette demande n’existe plus.' });
  } catch (err) {
    console.error('Admin:', err.code || err.message);
    return res.status(503).json({ fehler: 'La base de données ne répond pas.' });
  }
}
