/* ============================================================
   PhotoLab — main.js
   Arranque de la SPA: navegación por pestañas con hash routing,
   toggle de tema claro/oscuro, toggle de idioma ES/EN y carga de
   datos (JSON con respaldo file:// vía espejos .js).
   © 2026 Joshuan J. Barboza
   ============================================================ */
'use strict';

const App = (() => {

  // Secciones válidas (hash routing: #exposicion, #composicion, ...)
  const SECTIONS = ['exposicion', 'composicion', 'color', 'camaras', 'extras', 'retos', 'glosario'];
  const DATA = { samples: null, composition: null, cameras: null, glossary: null };
  const initedSections = {};   // módulos inicializados de forma perezosa

  /* ---------- Carga de datos con respaldo file:// ---------- */
  async function loadData(name, globalKey) {
    try {
      const res = await fetch(`assets/data/${name}.json`);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return await res.json();
    } catch (e) {
      return window[globalKey] || null;  // espejo cargado por <script>
    }
  }

  /* ---------- Navegación ---------- */
  function currentSection() {
    const h = location.hash.replace('#', '');
    return SECTIONS.includes(h) ? h : 'exposicion';
  }

  function showSection(id) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    const view = document.getElementById('sec-' + id);
    if (view) view.classList.add('active');
    document.querySelectorAll('.main-nav button').forEach(b => {
      b.setAttribute('aria-current', b.dataset.section === id ? 'page' : 'false');
    });
    // Inicialización perezosa de cada módulo la primera vez que se abre
    if (!initedSections[id]) {
      initedSections[id] = true;
      const initers = {
        exposicion: () => window.ExposureUI && ExposureUI.init(),
        composicion: () => window.CompositionUI && CompositionUI.init(DATA.composition, DATA.samples),
        color: () => window.ColorUI && ColorUI.init(),
        camaras: () => window.CamerasUI && CamerasUI.init(DATA.cameras),
        extras: () => window.ExtrasUI && ExtrasUI.init(),
        retos: () => window.QuizUI && QuizUI.init(),
        glosario: () => initGlossary()
      };
      if (initers[id]) initers[id]();
    }
    // Re-render del visor del motor si la sección lo usa
    if (id === 'exposicion' && window.ExposureUI) ExposureUI.refresh();
    if (id === 'camaras' && window.CamerasUI) CamerasUI.refresh();
  }

  /* ---------- Glosario ---------- */
  function initGlossary() {
    const list = document.getElementById('glossary-list');
    const search = document.getElementById('glossary-search');
    if (!list || !DATA.glossary) return;
    function renderList(filter) {
      const q = (filter || '').toLowerCase().trim();
      const terms = DATA.glossary.terms
        .map(t => ({ term: I18N.pick(t.term), def: I18N.pick(t.def), section: t.section }))
        .filter(t => !q || t.term.toLowerCase().includes(q) || t.def.toLowerCase().includes(q))
        .sort((a, b) => a.term.localeCompare(b.term));
      list.innerHTML = terms.map(t => `
        <div class="glossary-item">
          <dt>${t.term}</dt>
          <dd>${t.def}
            ${t.section ? `<div class="xref"><a href="#${t.section}">→ ${I18N.t('nav.' + t.section)}</a></div>` : ''}
          </dd>
        </div>`).join('');
      if (!terms.length) list.innerHTML = `<p class="muted">${I18N.t('ui.noResults')}</p>`;
    }
    search.addEventListener('input', () => renderList(search.value));
    I18N.onReady(() => renderList(search.value));
    renderList('');
  }

  /* ---------- Tema claro / oscuro ---------- */
  function initTheme() {
    const btn = document.getElementById('theme-toggle');
    btn.addEventListener('click', () => {
      const cur = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
      document.documentElement.dataset.theme = cur === 'light' ? 'light' : '';
      btn.textContent = cur === 'light' ? '🌙' : '☀';
    });
  }

  /* ---------- Idioma ---------- */
  function initLang() {
    const btn = document.getElementById('lang-toggle');
    btn.addEventListener('click', async () => {
      const next = I18N.getLang() === 'es' ? 'en' : 'es';
      await I18N.setLang(next);
      btn.textContent = next === 'es' ? 'EN' : 'ES';
    });
  }

  /* ---------- Arranque ---------- */
  async function init() {
    initTheme();
    initLang();

    // Cargar datos y diccionario por defecto en paralelo
    const [samples, composition, cameras, glossary] = await Promise.all([
      loadData('samples', 'DATA_SAMPLES'),
      loadData('composition', 'DATA_COMPOSITION'),
      loadData('cameras', 'DATA_CAMERAS'),
      loadData('glossary', 'DATA_GLOSSARY')
    ]);
    DATA.samples = samples; DATA.composition = composition;
    DATA.cameras = cameras; DATA.glossary = glossary;

    await I18N.setLang('es');

    // Navegación por pestañas + hash routing
    document.querySelectorAll('.main-nav button').forEach(b => {
      b.addEventListener('click', () => { location.hash = b.dataset.section; });
    });
    window.addEventListener('hashchange', () => showSection(currentSection()));
    showSection(currentSection());
  }

  document.addEventListener('DOMContentLoaded', init);
  return { DATA };
})();
