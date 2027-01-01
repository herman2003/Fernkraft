const $ = (id) => document.getElementById(id);
const SEITE = { unternehmen: 'Entreprise', talent: 'Talent' };
const STATUS = { neu: 'Nouveau', kontaktiert: 'Contacté', erledigt: 'Terminé' };
const FILTER = { alle: 'Toutes', neu: 'Nouvelles', unternehmen: 'Entreprises', talent: 'Talents' };
let anfragen = [];
let filter = 'alle';

const passt = (a, f) => f === 'alle' || a.status === f || a.seite === f;
const el = (tag, klasse, text) => {
  const e = document.createElement(tag);
  if (klasse) e.className = klasse;
  if (text !== undefined) e.textContent = text;
  return e;
};
function melde(text) { $('meldung').textContent = text || ''; $('meldung').hidden = !text; }
function zeigeAnmeldung() {
  anfragen = [];
  $('anfragen').replaceChildren();
  $('liste').hidden = true; $('abmelden').hidden = true; $('anmeldung').hidden = false;
}
async function ruf(pfad, methode = 'GET', daten) {
  let antwort;
  try {
    antwort = await fetch(pfad, { method: methode, headers: daten ? { 'Content-Type': 'application/json' } : {}, body: daten && JSON.stringify(daten) });
  } catch { throw new Error('Pas de connexion internet.'); }
  const inhalt = await antwort.json().catch(() => ({}));
  if (!antwort.ok) { const f = new Error(inhalt.fehler || 'Une erreur est survenue.'); f.status = antwort.status; throw f; }
  return inhalt;
}
function zeichne() {
  document.querySelectorAll('[data-filter]').forEach((b) => {
    b.textContent = `${FILTER[b.dataset.filter]} (${anfragen.filter((a) => passt(a, b.dataset.filter)).length})`;
    b.setAttribute('aria-pressed', String(b.dataset.filter === filter));
  });
  const sichtbar = anfragen.filter((a) => passt(a, filter));
  $('anfragen').replaceChildren(...(sichtbar.length ? sichtbar.map(karte) : [el('p', 'leer', 'Aucune demande ici pour le moment.')]));
}
function karte(a) {
  const k = el('article', 'anfrage');
  k.append(el('h2', '', a.name));
  const angaben = el('p', 'angaben', `${SEITE[a.seite]}, ${new Date(a.erstellt).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })}, `);
  const mail = el('a', '', a.email);
  mail.href = `mailto:${encodeURIComponent(a.email).replace('%40', '@')}`;
  angaben.append(mail);
  k.append(angaben, el('p', 'inhalt-text', a.nachricht));
  const aktionen = el('div', 'aktionen');
  const label = el('label', '', 'Statut ');
  const wahl = el('select');
  for (const [w, t] of Object.entries(STATUS)) { const o = el('option', '', t); o.value = w; o.selected = w === a.status; wahl.append(o); }
  wahl.addEventListener('change', () => handle(async () => {
    await ruf('/api/admin/anfragen', 'PATCH', { id: a.id, status: wahl.value });
    a.status = wahl.value;
  }, zeichne));
  label.append(wahl);
  const weg = el('button', 'neben loeschen', 'Supprimer');
  weg.type = 'button';
  weg.addEventListener('click', () => {
    if (!confirm(`Supprimer définitivement la demande de ${a.name} ?`)) return;
    handle(async () => {
      await ruf('/api/admin/anfragen', 'DELETE', { id: a.id });
      anfragen = anfragen.filter((x) => x !== a);
    }, zeichne);
  });
  aktionen.append(label, weg);
  k.append(aktionen);
  return k;
}
async function handle(tun, danach) {
  melde('');
  try { await tun(); } catch (f) {
    if (f.status === 401) zeigeAnmeldung();
    melde(f.message);
  }
  danach?.();
}
async function lade() {
  anfragen = (await ruf('/api/admin/anfragen')).anfragen;
  $('anmeldung').hidden = true; $('liste').hidden = false; $('abmelden').hidden = false;
  zeichne();
}
$('anmeldung').addEventListener('submit', (e) => {
  e.preventDefault();
  handle(async () => {
    await ruf('/api/admin/sitzung', 'POST', Object.fromEntries(new FormData($('anmeldung'))));
    $('anmeldung').reset();
    await lade();
  });
});
$('abmelden').addEventListener('click', () => handle(async () => { await ruf('/api/admin/sitzung', 'DELETE'); zeigeAnmeldung(); }));
$('neu-laden').addEventListener('click', () => handle(lade));
document.querySelectorAll('[data-filter]').forEach((b) => b.addEventListener('click', () => { filter = b.dataset.filter; zeichne(); }));
lade().catch((f) => { zeigeAnmeldung(); if (f.status !== 401) melde(f.message); });
