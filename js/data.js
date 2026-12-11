/* Katalog formatów. Źródła w README.md i w sekcji źródeł na stronie.

   Wybór jest dwustopniowy: najpierw kraj, potem jego dokumenty. Nazwy krajów
   i typów dokumentów nie siedzą tutaj, tylko w słownikach i18n — tutaj są
   wyłącznie liczby, bo one są takie same w każdym języku.

   head: [min, max] — wysokość głowy w milimetrach, od czubka do brody.
   Stąd biorą się prowadnice w kadrze i kontrola zgodności, więc trzymamy
   milimetry z przepisów, a nie zgadywane procenty. */

const PAPERS = [
  { id: '9x13',   w: 89,  h: 127, where: 'kiosk' },
  { id: '10x15',  w: 102, h: 152, where: 'kiosk-app' },
  { id: '13x18',  w: 127, h: 178, where: 'kiosk-app' },
  { id: '15x21',  w: 152, h: 203, where: 'app-some' },
  { id: '20x30',  w: 203, h: 305, where: 'app-kiosk' },
  { id: 'a4',     w: 210, h: 297, where: 'app-kiosk' },
  { id: 'a3',     w: 297, h: 420, where: 'kiosk-some' },
  { id: '10x10',  w: 102, h: 102, where: 'kiosk' },
  { id: '10x30',  w: 102, h: 305, where: 'kiosk' },
  { id: 'custom', w: 102, h: 152, where: '' },
];

const PAPER_LABELS = {
  '9x13': '9 × 13 cm', '10x15': '10 × 15 cm', '13x18': '13 × 18 cm',
  '15x21': '15 × 21 cm', '20x30': '20 × 30 cm', 'a4': 'A4', 'a3': 'A3',
  '10x10': '10 × 10 cm', '10x30': '10 × 30 cm',
};

/* Regiony do filtrowania listy krajów. */
const REGIONS = ['home', 'eu', 'am', 'as', 'af', 'oc', 'mine'];

/* d: [typ, szerokość, wysokość, głowa min, głowa max, tło]
   Tło: white | light | grey | ecru | blue */
const COUNTRIES = [
  { code: 'pl', flag: '🇵🇱', region: 'home', d: [
    ['id',        35, 45, 32, 36, 'white'],
    ['passport',  35, 45, 32, 36, 'white'],
    ['driving',   35, 45, 32, 36, 'white'],
    ['school',    30, 42, 28, 33, 'light'],
    ['mschool',   35, 45, 32, 36, 'white'],
    ['student',   35, 45, 32, 36, 'light'],
    ['residence', 35, 45, 32, 36, 'white'],
    ['weapon',    30, 40, 25, 32, 'light'],
    ['bike',      35, 45, 32, 36, 'light'],
    ['seaman',    35, 45, 32, 36, 'white'],
    ['guide',     30, 40, 25, 32, 'light'],
  ] },

  { code: 'schengen', flag: '🇪🇺', region: 'eu', d: [
    ['visa', 35, 45, 32, 36, 'white'],
  ] },

  /* ── Europa ─────────────────────────────────────────────── */
  { code: 'de', flag: '🇩🇪', region: 'eu', d: [['passport', 35, 45, 32, 36, 'grey']] },
  { code: 'fr', flag: '🇫🇷', region: 'eu', d: [['passport', 35, 45, 32, 36, 'grey']] },
  { code: 'it', flag: '🇮🇹', region: 'eu', d: [['passport', 35, 45, 32, 36, 'white']] },
  { code: 'es', flag: '🇪🇸', region: 'eu', d: [['passport', 26, 32, 22, 24, 'white']] },
  { code: 'nl', flag: '🇳🇱', region: 'eu', d: [['passport', 35, 45, 32, 36, 'white']] },
  { code: 'pt', flag: '🇵🇹', region: 'eu', d: [['passport', 35, 45, 32, 36, 'white']] },
  { code: 'gr', flag: '🇬🇷', region: 'eu', d: [['passport', 40, 60, 32, 36, 'white']] },
  { code: 'ie', flag: '🇮🇪', region: 'eu', d: [['passport', 35, 45, 29, 34, 'ecru']] },
  { code: 'no', flag: '🇳🇴', region: 'eu', d: [['passport', 35, 45, 32, 36, 'white']] },
  { code: 'se', flag: '🇸🇪', region: 'eu', d: [['passport', 35, 45, 32, 36, 'white']] },
  { code: 'ch', flag: '🇨🇭', region: 'eu', d: [['passport', 35, 45, 27, 32, 'grey']] },
  { code: 'uk', flag: '🇬🇧', region: 'eu', d: [
    ['passport', 35, 45, 29, 34, 'ecru'],
    ['visa',     35, 45, 29, 34, 'ecru'],
  ] },
  { code: 'ua', flag: '🇺🇦', region: 'eu', d: [['passport', 35, 45, 32, 36, 'white']] },
  { code: 'ru', flag: '🇷🇺', region: 'eu', d: [['passport', 35, 45, 32, 36, 'white']] },
  { code: 'tr', flag: '🇹🇷', region: 'eu', d: [['passport', 50, 60, 32, 36, 'white']] },

  /* ── Ameryki ────────────────────────────────────────────── */
  { code: 'us', flag: '🇺🇸', region: 'am', d: [
    ['passport', 51, 51, 25, 35, 'white'],
    ['visa',     51, 51, 25, 35, 'white'],
    ['lottery',  51, 51, 25, 35, 'white'],
  ] },
  { code: 'ca', flag: '🇨🇦', region: 'am', d: [
    ['passport', 50, 70, 31, 36, 'white'],
    ['pr',       50, 70, 31, 36, 'white'],
    ['visa',     35, 45, 31, 36, 'white'],
  ] },
  { code: 'mx', flag: '🇲🇽', region: 'am', d: [['passport', 35, 45, 25, 35, 'white']] },
  { code: 'br', flag: '🇧🇷', region: 'am', d: [['passport', 50, 70, 36, 44, 'white']] },
  { code: 'ar', flag: '🇦🇷', region: 'am', d: [['passport', 40, 40, 25, 30, 'white']] },
  { code: 'cl', flag: '🇨🇱', region: 'am', d: [['passport', 40, 50, 30, 36, 'white']] },
  { code: 'co', flag: '🇨🇴', region: 'am', d: [['passport', 40, 50, 25, 35, 'white']] },
  { code: 'pe', flag: '🇵🇪', region: 'am', d: [['passport', 35, 45, 28, 35, 'white']] },
  { code: 'ec', flag: '🇪🇨', region: 'am', d: [['passport', 50, 50, 30, 38, 'white']] },
  { code: 've', flag: '🇻🇪', region: 'am', d: [['passport', 30, 40, 22, 30, 'white']] },

  /* ── Azja ───────────────────────────────────────────────── */
  { code: 'cn', flag: '🇨🇳', region: 'as', d: [
    ['passport', 33, 48, 28, 33, 'white'],
    ['visa',     33, 48, 28, 33, 'white'],
  ] },
  { code: 'in', flag: '🇮🇳', region: 'as', d: [
    ['passport', 51, 51, 35, 40, 'white'],
    ['visa',     51, 51, 35, 40, 'white'],
  ] },
  { code: 'jp', flag: '🇯🇵', region: 'as', d: [
    ['passport', 35, 45, 32, 36, 'white'],
    ['visa',     45, 45, 32, 36, 'white'],
  ] },
  { code: 'kr', flag: '🇰🇷', region: 'as', d: [['passport', 35, 45, 32, 36, 'white']] },
  { code: 'th', flag: '🇹🇭', region: 'as', d: [['passport', 35, 45, 28, 33, 'white']] },
  { code: 'vn', flag: '🇻🇳', region: 'as', d: [['passport', 40, 60, 32, 38, 'white']] },
  { code: 'id', flag: '🇮🇩', region: 'as', d: [['passport', 40, 60, 32, 38, 'white']] },
  { code: 'my', flag: '🇲🇾', region: 'as', d: [['passport', 35, 50, 28, 33, 'blue']] },
  { code: 'sg', flag: '🇸🇬', region: 'as', d: [['passport', 35, 45, 25, 35, 'white']] },
  { code: 'ph', flag: '🇵🇭', region: 'as', d: [['passport', 35, 45, 32, 36, 'white']] },
  { code: 'bd', flag: '🇧🇩', region: 'as', d: [['passport', 45, 55, 30, 38, 'white']] },
  { code: 'pk', flag: '🇵🇰', region: 'as', d: [['passport', 35, 45, 32, 36, 'white']] },
  { code: 'ae', flag: '🇦🇪', region: 'as', d: [['passport', 43, 55, 32, 36, 'white']] },
  { code: 'sa', flag: '🇸🇦', region: 'as', d: [['passport', 40, 60, 32, 36, 'white']] },
  { code: 'qa', flag: '🇶🇦', region: 'as', d: [['passport', 35, 45, 32, 36, 'white']] },
  { code: 'jo', flag: '🇯🇴', region: 'as', d: [['passport', 35, 45, 32, 36, 'white']] },
  { code: 'il', flag: '🇮🇱', region: 'as', d: [['passport', 35, 45, 32, 36, 'white']] },

  /* ── Afryka ─────────────────────────────────────────────── */
  { code: 'eg', flag: '🇪🇬', region: 'af', d: [['passport', 40, 60, 32, 38, 'white']] },
  { code: 'ma', flag: '🇲🇦', region: 'af', d: [['passport', 35, 45, 32, 36, 'white']] },
  { code: 'ng', flag: '🇳🇬', region: 'af', d: [['passport', 35, 45, 32, 36, 'white']] },
  { code: 'ke', flag: '🇰🇪', region: 'af', d: [['passport', 50, 50, 30, 38, 'white']] },
  { code: 'za', flag: '🇿🇦', region: 'af', d: [['passport', 35, 45, 32, 36, 'white']] },

  /* ── Oceania ────────────────────────────────────────────── */
  { code: 'au', flag: '🇦🇺', region: 'oc', d: [['passport', 35, 45, 32, 36, 'white']] },
  { code: 'nz', flag: '🇳🇿', region: 'oc', d: [['passport', 35, 45, 32, 36, 'ecru']] },
];

/* Dokumenty, które najczęściej są potrzebne — skrót na stronie głównej. */
const SHOWCASE = ['pl-id', 'pl-passport', 'pl-school', 'us-visa', 'ca-passport', 'schengen-visa'];

/* ── spłaszczony katalog ─────────────────────────────────── */

function buildDocs() {
  const out = [];
  for (const c of COUNTRIES) {
    for (const [type, w, h, hmin, hmax, bg] of c.d) {
      out.push({
        id: c.code + '-' + type,
        country: c.code,
        flag: c.flag,
        region: c.region,
        type, w, h, bg,
        head: [hmin, hmax],
      });
    }
  }
  return out;
}

const DOCS = buildDocs();

function findCountry(code) {
  return COUNTRIES.find((c) => c.code === code);
}

/* ── własne rozmiary użytkownika ─────────────────────────── */

const MINE_KEY = 'fotomat.moje.v1';

function loadMine() {
  try {
    const raw = localStorage.getItem(MINE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function saveMine(list) {
  try {
    localStorage.setItem(MINE_KEY, JSON.stringify(list));
  } catch (e) {
    /* tryb prywatny albo brak miejsca — własne rozmiary nie przetrwają sesji */
  }
}

function mineAsDocs() {
  return loadMine().map((m) => ({
    id: m.id, country: 'mine', flag: '✳︎', region: 'mine',
    type: 'custom', w: m.w, h: m.h, head: null, bg: null,
    customLabel: m.label, mine: true,
  }));
}

function allDocs() {
  return DOCS.concat(mineAsDocs());
}

function findDoc(id) {
  return allDocs().find((d) => d.id === id);
}

function findPaper(id) {
  return PAPERS.find((p) => p.id === id);
}

/* Prowadnice liczone z wysokości głowy: czubek głowy wypada mniej więcej
   w jednej trzeciej zapasu nad i pod twarzą. */
function docGuides(d) {
  if (!d || !d.head) return null;
  const [lo, hi] = d.head;
  const top = Math.min(0.2, Math.max(0.04, ((d.h - hi) * 0.35) / d.h));
  return { headTop: top, headMin: lo / d.h, headMax: hi / d.h };
}

/* ── wyszukiwanie ────────────────────────────────────────── */

function deaccent(s) {
  return s.toLowerCase()
    .replace(/[ąáàâäã]/g, 'a').replace(/[ćç]/g, 'c').replace(/[ęéèêë]/g, 'e')
    .replace(/ł/g, 'l').replace(/[ńñ]/g, 'n').replace(/[óöôòõ]/g, 'o')
    .replace(/ś/g, 's').replace(/[źż]/g, 'z').replace(/[üúùû]/g, 'u')
    .replace(/ß/g, 'ss').replace(/[íìî]/g, 'i');
}

/* Szuka po nazwie kraju, nazwie dokumentu i wymiarach — w aktualnym języku
   oraz po kodzie kraju, żeby „de" albo „usa" też zadziałało. */
function searchCountries(query) {
  const q = deaccent(query.trim());
  if (!q) return COUNTRIES.slice();
  return COUNTRIES.filter((c) => {
    const name = deaccent(regionName(c.code));
    const types = c.d.map(([type, w, h]) =>
      deaccent(t('type.' + type)) + ' ' + w + 'x' + h).join(' ');
    return (name + ' ' + c.code + ' ' + types).includes(q);
  });
}

function searchDocs(query) {
  const q = deaccent(query.trim());
  if (!q) return [];
  return allDocs().filter((d) => {
    const label = deaccent(docLabel(d) + ' ' + countryName(d) + ' ' + d.country +
      ' ' + d.w + 'x' + d.h);
    return label.includes(q);
  });
}

/* ── etykiety (zależne od języka) ────────────────────────── */

/* Nazwy krajów idą przez regionName(), bo to ono pyta Intl.DisplayNames.
   W słowniku siedzą tylko te, których przeglądarka nie zna — Schengen i „Moje”. */
function countryName(d) {
  if (d.mine) return t('cat.mine');
  return regionName(d.country);
}

function docLabel(d) {
  if (d.customLabel) return d.customLabel;
  return t('type.' + d.type);
}

function docFullLabel(d) {
  if (d.customLabel) return d.customLabel;
  return countryName(d) + ' — ' + docLabel(d);
}

function bgLabel(d) {
  return d.bg ? t('bg.' + d.bg) : null;
}

function paperLabel(p) {
  return p.id === 'custom' ? t('paper.custom') : PAPER_LABELS[p.id];
}
