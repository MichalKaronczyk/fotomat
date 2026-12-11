/* Tłumaczenia.

   Nazwy krajów biorą się z Intl.DisplayNames — przeglądarka zna je w każdym
   z czterech języków, więc nie trzeba ich przepisywać ani pilnować literówek.
   Słowniki trzymają tylko teksty interfejsu. */

const LANGS = ['pl', 'en', 'de', 'es'];
const I18N = {};
let LANG = 'pl';

function pickLang() {
  const q = new URLSearchParams(location.search).get('lang');
  if (q && LANGS.includes(q)) return q;
  try {
    const saved = localStorage.getItem('fotomat.lang');
    if (saved && LANGS.includes(saved)) return saved;
  } catch (e) { /* tryb prywatny */ }
  for (const nav of (navigator.languages || [navigator.language || 'pl'])) {
    const short = String(nav).slice(0, 2).toLowerCase();
    if (LANGS.includes(short)) return short;
  }
  return 'pl';
}

function t(key, vars) {
  const dict = I18N[LANG] || I18N.pl || {};
  let s = dict[key];
  if (s === undefined) s = (I18N.pl || {})[key];
  if (s === undefined) return key;
  if (vars) for (const k in vars) s = s.split('{' + k + '}').join(vars[k]);
  return s;
}

/* Nazwa kraju w aktualnym języku. */
let regionNames = null;
function regionName(code) {
  if (code === 'schengen') return t('country.schengen');
  if (code === 'mine') return t('cat.mine');
  try {
    if (!regionNames || regionNames._lang !== LANG) {
      regionNames = new Intl.DisplayNames([LANG], { type: 'region' });
      regionNames._lang = LANG;
    }
    const n = regionNames.of(code.toUpperCase());
    if (n && n !== code.toUpperCase()) return n;
  } catch (e) { /* starsza przeglądarka — niżej kod kraju */ }
  return code.toUpperCase();
}

/* Podmienia teksty w DOM.
   data-i18n          -> textContent
   data-i18n-html     -> innerHTML (gdy w tekście jest <br> albo <b>)
   data-i18n-attr     -> "placeholder:klucz;aria-label:klucz" */
function applyI18n(root) {
  const scope = root || document;

  scope.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });

  scope.querySelectorAll('[data-i18n-html]').forEach((el) => {
    el.innerHTML = t(el.dataset.i18nHtml);
  });

  scope.querySelectorAll('[data-i18n-attr]').forEach((el) => {
    for (const pair of el.dataset.i18nAttr.split(';')) {
      const [attr, key] = pair.split(':');
      if (attr && key) el.setAttribute(attr.trim(), t(key.trim()));
    }
  });

  document.documentElement.lang = LANG;
  const title = document.querySelector('title[data-i18n]');
  if (title) document.title = t(title.dataset.i18n);
  const desc = document.querySelector('meta[name="description"][data-i18n]');
  if (desc) desc.setAttribute('content', t(desc.dataset.i18n));
}

function setLang(code) {
  if (!LANGS.includes(code)) return;
  LANG = code;
  try { localStorage.setItem('fotomat.lang', code); } catch (e) { /* ignorujemy */ }
  const url = new URL(location.href);
  url.searchParams.set('lang', code);
  history.replaceState(null, '', url);
  applyI18n();
  document.dispatchEvent(new CustomEvent('langchange', { detail: code }));
}

/* Przełącznik języka wstawiany w pasku górnym i w stopce. */
function buildLangSwitch(host) {
  if (!host) return;
  host.textContent = '';
  for (const code of LANGS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'lang' + (code === LANG ? ' is-on' : '');
    b.textContent = code.toUpperCase();
    b.setAttribute('lang', code);
    b.setAttribute('aria-label', t('lang.switch') + ': ' + code.toUpperCase());
    b.addEventListener('click', () => {
      setLang(code);
      host.querySelectorAll('.lang').forEach((x) =>
        x.classList.toggle('is-on', x.textContent.toLowerCase() === code));
    });
    host.appendChild(b);
  }
}

LANG = pickLang();
