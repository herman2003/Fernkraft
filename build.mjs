// Baut die Website nach dist/. Aufruf: npm run build
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const config = JSON.parse(await readFile('config.json', 'utf8'));
const email = (process.env.KONTAKT_EMAIL || '').trim();
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const basis = (config.domain ? `https://${config.domain.replace(/^https?:\/\//, '').replace(/\/$/, '')}`
  : vercel ? `https://${vercel}` : 'http://localhost:3000');
const N = config.name;

// Adresse, Menüpunkt, Titel und Beschreibung für Google
const seiten = [
  ['', '', `Deutschsprachige Remote-Mitarbeiter aus Kamerun | ${N}`, 'Die Brücke zwischen Talenten in Kamerun und Unternehmen in Deutschland: deutschsprachige Remote-Mitarbeiter für Kundenservice, Backoffice, Onlineshop und IT.'],
  ['aufgaben', 'aufgaben', `Aufgaben auslagern: Kundenservice, Backoffice, IT | ${N}`, 'Diese Aufgaben können Sie an deutschsprachige Remote-Mitarbeiter auslagern, vom Kundenservice bis zur Website-Pflege.'],
  ['kundenservice-auslagern', 'aufgaben', `Kundenservice auslagern nach Kamerun | ${N}`, 'Kundenservice auslagern und persönlich bleiben: E-Mails, Chats und Retouren auf Deutsch betreut von einer festen Person in Kamerun.'],
  ['virtuelle-assistenz', 'aufgaben', `Virtuelle Assistenz auf Deutsch | ${N}`, 'Virtuelle Assistenz auf Deutsch für Ihr Backoffice: Termine, Angebote, Daten und Recherche, zuverlässig aus Kamerun erledigt.'],
  ['onlineshop-betreuung', 'aufgaben', `Onlineshop-Betreuung durch Remote-Mitarbeiter | ${N}`, 'Onlineshop-Betreuung aus Kamerun: Produkte einstellen, Texte schreiben, Bestände pflegen und Anfragen auf Deutsch beantworten.'],
  ['website-pflege', 'aufgaben', `Website-Pflege und IT-Unterstützung | ${N}`, 'Website-Pflege und IT-Unterstützung aus der Ferne: Inhalte aktualisieren, Fehler finden und kleinere Entwicklungen umsetzen.'],
  ['ablauf', 'ablauf', `Remote-Mitarbeiter finden: So läuft es ab | ${N}`, 'In vier Schritten zu passenden Remote-Mitarbeitern in Kamerun: Bedarf besprechen, auswählen, per Video kennenlernen, starten.'],
  ['arbeitsalltag', 'arbeitsalltag', `Zusammenarbeit mit Remote-Mitarbeitern | ${N}`, 'So klappt die Zusammenarbeit mit einem Team in Kamerun: fast dieselbe Uhrzeit, klare Absprachen und ein Ansprechpartner auf Deutsch.'],
  ['haeufige-fragen', 'haeufige-fragen', `Häufige Fragen zu Remote-Mitarbeitern | ${N}`, 'Antworten zu Deutschkenntnissen, Kosten, Datenschutz und Arbeitszeiten von Remote-Mitarbeitern aus Kamerun.'],
  ['fuer-talente', 'fuer-talente', `Remote-Jobs für Talente in Kamerun | ${N}`, 'Online arbeiten für Unternehmen in Deutschland und in Kamerun bleiben. Für Talente mit Deutschkenntnissen, kostenlos.'],
  ['kontakt', 'kontakt', `Kontakt | ${N}`, 'Sie suchen Mitarbeiter in Kamerun oder eine Arbeit bei einem Unternehmen in Deutschland? Schreiben Sie uns.'],
  ['ueber-uns', '', `Über uns | ${N}`, `Wer hinter ${N} steht: ein Projekt von KOM GROUPE, das Talente in Kamerun und Unternehmen in Deutschland verbindet.`],
  ['impressum', '', `Impressum | ${N}`, `Impressum von ${N}.`],
  ['datenschutz', '', `Datenschutzerklärung | ${N}`, `Datenschutzerklärung von ${N}.`],
  ['danke', '', `Danke | ${N}`, '', true],
  ['404', '', `Seite nicht gefunden | ${N}`, '', true],
];
const menue = [['aufgaben', 'Aufgaben'], ['ablauf', 'Ablauf'], ['arbeitsalltag', 'Arbeitsalltag'], ['haeufige-fragen', 'Fragen'], ['fuer-talente', 'Für Talente'], ['kontakt', 'Kontakt']];

const html = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const werte = {
  ...Object.fromEntries(Object.entries(config).map(([k, v]) => [k, html(v)])),
  emailZeile: email ? `E-Mail: <a href="mailto:${html(email)}" class="kontaktlink">${html(email)}</a>` : 'E-Mail: über das <a href="/kontakt" class="link">Kontaktformular</a>',
  anschrift: [config.firma, config.strasse || 'Straße wird ergänzt', config.ort].map(html).join('<br>'),
  register: html(config.registernummer ? `RCCM ${config.registernummer}` : 'Registernummer wird ergänzt'),
};
const fuelle = (s, name) => s.replace(/\{\{(\w+)\}\}/g, (_, k) => {
  if (!(k in werte)) throw new Error(`Unbekannter Platzhalter ${k} in ${name}`);
  return werte[k];
});
const text = (s) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim();
const jsonLd = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

await rm('dist', { recursive: true, force: true });
await mkdir('dist', { recursive: true });
await cp('src/assets', 'dist/assets', { recursive: true });
const css = (await readFile('src/assets/seiten.css', 'utf8')) + '\n' + (await readFile('src/assets/grund.css', 'utf8'));
await writeFile('dist/assets/style.css', css);
await rm('dist/assets/seiten.css'); await rm('dist/assets/grund.css');
const v = createHash('sha256').update(css).update(await readFile('src/assets/main.js')).digest('hex').slice(0, 8);
const logo = '<svg width="44" height="28" viewBox="0 0 44 28" fill="none" aria-hidden="true"><path d="M2 20C10 2 34 2 42 20" stroke="#123B2E" stroke-width="4" stroke-linecap="round"/><path d="M2 26H42" stroke="#D9962B" stroke-width="4" stroke-linecap="round"/><path d="M14 11V24M22 8V24M30 11V24" stroke="#123B2E" stroke-width="3"/></svg>';

for (const [pfad, aktiv, titel, beschreibung, versteckt] of seiten) {
  const datei = pfad || 'index';
  const inhalt = fuelle(await readFile(`src/seiten/${datei}.html`, 'utf8'), datei);
  const url = `${basis}/${pfad}`;
  const daten = [];
  if (!pfad) daten.push(jsonLd({ '@context': 'https://schema.org', '@type': 'Organization', name: N, url: basis, logo: `${basis}/assets/favicon.svg`, telephone: config.telefon, parentOrganization: { '@type': 'Organization', name: config.firma } }));
  const fragen = [...inhalt.matchAll(/<summary[^>]*>(.*?)<\/summary>\s*<p[^>]*>(.*?)<\/p>/gs)];
  if (fragen.length) daten.push(jsonLd({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: fragen.map(([, f, a]) => ({ '@type': 'Question', name: text(f), acceptedAnswer: { '@type': 'Answer', text: text(a) } })) }));
  await writeFile(`dist/${datei}.html`, `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${html(titel)}</title>
${beschreibung ? `<meta name="description" content="${html(beschreibung)}">\n` : ''}${versteckt || !config.beiGoogleSichtbar ? '<meta name="robots" content="noindex">\n' : ''}${versteckt ? '' : `<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:locale" content="de_DE">
<meta property="og:site_name" content="${N}">
<meta property="og:title" content="${html(titel)}">
<meta property="og:description" content="${html(beschreibung)}">
<meta property="og:url" content="${url}">
`}<meta name="theme-color" content="#F6F0E2">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/assets/fonts/bricolage-grotesque-latin-700-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/style.css?v=${v}">
<script src="/assets/js.js"></script>
<script src="/assets/main.js?v=${v}" defer></script>
${daten.join('\n')}
</head>
<body>
<a class="sprung" href="#inhalt">Zum Inhalt</a>
<header class="kopf"><div class="kopf-innen">
<a class="marke" href="/">${logo}${N}</a>
<button class="menue-knopf" type="button" aria-expanded="false" aria-controls="menue">Menü</button>
<nav class="menue" id="menue" aria-label="Hauptmenü">
${menue.map(([p, t]) => `<a href="/${p}"${p === 'kontakt' ? ' class="menue-kontakt"' : ''}${p === pfad ? ' aria-current="page"' : p === aktiv ? ' aria-current="true"' : ''}>${t}</a>`).join('\n')}
</nav>
</div></header>
<main id="inhalt">
${inhalt.trim()}
</main>
<footer class="fuss"><div class="fuss-innen">
<span>${N}, in Entwicklung</span>
<nav aria-label="Rechtliches"><a href="/ueber-uns">Über uns</a><a href="/impressum">Impressum</a><a href="/datenschutz">Datenschutz</a></nav>
</div></footer>
</body>
</html>
`);
}

await writeFile('dist/admin.html', await readFile('src/admin.html', 'utf8'));
await writeFile('dist/robots.txt', `User-agent: *\nDisallow: /api/\nDisallow: /admin\n${config.beiGoogleSichtbar ? `\nSitemap: ${basis}/sitemap.xml\n` : ''}`);
await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${seiten.filter((s) => !s[4]).map(([p]) => `<url><loc>${basis}/${p}</loc></url>`).join('\n')}\n</urlset>\n`);

const offen = [!config.strasse && 'strasse', !config.registernummer && 'registernummer', !config.domain && 'domain', !email && 'KONTAKT_EMAIL (Vercel)'].filter(Boolean);
console.log(`${seiten.length} Seiten gebaut für ${basis}`);
if (offen.length) console.log(`Noch offen: ${offen.join(', ')}`);
if (config.beiGoogleSichtbar && (!config.strasse || !config.registernummer || !email)) {
  throw new Error('Impressum unvollständig: strasse, registernummer und KONTAKT_EMAIL ergänzen, bevor beiGoogleSichtbar auf true steht.');
}
