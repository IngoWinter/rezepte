const SPEICHER_KEY = 'rezepte.einkauf';
const app = document.getElementById('app');

let rezepte = [];
let suche = '';
let aktiverTag = '';
let einkauf = ladeEinkauf();

function ladeEinkauf() {
  try {
    const daten = JSON.parse(localStorage.getItem(SPEICHER_KEY));
    if (daten && daten.auswahl && daten.erledigt) return daten;
  } catch (e) {}
  return { auswahl: {}, erledigt: {} };
}

function speichereEinkauf() {
  try {
    localStorage.setItem(SPEICHER_KEY, JSON.stringify(einkauf));
  } catch (e) {}
  aktualisiereZaehler();
}

function esc(text) {
  return String(text ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

function zahl(n) {
  return n.toLocaleString('de-DE', { maximumFractionDigits: 2 });
}

function menge(z, faktor) {
  if (z.menge == null) return esc(z.einheit);
  return `${zahl(z.menge * faktor)} ${esc(z.einheit)}`.trim();
}

function quelle(q) {
  if (!q || !q.name) return '';
  const link = /^https?:\/\//.test(q.url || '')
    ? `<a href="${esc(q.url)}" target="_blank" rel="noopener noreferrer">${esc(q.name)}</a>`
    : esc(q.name);
  const video = /^https?:\/\//.test(q.video || '')
    ? `, <a href="${esc(q.video)}" target="_blank" rel="noopener noreferrer">Video</a>`
    : '';
  return `<p class="quelle">Quelle: ${link}${video}</p>`;
}

function schritteListe(schritte) {
  return `<ol class="schritte">${schritte.map(s => `<li>${esc(s)}</li>`).join('')}</ol>`;
}

function findeRezept(id) {
  return rezepte.find(r => r.id === id);
}

function aktualisiereZaehler() {
  const anzahl = Object.keys(einkauf.auswahl).length;
  const zaehler = document.getElementById('zaehler');
  zaehler.hidden = anzahl === 0;
  zaehler.textContent = anzahl;
}

function zeigeUebersicht() {
  const tags = [...new Set(rezepte.flatMap(r => r.tags || []))].sort((a, b) => a.localeCompare(b, 'de'));
  app.innerHTML = `
    <h1 class="seitentitel">Was kochen wir?</h1>
    <input class="suche" id="suche" type="search" placeholder="Rezept oder Zutat suchen" aria-label="Rezept oder Zutat suchen" value="${esc(suche)}">
    <div class="tags" role="group" aria-label="Nach Tag filtern">
      ${tags.map(t => `<button class="tag" type="button" data-tag="${esc(t)}" aria-pressed="${t === aktiverTag}">${esc(t)}</button>`).join('')}
    </div>
    <ul class="rezeptliste" id="treffer"></ul>`;

  document.getElementById('suche').addEventListener('input', e => {
    suche = e.target.value;
    zeigeTreffer();
  });
  app.querySelectorAll('.tag').forEach(btn => btn.addEventListener('click', () => {
    aktiverTag = aktiverTag === btn.dataset.tag ? '' : btn.dataset.tag;
    app.querySelectorAll('.tag').forEach(b => b.setAttribute('aria-pressed', b.dataset.tag === aktiverTag));
    zeigeTreffer();
  }));
  zeigeTreffer();
}

function zeigeTreffer() {
  const begriff = suche.trim().toLowerCase();
  const treffer = rezepte.filter(r =>
    (!aktiverTag || (r.tags || []).includes(aktiverTag)) &&
    (!begriff || r.titel.toLowerCase().includes(begriff) || r.zutaten.some(z => z.name.toLowerCase().includes(begriff)))
  );
  const liste = document.getElementById('treffer');
  if (treffer.length === 0) {
    liste.innerHTML = `<li class="leer">Kein Rezept gefunden. Andere Suche oder anderen Tag probieren.</li>`;
    return;
  }
  liste.innerHTML = treffer.map(r => `
    <li>
      <a class="rezeptlink" href="#/rezept/${encodeURIComponent(r.id)}">
        <span class="rezeptlink-titel">${esc(r.titel)}</span>
        <span class="rezeptlink-info">${r.zutaten.length} Zutaten${einkauf.auswahl[r.id] ? ', auf der Einkaufsliste' : ''}</span>
      </a>
    </li>`).join('');
}

function zeigeRezept(id) {
  const r = findeRezept(id);
  if (!r) {
    app.innerHTML = `<p class="leer">Dieses Rezept gibt es nicht. <a href="#/">Zur Übersicht</a></p>`;
    return;
  }
  let portionen = einkauf.auswahl[r.id] || r.portionen;

  app.innerHTML = `
    <a class="zurueck" href="#/">Alle Rezepte</a>
    <h1 class="rezepttitel">${esc(r.titel)}</h1>
    ${r.passtZu ? `<p class="passt">Passt zu ${esc(r.passtZu)}</p>` : ''}
    ${quelle(r.quelle)}

    <section class="block">
      <div class="zutaten-kopf">
        <h2>Zutaten</h2>
        <div class="stepper" role="group" aria-label="Portionen">
          <button type="button" id="weniger" aria-label="Eine Portion weniger">−</button>
          <output id="portionen" aria-live="polite"></output>
          <button type="button" id="mehr" aria-label="Eine Portion mehr">+</button>
        </div>
      </div>
      <ul class="zutaten" id="zutaten"></ul>
      <div class="aktionen" id="aktionen"></div>
    </section>

    <section class="block">
      <h2>Zubereitung</h2>
      ${typeof r.schritte[0] === 'string'
        ? schritteListe(r.schritte)
        : r.schritte.map(g => `<h3>${esc(g.gruppe)}</h3>${schritteListe(g.schritte)}`).join('')}
    </section>

    ${r.notizen ? `<section class="block notiz"><h2>Notiz</h2><p>${esc(r.notizen)}</p></section>` : ''}`;

  function render() {
    const faktor = portionen / r.portionen;
    document.getElementById('portionen').textContent = `${portionen} ${portionen === 1 ? 'Portion' : 'Portionen'}`;
    document.getElementById('weniger').disabled = portionen <= 1;
    document.getElementById('zutaten').innerHTML = r.zutaten.map((z, i) =>
      (z.gruppe && z.gruppe !== r.zutaten[i - 1]?.gruppe ? `<li class="gruppe">${esc(z.gruppe)}</li>` : '') +
      `<li><span class="menge">${menge(z, faktor)}</span><span>${esc(z.name)}</span></li>`).join('');

    const gewaehlt = einkauf.auswahl[r.id];
    const aktionen = document.getElementById('aktionen');
    if (!gewaehlt) {
      aktionen.innerHTML = `<button type="button" class="haupt" id="hinzu">Auf die Einkaufsliste</button>`;
    } else if (gewaehlt !== portionen) {
      aktionen.innerHTML = `<button type="button" class="haupt" id="hinzu">Liste auf ${portionen} Portionen ändern</button>
        <button type="button" class="neben" id="weg">Von der Liste nehmen</button>`;
    } else {
      aktionen.innerHTML = `<p class="status">Steht mit ${portionen} Portionen auf der <a href="#/einkauf">Einkaufsliste</a>.</p>
        <button type="button" class="neben" id="weg">Von der Liste nehmen</button>`;
    }
    document.getElementById('hinzu')?.addEventListener('click', () => {
      einkauf.auswahl[r.id] = portionen;
      speichereEinkauf();
      render();
    });
    document.getElementById('weg')?.addEventListener('click', () => {
      delete einkauf.auswahl[r.id];
      speichereEinkauf();
      render();
    });
  }

  document.getElementById('weniger').addEventListener('click', () => { portionen = Math.max(1, portionen - 1); render(); });
  document.getElementById('mehr').addEventListener('click', () => { portionen += 1; render(); });
  render();
}

function einkaufsposten() {
  const posten = new Map();
  for (const [id, portionen] of Object.entries(einkauf.auswahl)) {
    const r = findeRezept(id);
    if (!r) continue;
    for (const z of r.zutaten) {
      const key = `${z.name.toLowerCase()}|${z.einheit || ''}`;
      const p = posten.get(key) || { key, name: z.name, einheit: z.einheit || '', menge: null, vorrat: !!z.vorrat };
      if (z.menge != null) p.menge = (p.menge || 0) + z.menge * portionen / r.portionen;
      posten.set(key, p);
    }
  }
  return [...posten.values()].sort((a, b) => a.name.localeCompare(b.name, 'de'));
}

const GANZE_EINHEITEN = ['Stück', 'Bund', 'Packung', 'Päckchen', 'Dose', 'Glas', 'Becher', 'Zehe'];

function postenText(p) {
  let m = p.menge;
  if (m != null && GANZE_EINHEITEN.includes(p.einheit)) m = Math.ceil(m - 0.001);
  return `${m != null ? zahl(m) + ' ' : ''}${p.einheit} ${p.name}`.replace(/\s+/g, ' ').trim();
}

function zeigeEinkauf() {
  const ids = Object.keys(einkauf.auswahl).filter(findeRezept);
  if (ids.length === 0) {
    app.innerHTML = `
      <h1 class="seitentitel">Einkaufsliste</h1>
      <p class="leer">Die Liste ist leer. Öffne ein Rezept und tippe auf "Auf die Einkaufsliste".</p>
      <a class="haupt" href="#/">Rezepte ansehen</a>`;
    return;
  }

  const posten = einkaufsposten();
  const gruppe = (titel, liste) => liste.length === 0 ? '' : `
    <section class="block">
      <h2>${titel}</h2>
      <ul class="einkauf">${liste.map(p => `
        <li>
          <label>
            <input type="checkbox" data-key="${esc(p.key)}" ${einkauf.erledigt[p.key] ? 'checked' : ''}>
            <span>${esc(postenText(p))}</span>
          </label>
        </li>`).join('')}
      </ul>
    </section>`;

  app.innerHTML = `
    <h1 class="seitentitel">Einkaufsliste</h1>
    <ul class="auswahl">${ids.map(id => `
      <li>
        <a href="#/rezept/${encodeURIComponent(id)}">${esc(findeRezept(id).titel)}</a>
        <span>${einkauf.auswahl[id]} Portionen</span>
        <button type="button" class="entfernen" data-id="${esc(id)}" aria-label="${esc(findeRezept(id).titel)} von der Liste nehmen">×</button>
      </li>`).join('')}
    </ul>
    ${gruppe('Einkaufen', posten.filter(p => !p.vorrat))}
    ${gruppe('Vorrat prüfen', posten.filter(p => p.vorrat))}
    <div class="aktionen">
      <button type="button" class="haupt" id="teilen">Liste teilen</button>
      <button type="button" class="neben" id="leeren">Liste leeren</button>
    </div>
    <p class="status" id="meldung" aria-live="polite"></p>`;

  app.querySelectorAll('.einkauf input').forEach(box => box.addEventListener('change', () => {
    if (box.checked) einkauf.erledigt[box.dataset.key] = true;
    else delete einkauf.erledigt[box.dataset.key];
    speichereEinkauf();
  }));
  app.querySelectorAll('.entfernen').forEach(btn => btn.addEventListener('click', () => {
    delete einkauf.auswahl[btn.dataset.id];
    speichereEinkauf();
    zeigeEinkauf();
  }));
  document.getElementById('leeren').addEventListener('click', () => {
    einkauf = { auswahl: {}, erledigt: {} };
    speichereEinkauf();
    zeigeEinkauf();
  });
  document.getElementById('teilen').addEventListener('click', async () => {
    const offen = einkaufsposten().filter(p => !einkauf.erledigt[p.key]);
    const text = offen.map(p => `- ${postenText(p)}`).join('\n');
    const meldung = document.getElementById('meldung');
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Einkaufsliste', text });
      } else {
        await navigator.clipboard.writeText(text);
        meldung.textContent = 'Liste in die Zwischenablage kopiert.';
      }
    } catch (e) {
      if (e.name !== 'AbortError') meldung.textContent = 'Teilen hat nicht geklappt. Liste bitte manuell abschreiben.';
    }
  });
}

function route() {
  const hash = location.hash.replace(/^#\/?/, '');
  if (hash.startsWith('rezept/')) zeigeRezept(decodeURIComponent(hash.slice(7)));
  else if (hash === 'einkauf') zeigeEinkauf();
  else zeigeUebersicht();
  window.scrollTo(0, 0);
}

fetch('rezepte.json')
  .then(res => {
    if (!res.ok) throw new Error(res.status);
    return res.json();
  })
  .then(daten => {
    rezepte = daten.sort((a, b) => a.titel.localeCompare(b.titel, 'de'));
    aktualisiereZaehler();
    window.addEventListener('hashchange', route);
    route();
  })
  .catch(() => {
    app.innerHTML = `<p class="leer">Die Rezepte konnten nicht geladen werden. Die Seite muss über einen Webserver laufen, nicht als lokale Datei.</p>`;
  });
