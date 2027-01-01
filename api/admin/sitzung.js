// POST = anmelden, DELETE = abmelden
import { zuViele } from '../../lib/db.js';
import { absender, fremd } from '../../lib/http.js';
import { eingerichtet, leeresCookie, neuesCookie, richtig } from '../../lib/sitzung.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (fremd(req)) return res.status(403).json({ fehler: 'Non autorisé.' });
  if (req.method === 'DELETE') {
    res.setHeader('Set-Cookie', leeresCookie());
    return res.status(200).json({ ok: true });
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, DELETE');
    return res.status(405).json({ fehler: 'Non autorisé.' });
  }
  if (!eingerichtet()) return res.status(503).json({ fehler: 'L’accès admin n’est pas encore réglé dans Vercel (ADMIN_BENUTZER et ADMIN_PASSWORT, 10 caractères minimum).' });
  try {
    if (await zuViele('anmeldung', absender(req), 8, 15) || await zuViele('anmeldung', 'alle', 60, 15)) {
      return res.status(429).json({ fehler: 'Trop d’essais. Réessayez dans 15 minutes.' });
    }
  } catch (err) {
    console.error('Anmeldung:', err.code || err.message);
    return res.status(503).json({ fehler: 'La base de données ne répond pas.' });
  }
  if (!richtig(req.body?.benutzer ?? '', req.body?.passwort ?? '')) return res.status(401).json({ fehler: 'Identifiant ou mot de passe incorrect.' });
  res.setHeader('Set-Cookie', neuesCookie());
  return res.status(200).json({ ok: true });
}
