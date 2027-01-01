// Datenbank: Neon Postgres. Tabellen werden beim ersten Zugriff angelegt.
import { neon } from '@neondatabase/serverless';

const TABELLEN = [
  `CREATE TABLE IF NOT EXISTS anfragen (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    erstellt TIMESTAMPTZ NOT NULL DEFAULT now(),
    seite TEXT NOT NULL CHECK (seite IN ('unternehmen', 'talent')),
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    nachricht TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'neu' CHECK (status IN ('neu', 'kontaktiert', 'erledigt'))
  )`,
  `CREATE TABLE IF NOT EXISTS versuche (
    art TEXT NOT NULL,
    absender TEXT NOT NULL,
    zeit TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  'CREATE INDEX IF NOT EXISTS versuche_suche ON versuche (art, absender, zeit)',
];

let verbindung;
let bereit;

// Nur für Tests und die lokale Vorschau: eigene Datenbank einsetzen
export function setzeDatenbank(abfrage) { verbindung = abfrage; bereit = undefined; }

export async function sql(text, werte = []) {
  if (!verbindung) {
    const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    if (!url) throw new Error('DATABASE_URL fehlt');
    const client = neon(url);
    verbindung = (t, w) => client.query(t, w);
  }
  bereit ??= (async () => { for (const t of TABELLEN) await verbindung(t, []); })()
    .catch((err) => { bereit = undefined; throw err; });
  await bereit;
  return verbindung(text, werte);
}

// Zählt Versuche im Zeitfenster und merkt sich den neuen. true = zu viele.
export async function zuViele(art, absender, max, minuten) {
  await sql("DELETE FROM versuche WHERE zeit < now() - interval '1 day'");
  const [{ n }] = await sql(
    'SELECT count(*)::int AS n FROM versuche WHERE art = $1 AND absender = $2 AND zeit > now() - make_interval(mins => $3::int)',
    [art, absender, minuten],
  );
  if (n >= max) return true;
  await sql('INSERT INTO versuche (art, absender) VALUES ($1, $2)', [art, absender]);
  return false;
}
