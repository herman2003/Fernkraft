// Menü auf dem Telefon
const knopf = document.querySelector('.menue-knopf');
const menue = document.querySelector('.menue');
knopf?.addEventListener('click', () => {
  const offen = menue.classList.toggle('offen');
  knopf.setAttribute('aria-expanded', String(offen));
  knopf.textContent = offen ? 'Schließen' : 'Menü';
});

// Winter/Sommer auf der Seite Arbeitsalltag
const tag = document.querySelector('.tag');
if (tag) {
  const schalter = tag.querySelectorAll('.tag-schalter button');
  schalter.forEach((b) => b.addEventListener('click', () => {
    const sommer = b.dataset.zeit === 'sommer';
    schalter.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    tag.querySelectorAll('.tag-zeile').forEach((z) => {
      const stunde = Number(z.dataset.stunde) - (sommer ? 1 : 0);
      z.lastElementChild.textContent = String(stunde).padStart(2, '0') + ':00';
    });
    tag.querySelector('.tag-hinweis').textContent = sommer
      ? 'Im Sommer: nur eine Stunde Unterschied.' : 'Im Winter: dieselbe Uhrzeit.';
  }));
}

// Kontaktformular
const formular = document.querySelector('.formular');
if (formular) {
  if (new URLSearchParams(location.search).get('ich') === 'talent') formular.querySelector('#t').checked = true;
  const meldung = formular.querySelector('.meldung');
  const senden = formular.querySelector('.senden');
  const problem = 'Die Nachricht konnte nicht gesendet werden. Bitte rufen Sie uns an oder versuchen Sie es später noch einmal.';
  const zeige = (text, fehler) => {
    meldung.textContent = text;
    meldung.classList.toggle('fehler', fehler);
    meldung.hidden = false;
  };
  formular.addEventListener('submit', async (e) => {
    e.preventDefault();
    senden.disabled = true;
    meldung.hidden = true;
    try {
      const antwort = await fetch('/api/kontakt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(formular))),
      });
      const daten = await antwort.json().catch(() => ({}));
      if (antwort.ok) {
        formular.reset();
        zeige('Danke für Ihre Nachricht. Wir melden uns bei Ihnen.', false);
      } else zeige(daten.fehler || problem, true);
    } catch {
      zeige(problem, true);
    } finally {
      senden.disabled = false;
    }
  });
}
