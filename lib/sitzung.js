// Anmeldung für den Admin-Bereich. Benutzer und Passwort stehen nur in Vercel.
import { createHmac, hkdfSync, createHash, timingSafeEqual } from 'node:crypto';

const COOKIE = 'fk_admin';
const DAUER = 12 * 60 * 60; // Sekunden

const gleich = (a, b) => timingSafeEqual(createHash('sha256').update(String(a)).digest(), createHash('sha256').update(String(b)).digest());
export const eingerichtet = () => Boolean(process.env.ADMIN_BENUTZER) && String(process.env.ADMIN_PASSWORT || '').length >= 12;
const schluessel = () => Buffer.from(hkdfSync('sha256', process.env.ADMIN_PASSWORT, process.env.ADMIN_BENUTZER, 'fernkraft-sitzung', 32));
const unterschrift = (t) => createHmac('sha256', schluessel()).update(t).digest('base64url');

export function richtig(benutzer, passwort) {
  const a = gleich(benutzer, process.env.ADMIN_BENUTZER);
  const b = gleich(passwort, process.env.ADMIN_PASSWORT);
  return a && b;
}
const cookie = (wert, dauer) => `${COOKIE}=${wert}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${dauer}`;
export function neuesCookie(jetzt = Date.now()) {
  const ablauf = String(Math.floor(jetzt / 1000) + DAUER);
  return cookie(`${ablauf}.${unterschrift(ablauf)}`, DAUER);
}
export const leeresCookie = () => cookie('', 0);

export function angemeldet(req, jetzt = Date.now()) {
  if (!eingerichtet()) return false;
  const wert = String(req.headers.cookie || '').split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  const [ablauf, zeichen] = (wert || '').split('.');
  if (!/^\d+$/.test(ablauf || '') || !zeichen) return false;
  return gleich(zeichen, unterschrift(ablauf)) && Number(ablauf) > jetzt / 1000;
}
