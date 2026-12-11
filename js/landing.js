/* Strona główna: menu, rozwijane sekcje, lista formatów i wgrywanie zdjęcia.
   Liczby na liście formatów biorą się z tego samego katalogu i tej samej funkcji
   układu co kreator, więc „8 szt." nie może się rozminąć z rzeczywistością. */

(function () {
  const $ = (id) => document.getElementById(id);

  /* ── menu i język ──────────────────────────────────────── */

  const menu = $('menu');
  const nav = $('nav');
  if (menu && nav) {
    const paint = (open) => {
      menu.setAttribute('aria-expanded', open ? 'true' : 'false');
      /* Przez atrybut, nie przez właściwość — SVGElement nie odbija `hidden`. */
      menu.querySelector('.menu-closed').toggleAttribute('hidden', open);
      menu.querySelector('.menu-opened').toggleAttribute('hidden', !open);
    };
    menu.addEventListener('click', () => paint(nav.classList.toggle('nav-open')));
    nav.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => {
      nav.classList.remove('nav-open');
      paint(false);
    }));
  }

  buildLangSwitch($('langs'));

  /* ── rozwijane sekcje ──────────────────────────────────── */

  function wireDisclosure(host, itemClass, single) {
    if (!host) return;
    host.querySelectorAll('.' + itemClass).forEach((item) => {
      const btn = item.querySelector('button');
      btn.addEventListener('click', () => {
        const open = item.classList.contains('is-open');
        if (single) {
          host.querySelectorAll('.' + itemClass).forEach((other) => {
            other.classList.remove('is-open');
            other.querySelector('button').setAttribute('aria-expanded', 'false');
          });
        }
        item.classList.toggle('is-open', !open);
        btn.setAttribute('aria-expanded', !open ? 'true' : 'false');
      });
    });
  }

  wireDisclosure($('accordion'), 'accordion-item', true);
  wireDisclosure($('faq-list'), 'faq-item', false);

  /* ── lista popularnych formatów ────────────────────────── */

  const ARROW = '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true" width="16" height="16">' +
    '<path d="M5 15 15 5M7 5h8v8" stroke="currentColor" stroke-width="1.6" ' +
    'stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function sheetFit(doc) {
    return bestLayout(findPaper('10x15'), doc.w, doc.h, 2, 3, true).count;
  }

  function renderFormats() {
    const list = $('format-list');
    if (!list) return;
    list.querySelectorAll('.format-row').forEach((r) => r.remove());

    for (const id of SHOWCASE) {
      const doc = findDoc(id);
      if (!doc) continue;
      const a = document.createElement('a');
      a.className = 'format-row';
      a.href = 'kreator.html?doc=' + encodeURIComponent(doc.id) + '&lang=' + LANG;
      a.innerHTML =
        '<span class="format-name"><i class="flag" aria-hidden="true">' + doc.flag + '</i>' +
        docFullLabel(doc) + '</span>' +
        '<span>' + doc.w + ' × ' + doc.h + ' mm</span>' +
        '<span>' + sheetFit(doc) + ' ' + t('formats.pcs') + '</span>' + ARROW;
      list.appendChild(a);
    }

    $('proof-formats').textContent = DOCS.length;
    const caps = $('cap-countries');
    if (caps) caps.textContent = t('cap.2.m', { countries: COUNTRIES.length });
  }

  /* ── podgląd arkusza ───────────────────────────────────── */

  const SILHOUETTE =
    '<svg viewBox="0 0 70 90" aria-hidden="true">' +
    '<circle cx="35" cy="31" r="13" fill="#d8d9d8"/>' +
    '<path d="M12 84c2-22 10-35 23-35s21 13 23 35" fill="#c2c4c4"/>' +
    '<path d="M11 20h6M11 20v6M59 20h-6M59 20v6M11 70h6M11 70v-6M59 70h-6M59 70v-6" ' +
    'stroke="#2e4a7d" stroke-width="1"/></svg>';

  const grid = $('photo-grid');
  function paintGrid(url) {
    if (!grid) return;
    grid.textContent = '';
    for (let i = 0; i < 8; i++) {
      const slot = document.createElement('div');
      slot.className = 'photo-slot';
      slot.innerHTML = url ? '<img src="' + url + '" alt="">' : SILHOUETTE;
      grid.appendChild(slot);
    }
  }

  /* ── wgrywanie ─────────────────────────────────────────── */

  const drop = $('drop');
  const input = $('file');
  const btn = $('up-btn');
  let objectUrl = null;

  async function accept(file) {
    if (!file || !file.type.startsWith('image/')) return;

    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = URL.createObjectURL(file);
    paintGrid(objectUrl);

    $('up-title').textContent = t('up.ready');
    $('up-sub').textContent = file.name;
    btn.textContent = t('up.readybtn');
    btn.dataset.ready = '1';

    try {
      await handoffPut(file);
    } catch (e) {
      /* bez IndexedDB plik trzeba będzie wskazać jeszcze raz w kreatorze */
      btn.dataset.ready = '2';
    }
  }

  if (btn) {
    btn.addEventListener('click', () => {
      if (btn.dataset.ready === '1') { location.href = 'kreator.html?from=start&lang=' + LANG; return; }
      if (btn.dataset.ready === '2') { location.href = 'kreator.html?lang=' + LANG; return; }
      input.click();
    });
  }

  if (input) input.addEventListener('change', (e) => {
    if (e.target.files[0]) accept(e.target.files[0]);
  });

  if (drop) {
    ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => {
      e.preventDefault();
      drop.classList.add('over');
    }));
    ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => {
      e.preventDefault();
      drop.classList.remove('over');
    }));
    drop.addEventListener('drop', (e) => {
      if (e.dataTransfer.files.length) accept(e.dataTransfer.files[0]);
    });
  }

  /* ── start ─────────────────────────────────────────────── */

  function boot() {
    applyI18n();
    renderFormats();
    paintGrid(objectUrl);
    /* Przyciski wgrywania mają własne stany, więc applyI18n ich nie nadpisuje. */
    if (btn && btn.dataset.ready) {
      $('up-title').textContent = t('up.ready');
      btn.textContent = t('up.readybtn');
    }
    document.querySelectorAll('.nav-links a[href^="kreator"]').forEach((a) => {
      a.href = 'kreator.html?lang=' + LANG;
    });
  }

  document.addEventListener('langchange', boot);
  boot();
})();
