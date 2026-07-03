/* ============================================================
   PhotoLab — color.js  (Sección 3: Teoría del color)
   Círculo cromático interactivo (RGB/RYB), armonías aplicadas
   como tinte sobre imagen, sliders HSL, Kelvin (reutiliza el
   módulo WB del motor) y módulo Teal & Orange antes/después.
   © 2026 Joshuan J. Barboza
   ============================================================ */
'use strict';

const ColorUI = (() => {
  let inited = false;
  const $ = id => document.getElementById(id);

  // Ángulos de cada armonía respecto al color base (grados de matiz)
  const HARMONIES = {
    complementary: [0, 180],
    analogous: [0, -30, 30],
    triadic: [0, 120, 240],
    tetradic: [0, 90, 180, 270],
    split: [0, 150, 210],
    monochrome: [0, 0, 0]   // mismo matiz, distinta luminosidad
  };

  let baseHue = 18;           // matiz elegido (≈ naranja piel: guiño teal&orange)
  let harmony = 'complementary';
  let wheelMode = 'rgb';      // 'rgb' (luz) | 'ryb' (pigmento)

  /* ---------- Conversión RYB<->RGB simplificada (para el modo pintura) ----
     El matiz RYB se remapea al matiz RGB con una tabla de anclas
     (aproximación didáctica estándar: rojo=0, amarillo=120→60, etc.). */
  function rybToRgbHue(h) {
    const map = [[0, 0], [60, 35], [120, 60], [180, 120], [240, 180], [300, 240], [360, 360]];
    for (let i = 0; i < map.length - 1; i++) {
      const [a0, b0] = map[i], [a1, b1] = map[i + 1];
      if (h >= a0 && h <= a1) return b0 + (h - a0) / (a1 - a0) * (b1 - b0);
    }
    return h;
  }
  function displayHue(h) { return wheelMode === 'ryb' ? rybToRgbHue(h) : h; }

  /* ---------- HSL -> RGB ---------- */
  function hslToRgb(h, s, l) {
    h = ((h % 360) + 360) % 360;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;
    let [r, g, b] =
      h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] :
      h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
    return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
  }
  const css = (h, s, l) => `hsl(${Math.round(h)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;

  /* ---------- Rueda cromática ---------- */
  function drawWheel() {
    const cv = $('wheel-canvas');
    const size = 300; cv.width = size; cv.height = size;
    const ctx = cv.getContext('2d');
    const cx = size / 2, cy = size / 2, r0 = size * 0.24, r1 = size * 0.48;
    ctx.clearRect(0, 0, size, size);
    // Anillo de matices
    for (let a = 0; a < 360; a++) {
      ctx.beginPath();
      ctx.strokeStyle = css(displayHue(a), 0.9, 0.55);
      ctx.lineWidth = r1 - r0;
      const rad = (a - 90) * Math.PI / 180;
      const rm = (r0 + r1) / 2;
      ctx.arc(cx, cy, rm, rad, rad + Math.PI / 150);
      ctx.stroke();
    }
    // Marcadores de la armonía activa
    const angles = HARMONIES[harmony];
    angles.forEach((off, i) => {
      const a = (baseHue + off - 90) * Math.PI / 180;
      const rm = (r0 + r1) / 2;
      const x = cx + rm * Math.cos(a), y = cy + rm * Math.sin(a);
      ctx.beginPath();
      ctx.arc(x, y, i === 0 ? 13 : 10, 0, Math.PI * 2);
      ctx.fillStyle = css(displayHue(baseHue + off), 0.9, harmony === 'monochrome' ? 0.3 + i * 0.2 : 0.55);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = i === 0 ? '#ff9d4d' : '#ffffff';
      ctx.stroke();
      // Línea al centro
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
    });
    renderSwatches();
  }

  function renderSwatches() {
    const wrap = $('harmony-swatches');
    const angles = HARMONIES[harmony];
    wrap.innerHTML = angles.map((off, i) => {
      const l = harmony === 'monochrome' ? 0.3 + i * 0.2 : 0.55;
      return `<div class="swatch" title="H ${(Math.round(baseHue + off) % 360 + 360) % 360}°"
        style="background:${css(displayHue(baseHue + off), 0.85, l)}"></div>`;
    }).join('');
  }

  /* ---------- Imagen de muestra con tinte de armonía + HSL ---------- */
  const IW = 480, IH = 320;
  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = IW; srcCanvas.height = IH;

  function paintColorScene() {
    // Bodegón de playa simple con tonos variados para apreciar tintes
    const c = srcCanvas.getContext('2d');
    const sky = c.createLinearGradient(0, 0, 0, IH * 0.6);
    sky.addColorStop(0, '#6f9fb5'); sky.addColorStop(1, '#d8c9a5');
    c.fillStyle = sky; c.fillRect(0, 0, IW, IH * 0.6);
    c.fillStyle = '#3f7480'; c.fillRect(0, IH * 0.6, IW, IH * 0.4);
    c.fillStyle = '#e8b06a';
    c.beginPath(); c.arc(IW * 0.7, IH * 0.28, 32, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#27343a';
    c.beginPath();
    c.moveTo(IW * 0.18, IH * 0.86); c.quadraticCurveTo(IW * 0.3, IH * 0.98, IW * 0.46, IH * 0.86);
    c.quadraticCurveTo(IW * 0.52, IH * 0.72, IW * 0.5, IH * 0.66);
    c.lineTo(IW * 0.2, IH * 0.74); c.closePath(); c.fill();
    c.fillStyle = '#c9a06a'; c.fillRect(0, IH * 0.58, IW, 6);
  }

  function hslState() {
    return {
      h: +($('ctl-hue').value || 0),
      s: +($('ctl-sat').value || 100) / 100,
      l: +($('ctl-lum').value || 100) / 100
    };
  }

  function renderColorSample() {
    const out = $('color-sample-canvas');
    out.width = IW; out.height = IH;
    const ctx = out.getContext('2d');
    ctx.drawImage(srcCanvas, 0, 0);
    const img = ctx.getImageData(0, 0, IW, IH);
    const d = img.data;

    const { h, s, l } = hslState();
    // Tinte de armonía: color base aplicado como "gel" suave multiplicativo
    const [tr, tg, tb] = hslToRgb(displayHue(baseHue), 0.7, 0.6);
    const kelvin = +($('ctl-kelvin2').value || 5500);
    const wbRef = Engine.kelvinToRGB(5500), wbCur = Engine.kelvinToRGB(kelvin);
    const wr = (wbCur.r / wbRef.r), wg = (wbCur.g / wbRef.g), wb = (wbCur.b / wbRef.b);

    for (let i = 0; i < d.length; i += 4) {
      let r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255;
      // 1) rotación de matiz + saturación + luminosidad (aprox. rápida)
      if (h !== 0 || s !== 1 || l !== 1) {
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
        let hh = 0; const dd = mx - mn;
        const ll = (mx + mn) / 2;
        let ss = dd === 0 ? 0 : dd / (1 - Math.abs(2 * ll - 1));
        if (dd > 0) {
          if (mx === r) hh = 60 * (((g - b) / dd) % 6);
          else if (mx === g) hh = 60 * ((b - r) / dd + 2);
          else hh = 60 * ((r - g) / dd + 4);
        }
        const [nr, ng, nb] = hslToRgb(hh + h, Math.min(1, ss * s), Math.min(1, ll * l));
        r = nr / 255; g = ng / 255; b = nb / 255;
      }
      // 2) balance de blancos Kelvin (reutiliza kelvinToRGB del motor)
      r *= wr / wg; b *= wb / wg;
      // 3) tinte de armonía (mezcla 15 %)
      const mix = 0.15;
      r = r * (1 - mix) + (r * tr / 255) * mix * 2;
      g = g * (1 - mix) + (g * tg / 255) * mix * 2;
      b = b * (1 - mix) + (b * tb / 255) * mix * 2;
      d[i] = Math.min(255, r * 255); d[i + 1] = Math.min(255, g * 255); d[i + 2] = Math.min(255, b * 255);
    }
    ctx.putImageData(img, 0, 0);
  }

  /* ---------- Teal & Orange: antes / después ---------- */
  function renderTealOrange() {
    const out = $('to-canvas');
    out.width = IW; out.height = IH;
    const ctx = out.getContext('2d');
    ctx.drawImage(srcCanvas, 0, 0);
    const img = ctx.getImageData(0, 0, IW, IH);
    const d = img.data;
    const mix = +($('to-mix').value || 100) / 100;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255;
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      // Gradación: sombras → teal, altas luces → naranja (split toning)
      const shadow = Math.pow(1 - lum, 1.5), high = Math.pow(lum, 1.5);
      let nr = r + high * 0.14 - shadow * 0.06;
      let ng = g + high * 0.05 + shadow * 0.02;
      let nb = b - high * 0.10 + shadow * 0.16;
      // Contraste en S suave
      const cts = v => 0.5 + Math.tanh((v - 0.5) * 1.25) * 0.5;
      nr = cts(nr); ng = cts(ng); nb = cts(nb);
      d[i] = (r * (1 - mix) + nr * mix) * 255;
      d[i + 1] = (g * (1 - mix) + ng * mix) * 255;
      d[i + 2] = (b * (1 - mix) + nb * mix) * 255;
    }
    ctx.putImageData(img, 0, 0);
  }

  /* ---------- Inicialización ---------- */
  function init() {
    if (inited) return;
    inited = true;
    paintColorScene();

    // Clic/arrastre en la rueda para elegir matiz base
    const cv = $('wheel-canvas');
    function pickHue(ev) {
      const rect = cv.getBoundingClientRect();
      const x = (ev.touches ? ev.touches[0].clientX : ev.clientX) - rect.left - rect.width / 2;
      const y = (ev.touches ? ev.touches[0].clientY : ev.clientY) - rect.top - rect.height / 2;
      baseHue = ((Math.atan2(y, x) * 180 / Math.PI + 90) % 360 + 360) % 360;
      drawWheel(); renderColorSample();
    }
    cv.addEventListener('pointerdown', e => { pickHue(e); cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => { if (e.buttons) pickHue(e); });

    // Botones de armonía
    document.querySelectorAll('#harmony-buttons button').forEach(b => {
      b.addEventListener('click', () => {
        harmony = b.dataset.h;
        document.querySelectorAll('#harmony-buttons button').forEach(x => x.classList.toggle('active', x === b));
        drawWheel(); renderColorSample();
      });
    });
    // Modo RGB / RYB
    document.querySelectorAll('#wheel-mode button').forEach(b => {
      b.addEventListener('click', () => {
        wheelMode = b.dataset.m;
        document.querySelectorAll('#wheel-mode button').forEach(x => x.classList.toggle('active', x === b));
        drawWheel(); renderColorSample();
      });
    });

    // Sliders HSL + Kelvin
    ['ctl-hue', 'ctl-sat', 'ctl-lum', 'ctl-kelvin2'].forEach(id => {
      $(id).addEventListener('input', () => {
        $('lbl-hue').textContent = $('ctl-hue').value + '°';
        $('lbl-sat').textContent = $('ctl-sat').value + '%';
        $('lbl-lum').textContent = $('ctl-lum').value + '%';
        $('lbl-kelvin2').textContent = $('ctl-kelvin2').value + ' K';
        renderColorSample();
      });
    });

    // Teal & Orange
    $('to-mix').addEventListener('input', renderTealOrange);

    drawWheel();
    renderColorSample();
    renderTealOrange();
  }

  return { init };
})();
window.ColorUI = ColorUI;
