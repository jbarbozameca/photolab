/* ============================================================
   PhotoLab — extras.js  (Sección Extras)
   · Distancia focal y perspectiva (ángulo de visión real)
   · Crop factor y calculadora de equivalencias
   · Calculadora de profundidad de campo e hiperfocal (fórmulas reales)
   · Diagrama interactivo de luz
   · Showcase antes/después (presets JB)
   © 2026 Joshuan J. Barboza
   ============================================================ */
'use strict';

const ExtrasUI = (() => {
  let inited = false;
  const $ = id => document.getElementById(id);

  /* ---------- Círculo de confusión estándar por formato ---------- */
  // Valores convencionales (d/1500 de la diagonal, redondeados al estándar)
  const SENSORS = {
    ff:   { label: 'Full Frame 36×24', coc: 0.030, crop: 1.0 },
    apsc: { label: 'APS-C 23.5×15.6',  coc: 0.020, crop: 1.5 },
    mf:   { label: '44×33 (MF)',       coc: 0.037, crop: 0.79 },
    m43:  { label: 'Micro 4/3',        coc: 0.015, crop: 2.0 }
  };

  /* ---------- DoF e hiperfocal (fórmulas reales) ----------
     H  = f²/(N·c) + f                       (hiperfocal)
     Dn = s·(H−f) / (H + s − 2f)             (límite cercano)
     Df = s·(H−f) / (H − s)  si s < H; ∞ si s ≥ H
     f y c en mm; s en mm (entrada en m). */
  function dofCalc(f, N, s_m, coc) {
    const s = s_m * 1000;
    const H = (f * f) / (N * coc) + f;
    const Dn = (s * (H - f)) / (H + s - 2 * f);
    const Df = s >= H ? Infinity : (s * (H - f)) / (H - s);
    return { H: H / 1000, Dn: Dn / 1000, Df: Df === Infinity ? Infinity : Df / 1000 };
  }

  function fmt(m) {
    if (m === Infinity) return '∞';
    return m >= 100 ? Math.round(m) + ' m' : m.toFixed(2) + ' m';
  }

  function updateDof() {
    const f = +$('dof-focal').value, N = +$('dof-aperture').value,
          s = +$('dof-dist').value, sensor = SENSORS[$('dof-sensor').value];
    if (!(f > 0 && N > 0 && s > 0)) return;
    const r = dofCalc(f, N, s, sensor.coc);
    const total = r.Df === Infinity ? Infinity : r.Df - r.Dn;
    $('dof-out').innerHTML = `
      <table class="data">
        <tr><th>${I18N.t('extras.hyperfocal')}</th><td>${fmt(r.H)}</td></tr>
        <tr><th>${I18N.t('extras.nearLimit')}</th><td>${fmt(r.Dn)}</td></tr>
        <tr><th>${I18N.t('extras.farLimit')}</th><td>${fmt(r.Df)}</td></tr>
        <tr><th>${I18N.t('extras.totalDof')}</th><td>${fmt(total)}</td></tr>
        <tr><th>CoC</th><td>${sensor.coc} mm — ${sensor.label}</td></tr>
      </table>
      <p class="muted">${I18N.t('extras.hyperTip')}</p>`;
  }

  /* ---------- Crop factor: equivalencias ---------- */
  function updateCrop() {
    const f = +$('crop-focal').value, N = +$('crop-aperture').value,
          from = SENSORS[$('crop-sensor').value];
    if (!(f > 0 && N > 0)) return;
    const eqF = (f * from.crop).toFixed(0);
    const eqN = (N * from.crop).toFixed(1);
    $('crop-out').innerHTML = `
      <p>${I18N.t('extras.cropResult1')} <strong>${eqF} mm</strong> ${I18N.t('extras.cropResult2')}
      <strong>f/${eqN}</strong> ${I18N.t('extras.cropResult3')}</p>
      <p class="muted">${I18N.t('extras.cropNote')}</p>`;
  }

  /* ---------- Focal y perspectiva ---------- */
  // Ángulo de visión (horizontal, FF 36 mm): AOV = 2·atan(18/f)... usa 36/2.
  function updatePersp() {
    const f = +$('persp-focal').value;
    $('persp-lbl').textContent = f + ' mm';
    const aov = 2 * Math.atan(18 / f) * 180 / Math.PI; // horizontal FF
    const svg = $('persp-svg');
    const half = aov / 2 * Math.PI / 180;
    const len = 150;
    const x1 = 40 + Math.cos(half) * len, y1 = 80 - Math.sin(half) * len;
    const x2 = 40 + Math.cos(half) * len, y2 = 80 + Math.sin(half) * len;
    svg.innerHTML = `
      <circle cx="40" cy="80" r="8" fill="var(--orange)"/>
      <path d="M 40 80 L ${x1} ${y1}" stroke="var(--teal-bright)" stroke-width="3" fill="none"/>
      <path d="M 40 80 L ${x2} ${y2}" stroke="var(--teal-bright)" stroke-width="3" fill="none"/>
      <path d="M ${40 + 60 * Math.cos(half)} ${80 - 60 * Math.sin(half)} A 60 60 0 0 1 ${40 + 60 * Math.cos(half)} ${80 + 60 * Math.sin(half)}"
            stroke="var(--orange-bright)" stroke-width="2" fill="none"/>
      <text x="115" y="86" fill="var(--text)" font-size="15" font-weight="700">${aov.toFixed(0)}°</text>`;
    const KEYS = { 24: 'persp24', 28: 'persp28', 35: 'persp35', 50: 'persp50', 85: 'persp85', 135: 'persp135' };
    // Texto del escalón más cercano
    const steps = [24, 28, 35, 50, 85, 135];
    const near = steps.reduce((a, b) => Math.abs(b - f) < Math.abs(a - f) ? b : a);
    $('persp-note').textContent = I18N.t('extras.' + KEYS[near]);
  }

  /* ---------- Diagrama de luz ---------- */
  function updateLight() {
    const angle = +$('light-angle').value;      // 0–360 alrededor del sujeto
    const soft = $('light-soft').checked;
    const svg = $('light-svg');
    const rad = (angle - 90) * Math.PI / 180;
    const lx = 130 + Math.cos(rad) * 95, ly = 110 + Math.sin(rad) * 95;
    // Sombra proyectada opuesta a la luz
    const sx = 130 - Math.cos(rad) * 34, sy = 110 - Math.sin(rad) * 18;
    svg.innerHTML = `
      <ellipse cx="${sx}" cy="${110 + 38}" rx="${soft ? 44 : 30}" ry="10"
               fill="rgba(0,0,0,${soft ? 0.25 : 0.55})" ${soft ? 'filter="blur(4px)"' : ''}/>
      <circle cx="130" cy="110" r="34" fill="#caa27a"/>
      <circle cx="${130 + Math.cos(rad) * 12}" cy="${110 + Math.sin(rad) * 12}" r="30"
              fill="rgba(255,240,210,0.35)"/>
      <g>
        <circle cx="${lx}" cy="${ly}" r="${soft ? 22 : 10}" fill="#ffd98a"
                ${soft ? 'opacity="0.75"' : ''}/>
        ${soft ? `<circle cx="${lx}" cy="${ly}" r="32" fill="rgba(255,217,138,0.25)"/>` : ''}
      </g>
      <line x1="${lx}" y1="${ly}" x2="130" y2="110" stroke="rgba(255,217,138,0.5)" stroke-width="2" stroke-dasharray="5 5"/>`;
    const names = ['front', 'side', 'back', 'side'];
    const idx = Math.round(((angle % 360) / 90)) % 4;
    $('light-note').textContent =
      I18N.t('extras.light_' + names[idx]) + ' · ' +
      I18N.t(soft ? 'extras.lightSoft' : 'extras.lightHard');
  }

  /* ---------- Showcase de presets JB ---------- */
  const SW = 480, SH = 320;
  const showSrc = document.createElement('canvas');
  showSrc.width = SW; showSrc.height = SH;

  function paintShowScene(night) {
    const c = showSrc.getContext('2d');
    if (!night) {
      const sky = c.createLinearGradient(0, 0, 0, SH * 0.6);
      sky.addColorStop(0, '#87a8b8'); sky.addColorStop(1, '#e3c193');
      c.fillStyle = sky; c.fillRect(0, 0, SW, SH * 0.6);
      c.fillStyle = '#47727c'; c.fillRect(0, SH * 0.6, SW, SH * 0.4);
      c.fillStyle = '#f0deb8';
      c.beginPath(); c.arc(SW * 0.68, SH * 0.3, 26, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#2b3a40';
      c.fillRect(0, SH * 0.56, SW * 0.5, 8);
      for (let x = 16; x < SW * 0.5; x += 40) c.fillRect(x, SH * 0.56, 5, 32);
    } else {
      c.fillStyle = '#101820'; c.fillRect(0, 0, SW, SH);
      c.fillStyle = '#d8dee2';
      for (let i = 0; i < 40; i++) c.fillRect((i * 97) % SW, (i * 53) % (SH * 0.5), 2, 2);
      c.fillStyle = '#20303a'; c.fillRect(0, SH * 0.62, SW, SH * 0.38);
      const lamp = c.createRadialGradient(SW * 0.3, SH * 0.5, 4, SW * 0.3, SH * 0.5, 70);
      lamp.addColorStop(0, 'rgba(255,210,140,0.95)'); lamp.addColorStop(1, 'rgba(255,210,140,0)');
      c.fillStyle = lamp; c.fillRect(0, 0, SW, SH);
      c.fillStyle = '#0a0f12';
      c.fillRect(SW * 0.55, SH * 0.3, 60, SH * 0.4);
      c.fillRect(SW * 0.72, SH * 0.42, 46, SH * 0.28);
    }
  }

  function applyPreset(name, mix) {
    const out = $('show-canvas');
    out.width = SW; out.height = SH;
    const ctx = out.getContext('2d');
    ctx.drawImage(showSrc, 0, 0);
    const img = ctx.getImageData(0, 0, SW, SH);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255;
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      let nr = r, ng = g, nb = b;
      if (name === 'seaside') {
        // JB Seaside Teal-Orange: split toning + saturación cálida
        const sh = Math.pow(1 - lum, 1.4), hi = Math.pow(lum, 1.4);
        nr = r + hi * 0.16 - sh * 0.05;
        ng = g + hi * 0.05 + sh * 0.03;
        nb = b - hi * 0.11 + sh * 0.18;
      } else {
        // JB Night Chrome: contraste plateado, sombras frías, luces limpias
        const cts = v => 0.5 + Math.tanh((v - 0.5) * 1.6) * 0.5;
        const gray = lum;
        nr = cts(r * 0.35 + gray * 0.65 + 0.02);
        ng = cts(g * 0.35 + gray * 0.65);
        nb = cts(b * 0.35 + gray * 0.65 + (1 - lum) * 0.07);
      }
      d[i] = (r * (1 - mix) + Math.min(1, Math.max(0, nr)) * mix) * 255;
      d[i + 1] = (g * (1 - mix) + Math.min(1, Math.max(0, ng)) * mix) * 255;
      d[i + 2] = (b * (1 - mix) + Math.min(1, Math.max(0, nb)) * mix) * 255;
    }
    ctx.putImageData(img, 0, 0);
  }

  let curPreset = 'seaside';
  function refreshShow() {
    paintShowScene(curPreset === 'night');
    applyPreset(curPreset, +$('show-mix').value / 100);
  }

  /* ---------- Inicialización ---------- */
  function init() {
    if (inited) return;
    inited = true;

    // Calculadora DoF
    ['dof-focal', 'dof-aperture', 'dof-dist', 'dof-sensor'].forEach(id =>
      $(id).addEventListener('input', updateDof));
    updateDof();

    // Crop factor
    ['crop-focal', 'crop-aperture', 'crop-sensor'].forEach(id =>
      $(id).addEventListener('input', updateCrop));
    updateCrop();

    // Perspectiva
    $('persp-focal').addEventListener('input', updatePersp);
    updatePersp();

    // Luz
    $('light-angle').addEventListener('input', updateLight);
    $('light-soft').addEventListener('change', updateLight);
    updateLight();

    // Showcase
    document.querySelectorAll('#show-presets button').forEach(b => {
      b.addEventListener('click', () => {
        curPreset = b.dataset.p;
        document.querySelectorAll('#show-presets button').forEach(x =>
          x.classList.toggle('active', x === b));
        refreshShow();
      });
    });
    $('show-mix').addEventListener('input', refreshShow);
    refreshShow();

    I18N.onReady(() => {
      if (!inited) return;
      updateDof(); updateCrop(); updatePersp(); updateLight();
    });
  }

  return { init };
})();
window.ExtrasUI = ExtrasUI;
