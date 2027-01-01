import { createHash } from 'node:crypto';

// Nur Anfragen von der eigenen Website annehmen
export function fremd(req) {
  const herkunft = req.headers.origin;
  if (!herkunft) return false;
  try { return new URL(herkunft).host !== req.headers.host; } catch { return true; }
}

// IP-Adresse nur gekürzt als Prüfsumme, wird nach einem Tag gelöscht
export function absender(req) {
  const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || 'unbekannt').split(',')[0].trim();
  return createHash('sha256').update(`fernkraft:${process.env.ADMIN_PASSWORT || ''}:${ip}`).digest('hex').slice(0, 32);
}
