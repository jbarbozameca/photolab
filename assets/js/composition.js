/* ============================================================
   PhotoLab — composition.js  (Sección 2: Composición)
   Selector de regla → imagen de ejemplo (manifest samples.json,
   con placeholder SVG si la foto aún no existe) + overlay SVG
   conmutable (tercios, espiral áurea, diagonales, guías...).
   © 2026 Joshuan J. Barboza
   ============================================================ */
'use strict';

const CompositionUI = (() => {
  let rules = [], samples = [], current = null, overlayOn = true, inited = false;
  const $ = id => document.getElementById(id);

  /* ---------- Generadores de overlay (SVG 1200×800, 3:2) ---------- */
  const VW = 1200, VH = 800;
  const S = 'http://www.w3.org/2000/svg';
  const line = (x1, y1, x2, y2, cls) =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls || 'ov'}"/>`;

  const OVERLAYS = {
    // Rejilla de tercios con puntos de interés
    thirds() {
      let s = '';
      [1 / 3, 2 / 3].forEach(f => {
        s += line(VW * f, 0, VW * f, VH) + line(0, VH * f, VW, VH * f);
      });
      [[1, 1], [1, 2], [2, 1], [2, 2]].forEach(([i, j]) => {
        s += `<circle cx="${VW * i / 3}" cy="${VH * j / 3}" r="14" class="ov-dot"/>`;
      });
      return s;
    },
    // Rejilla phi (proporción áurea 1:0.618:1) + espiral de Fibonacci
    golden() {
      const phi = 1.618;
      const a = VW / (1 + phi), b = VH / (1 + phi);
      let s = line(VW - VW / phi, 0, VW - VW / phi, VH) + line(VW / phi, 0, VW / phi, VH) +
              line(0, VH - VH / phi, VW, VH - VH / phi) + line(0, VH / phi, VW, VH / phi);
      // Espiral áurea: cuartos de circunferencia en rectángulos decrecientes
      let x = 0, y = 0, w = VW, h = VH, d = '';
      let cx, cy, r;
      for (let i = 0; i < 7; i++) {
        const side = i % 4;
        r = Math.min(w, h) * (VH / VW); // radio aproximado del cuarto
        if (side === 0) { cx = x + w - h; cy = y + h; d += arc(cx, cy, h, -90, 0); x = x; w = w - h; }
        else if (side === 1) { cx = x; cy = y + h - w; d += arc(cx, cy, w, 0, 90); h = h - w; }
        else if (side === 2) { cx = x + h; cy = y; d += arc(cx, cy, h, 90, 180); x = x + h; w = w - h; }
        else { cx = x + w; cy = y + w; d += arc(cx, cy, w, 180, 270); y = y + w; h = h - w; }
      }
      return s + `<path d="${d}" class="ov-spiral"/>`;
      function arc(cx, cy, rad, a0, a1) {
        const p = t => [cx + rad * Math.cos(t * Math.PI / 180), cy + rad * Math.sin(t * Math.PI / 180)];
        const [x0, y0] = p(a0), [x1, y1] = p(a1);
        return `M ${x0.toFixed(1)} ${y0.toFixed(1)} A ${rad.toFixed(1)} ${rad.toFixed(1)} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)} `;
      }
    },
    // Líneas guía convergentes hacia un punto de fuga
    leading() {
      const vx = VW * 0.66, vy = VH * 0.4;
      let s = `<circle cx="${vx}" cy="${vy}" r="16" class="ov-dot"/>`;
      [[0, VH], [VW * 0.25, VH], [VW * 0.55, VH], [0, VH * 0.75]].forEach(([x, y]) => {
        s += line(x, y, vx, vy, 'ov-accent');
      });
      return s;
    },
    // Eje de simetría vertical + horizontal
    symmetry() {
      return line(VW / 2, 0, VW / 2, VH, 'ov-accent') + line(0, VH / 2, VW, VH / 2);
    },
    // Marco interior (encuadre natural)
    frame() {
      return `<rect x="${VW * 0.14}" y="${VH * 0.12}" width="${VW * 0.72}" height="${VH * 0.76}" class="ov-rect"/>`;
    },
    // Tres planos de profundidad
    layers() {
      return `<rect x="0" y="${VH * 0.66}" width="${VW}" height="${VH * 0.34}" class="ov-zone1"/>
              <rect x="0" y="${VH * 0.38}" width="${VW}" height="${VH * 0.28}" class="ov-zone2"/>
              <rect x="0" y="0" width="${VW}" height="${VH * 0.38}" class="ov-zone3"/>
              <text x="20" y="${VH * 0.95}" class="ov-label">1</text>
              <text x="20" y="${VH * 0.6}" class="ov-label">2</text>
              <text x="20" y="${VH * 0.12}" class="ov-label">3</text>`;
    },
    // Diagonales principales del encuadre
    diagonals() {
      return line(0, VH, VW, 0, 'ov-accent') + line(0, 0, VW, VH) +
             line(0, VH, VW / 2, 0) + line(VW / 2, VH, VW, 0);
    },
    // Composición triangular
    triangle() {
      return `<polygon points="${VW / 2},${VH * 0.12} ${VW * 0.16},${VH * 0.88} ${VW * 0.84},${VH * 0.88}" class="ov-rect ov-accent"/>`;
    },
    // Punto focal único (círculos concéntricos)
    focal() {
      const cx = VW * 2 / 3, cy = VH / 3;
      return `<circle cx="${cx}" cy="${cy}" r="60" class="ov-rect ov-accent"/>
              <circle cx="${cx}" cy="${cy}" r="14" class="ov-dot"/>`;
    },
    // Espacio negativo (zona vacía sombreada)
    negative() {
      return `<rect x="${VW * 0.38}" y="0" width="${VW * 0.62}" height="${VH}" class="ov-zone2"/>
              <circle cx="${VW * 0.2}" cy="${VH * 0.62}" r="14" class="ov-dot"/>`;
    },
    // Centro reforzado (llenar el encuadre / retrato cerrado)
    fill() {
      return `<rect x="${VW * 0.05}" y="${VH * 0.05}" width="${VW * 0.9}" height="${VH * 0.9}" class="ov-rect"/>
              <rect x="${VW * 0.18}" y="${VH * 0.1}" width="${VW * 0.64}" height="${VH * 0.8}" class="ov-rect ov-accent"/>`;
    },
    // Ritmo/repetición: marcas equiespaciadas
    rhythm() {
      let s = '';
      for (let i = 1; i <= 5; i++) s += line(VW * i / 6, VH * 0.15, VW * i / 6, VH * 0.85, i % 2 ? 'ov-accent' : 'ov');
      return s;
    },
    // Horizonte de reflejo (mitad especular)
    reflection() {
      return line(0, VH / 2, VW, VH / 2, 'ov-accent') +
        `<path d="M ${VW * 0.25} ${VH * 0.2} L ${VW * 0.25} ${VH * 0.8}" class="ov-spiral"/>` +
        `<text x="${VW * 0.27}" y="${VH * 0.3}" class="ov-label">A</text>` +
        `<text x="${VW * 0.27}" y="${VH * 0.75}" class="ov-label">A'</text>`;
    },
    // Yuxtaposición: dos mitades enfrentadas
    juxta() {
      return line(VW / 2, 0, VW / 2, VH, 'ov-accent') +
        `<rect x="0" y="0" width="${VW / 2}" height="${VH}" class="ov-zone1"/>
         <rect x="${VW / 2}" y="0" width="${VW / 2}" height="${VH}" class="ov-zone3"/>`;
    },
    // Sin overlay geométrico (momento decisivo, Gestalt, color…)
    none() { return ''; }
  };

  /* ---------- Render de la regla seleccionada ---------- */
  function sampleFor(rule) {
    return samples && samples.samples
      ? samples.samples.find(s => s.rule === rule.id || s.id === rule.sample)
      : null;
  }

  function show(rule) {
    current = rule;
    document.querySelectorAll('#comp-rule-list button').forEach(b =>
      b.classList.toggle('active', b.dataset.rule === rule.id));

    // Imagen: foto real si existe; placeholder SVG si no
    const stage = $('comp-stage');
    const smp = sampleFor(rule);
    const phFile = 'assets/img/samples/ph_' + rule.id + '.svg';
    const realFile = smp ? 'assets/img/samples/' + smp.file : null;
    const img = new Image();
    img.alt = I18N.pick(rule.name);
    img.loading = 'lazy';
    img.onerror = () => { img.onerror = null; img.src = phFile; };
    img.src = realFile || phFile;
    stage.querySelectorAll('img').forEach(n => n.remove());
    stage.insertBefore(img, stage.firstChild);

    // Overlay
    const ov = $('comp-overlay');
    ov.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
    ov.innerHTML = `
      <style>
        .ov { stroke:#35c4bd; stroke-width:3; fill:none; opacity:.85; }
        .ov-accent { stroke:#ff9d4d; stroke-width:4; fill:none; opacity:.9; }
        .ov-dot { fill:#ff9d4d; opacity:.9; }
        .ov-rect { fill:none; stroke:#35c4bd; stroke-width:4; stroke-dasharray:14 8; }
        .ov-spiral { fill:none; stroke:#ff9d4d; stroke-width:5; opacity:.95; }
        .ov-zone1 { fill:rgba(255,157,77,.18); }
        .ov-zone2 { fill:rgba(53,196,189,.15); }
        .ov-zone3 { fill:rgba(255,255,255,.08); }
        .ov-label { fill:#fff; font:700 44px sans-serif; paint-order:stroke; stroke:#000; stroke-width:6px; }
      </style>` + (OVERLAYS[rule.overlay] || OVERLAYS.none)();
    ov.classList.toggle('hidden', !overlayOn || rule.overlay === 'none');

    // Texto didáctico
    $('comp-info').innerHTML = `
      <h3>${I18N.pick(rule.name)}</h3>
      <p>${I18N.pick(rule.def)}</p>
      <p><strong>${I18N.t('comp.whenLabel')}:</strong> ${I18N.pick(rule.when)}</p>
      <div class="context-tip">${I18N.pick(rule.tip)}</div>
      ${smp ? `<p class="muted">${I18N.t('comp.photoCredit')}: ${smp.credit}</p>` : ''}`;
  }

  function init(compData, samplesData) {
    if (inited || !compData) return;
    inited = true;
    rules = compData.rules;
    samples = samplesData;

    // Botonera de reglas
    const list = $('comp-rule-list');
    function renderButtons() {
      list.innerHTML = rules.map(r =>
        `<button data-rule="${r.id}" ${r.highlight ? 'style="border-color:var(--orange)"' : ''}>
           ${I18N.pick(r.name)}</button>`).join('');
      list.querySelectorAll('button').forEach(b => {
        b.addEventListener('click', () => show(rules.find(r => r.id === b.dataset.rule)));
      });
    }
    renderButtons();

    // Toggle de overlay
    $('comp-toggle-overlay').addEventListener('change', e => {
      overlayOn = e.target.checked;
      if (current) show(current);
    });

    I18N.onReady(() => { if (inited) { renderButtons(); if (current) show(current); } });
    show(rules[0]);
  }

  return { init };
})();
window.CompositionUI = CompositionUI;
