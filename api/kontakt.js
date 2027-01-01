import nodemailer from 'nodemailer';

// Nimmt Nachrichten aus dem Kontaktformular an und schickt sie per E-Mail weiter.
// Es wird nichts in einer Datenbank gespeichert.
// Umgebungsvariablen in Vercel: GMAIL_USER, GMAIL_APP_PASSWORD, KONTAKT_EMAIL.

const einzeilig = (wert, max) => String(wert ?? '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, max);

export function pruefe(body) {
  const b = body && typeof body === 'object' ? body : {};
  const daten = {
    seite: b.seite === 'talent' ? 'Talent' : 'Unternehmen',
    name: einzeilig(b.name, 120),
    email: einzeilig(b.email, 200),
    nachricht: String(b.nachricht ?? '').trim().slice(0, 5000),
  };
  if (!daten.name) return { fehler: 'Bitte geben Sie Ihren Namen an.' };
  if (!/^[^\s@<>,;:"]+@[^\s@<>,;:"]+\.[^\s@<>,;:"]{2,}$/.test(daten.email)) return { fehler: 'Bitte prüfen Sie Ihre E-Mail-Adresse.' };
  if (daten.nachricht.length < 10) return { fehler: 'Bitte schreiben Sie kurz, was Sie suchen.' };
  return { daten };
}

export function erstelleHandler(sende) {
  return async function handler(req, res) {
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
    // Nur Anfragen von der eigenen Website annehmen
    if (req.headers.origin) {
      let host = '';
      try { host = new URL(req.headers.origin).host; } catch { /* ungültig */ }
      if (host !== req.headers.host) return antwort(403, { fehler: 'Nicht erlaubt.' });
    }
    // Unsichtbares Feld: nur automatische Programme füllen es aus
    if (req.body?.website) return antwort(200, { ok: true });
    const { daten, fehler } = pruefe(req.body);
    if (fehler) return antwort(400, { fehler });
    try {
      await sende(daten);
      return antwort(200, { ok: true });
    } catch (err) {
      console.error('Kontaktformular:', err.code || err.message);
      return antwort(502, { fehler: 'Die Nachricht konnte nicht gesendet werden. Bitte rufen Sie uns an oder versuchen Sie es später noch einmal.' });
    }
  };
}

async function sendePerGmail(daten) {
  const { GMAIL_USER: user, GMAIL_APP_PASSWORD: pass, KONTAKT_EMAIL } = process.env;
  if (!user || !pass) throw new Error('GMAIL_USER oder GMAIL_APP_PASSWORD fehlt');
  const post = nodemailer.createTransport({ service: 'gmail', auth: { user, pass } });
  await post.sendMail({
    from: { name: 'Fernkraft Website', address: user },
    to: KONTAKT_EMAIL || user,
    replyTo: { name: daten.name, address: daten.email },
    subject: `Fernkraft: ${daten.seite} – ${daten.name}`,
    text: `Ich bin: ${daten.seite}\nName: ${daten.name}\nE-Mail: ${daten.email}\n\n${daten.nachricht}\n`,
  });
}

export default erstelleHandler(sendePerGmail);
