/* ============================================================
   PhotoLab — i18n.js
   Internacionalización ES/EN. Español por defecto.
   Estrategia de carga doble:
     1) fetch() de assets/data/i18n.xx.json  (GitHub Pages / servidor)
     2) Respaldo: window.I18N_ES / window.I18N_EN inyectados por los
        archivos espejo assets/data/i18n.xx.js, para que la app
        funcione al abrir index.html con doble clic (file://).
   © 2026 Joshuan J. Barboza
   ============================================================ */
'use strict';

const I18N = (() => {
  let lang = 'es';           // idioma actual (ES por defecto)
  const dicts = { es: null, en: null };
  const readyCbs = [];

  // Obtiene el diccionario: fetch si es posible, si no, global espejo.
  async function loadDict(code) {
    if (dicts[code]) return dicts[code];
    try {
      const res = await fetch(`assets/data/i18n.${code}.json`);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      dicts[code] = await res.json();
    } catch (e) {
      // file:// u offline: usar el espejo cargado por <script>
      dicts[code] = code === 'es' ? (window.I18N_ES || {}) : (window.I18N_EN || {});
    }
    return dicts[code];
  }

  // Traducción por clave con soporte "a.b.c"
  function t(key) {
    const dict = dicts[lang] || {};
    const val = key.split('.').reduce((o, k) => (o && o[k] !== undefined ? o[k] : undefined), dict);
    return val !== undefined ? val : key;
  }

  // Aplica las traducciones a todo el DOM.
  function apply() {
    document.documentElement.lang = lang;
    // Texto plano
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const v = t(el.dataset.i18n);
      if (typeof v === 'string') el.textContent = v;
    });
    // Atributos (aria-label, placeholder, title)
    document.querySelectorAll('[data-i18n-aria]').forEach(el => {
      el.setAttribute('aria-label', t(el.dataset.i18nAria));
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      el.setAttribute('placeholder', t(el.dataset.i18nPlaceholder));
    });
    // Artículos: arrays de párrafos/bloques renderizados como HTML seguro
    document.querySelectorAll('[data-i18n-article]').forEach(el => {
      const v = t(el.dataset.i18nArticle);
      if (Array.isArray(v)) el.innerHTML = v.map(renderBlock).join('');
    });
    document.title = t('meta.title');
    const desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute('content', t('meta.description'));
    readyCbs.forEach(fn => fn(lang));
  }

  // Render de bloques de artículo:
  //  "## Título"  -> h3   ·  "!! texto"  -> recuadro nivel avanzado
  //  "$$ fórmula" -> bloque de fórmula  ·  resto -> párrafo
  function esc(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function inline(s) {
    // Negritas **texto** (sin HTML arbitrario del JSON)
    return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  }
  function renderBlock(b) {
    if (b.startsWith('## ')) return `<h3>${inline(b.slice(3))}</h3>`;
    if (b.startsWith('!! ')) {
      const label = lang === 'es' ? 'Nivel avanzado' : 'Advanced level';
      return `<div class="advanced" data-label="${label}"><p>${inline(b.slice(3))}</p></div>`;
    }
    if (b.startsWith('$$ ')) return `<div class="formula">${esc(b.slice(3))}</div>`;
    return `<p>${inline(b)}</p>`;
  }

  async function setLang(code) {
    lang = code === 'en' ? 'en' : 'es';
    await loadDict(lang);
    apply();
  }

  function getLang() { return lang; }
  function onReady(fn) { readyCbs.push(fn); }

  // Campo bilingüe de objetos de datos: pick({es:..., en:...})
  function pick(obj) {
    if (obj == null) return '';
    if (typeof obj === 'string') return obj;
    return obj[lang] !== undefined ? obj[lang] : (obj.es || obj.en || '');
  }

  return { setLang, getLang, t, apply, onReady, pick };
})();
