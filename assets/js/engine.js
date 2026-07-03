/* ============================================================
   PhotoLab — engine.js
   MOTOR COMPARTIDO de imagen: exposición, profundidad de campo,
   desenfoque de movimiento, ruido por ISO y balance de blancos.
   Usado por la Sección 1 (Exposición) y la Sección 4 (Cámaras):
   mover un dial de cámara ejecuta EXACTAMENTE el mismo cálculo
   que mover un slider de exposición.

   Fórmulas (ver README y artículo de Exposición):
     E = (t/t0) · (N0²/N²) · (ISO/ISO0)
     stops = log2(E);  brillo = 2^stops (aplicado en espacio lineal)
     blurPx = k · (f/N) · separaciónSujetoFondo   (k ≈ 0.05)
     longitudMotionBlur ∝ t · velocidadAngularSujeto
     amplitudRuido = base · log2(ISO/100)
     WB: temperatura→RGB con la aproximación de Tanner Helland.
   © 2026 Joshuan J. Barboza — Todos los derechos reservados.
   ============================================================ */
'use strict';

const Engine = (() => {

  /* ---------- 6.1 ESCALAS EXACTAS (no modificar) ---------- */
  const F_FULL = [1.0, 1.4, 2.0, 2.8, 4.0, 5.6, 8.0, 11, 16, 22, 32];
  const F_THIRD = [1.0, 1.1, 1.2, 1.4, 1.6, 1.8, 2.0, 2.2, 2.5, 2.8, 3.2, 3.5,
                   4.0, 4.5, 5.0, 5.6, 6.3, 7.1, 8.0, 9.0, 10, 11, 13, 14, 16, 18, 20, 22];
  // Velocidades de obturación en segundos, con su etiqueta canónica.
  const SHUTTER = [
    { label: '1/8000', v: 1 / 8000 }, { label: '1/4000', v: 1 / 4000 },
    { label: '1/2000', v: 1 / 2000 }, { label: '1/1000', v: 1 / 1000 },
    { label: '1/500', v: 1 / 500 },  { label: '1/250', v: 1 / 250 },
    { label: '1/125', v: 1 / 125 },  { label: '1/60', v: 1 / 60 },
    { label: '1/30', v: 1 / 30 },    { label: '1/15', v: 1 / 15 },
    { label: '1/8', v: 1 / 8 },      { label: '1/4', v: 1 / 4 },
    { label: '1/2', v: 1 / 2 },      { label: '1"', v: 1 },
    { label: '2"', v: 2 },           { label: '4"', v: 4 },
    { label: '8"', v: 8 },           { label: '15"', v: 15 },
    { label: '30"', v: 30 }
  ];
  const ISO_SCALE = [50, 100, 200, 400, 800, 1600, 3200, 6400, 12800, 25600, 51200, 102400];

  /* ---------- 6.2 Exposición de referencia "correcta" ---------- */
  const REF = { N0: 8, t0: 1 / 250, ISO0: 100 };

  /* ---------- Estado central compartido ---------- */
  // Un único objeto de estado: cualquier control (slider o dial de cámara)
  // lo modifica y dispara re-render en todos los visores suscritos.
  const state = {
    N: 8,            // número f actual
    t: 1 / 250,      // tiempo de obturación (s)
    iso: 100,        // sensibilidad ISO
    kelvin: 5500,    // balance de blancos (K); 5500 ≈ neutro
    awb: false,      // AWB activado (neutraliza el tinte)
    focal: 50,       // distancia focal (mm) para DoF
    sep: 5,          // separación sujeto-fondo (unidad relativa 1–10)
    motion: 'estatico', // estático | caminando | corriendo | deporte
    thirds: false,   // escala de apertura en tercios de paso
    evComp: 0        // compensación de exposición (dial de cámara), en EV
  };

  const K_DOF = 0.05;          // constante de calibración visual del blur (6.3)
  const NOISE_BASE = 9;        // amplitud base del ruido (6.5), en niveles 0–255
  // Velocidad angular relativa del sujeto (px de estela por segundo de obturación)
  const MOTION_SPEED = { estatico: 0, caminando: 900, corriendo: 2600, deporte: 7000 };

  const listeners = [];        // callbacks de re-render (canvas suscritos)

  /* ---------- Utilidades de escala ---------- */
  function apertureScale() { return state.thirds ? F_THIRD : F_FULL; }
  function shutterLabel(t) {
    const s = SHUTTER.find(x => Math.abs(x.v - t) / x.v < 0.01);
    return s ? s.label : (t >= 1 ? t + '"' : '1/' + Math.round(1 / t));
  }
  function nearestIndex(arr, v, key) {
    let best = 0, bd = Infinity;
    arr.forEach((x, i) => {
      const val = key ? x[key] : x;
      const d = Math.abs(Math.log2(val / v));
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  }

  /* ---------- 6.2 Cálculo de exposición (físicamente correcto) ---------- */
  function computeStops(N, t, iso) {
    const E = (t / REF.t0) * ((REF.N0 * REF.N0) / (N * N)) * (iso / REF.ISO0);
    return Math.log2(E);
  }
  function currentStops() {
    return computeStops(state.N, state.t, state.iso) + state.evComp;
  }

  /* ---------- Conversión sRGB <-> lineal con LUTs (rendimiento) ---------- */
  const LUT_S2L = new Float32Array(256);       // sRGB (0–255) -> lineal (0–1)
  for (let i = 0; i < 256; i++) {
    const c = i / 255;
    LUT_S2L[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }
  const L2S_N = 4096;                           // lineal (0–1) -> sRGB (0–255)
  const LUT_L2S = new Uint8ClampedArray(L2S_N + 1);
  for (let i = 0; i <= L2S_N; i++) {
    const l = i / L2S_N;
    const s = l <= 0.0031308 ? l * 12.92 : 1.055 * Math.pow(l, 1 / 2.4) - 0.055;
    LUT_L2S[i] = Math.round(s * 255);
  }
  function lin2srgb(l) {
    if (l <= 0) return 0;
    if (l >= 1) return 255;
    return LUT_L2S[(l * L2S_N) | 0];
  }

  /* ---------- 6.6 Temperatura de color -> RGB (Tanner Helland) ---------- */
  // Aproximación estándar publicada por Tanner Helland (dominio público
  // en la práctica; ampliamente reimplementada). Entrada en Kelvin.
  function kelvinToRGB(k) {
    const temp = Math.max(1000, Math.min(40000, k)) / 100;
    let r, g, b;
    if (temp <= 66) {
      r = 255;
      g = 99.4708025861 * Math.log(temp) - 161.1195681661;
      b = temp <= 19 ? 0 : 138.5177312231 * Math.log(temp - 10) - 305.0447927307;
    } else {
      r = 329.698727446 * Math.pow(temp - 60, -0.1332047592);
      g = 288.1221695283 * Math.pow(temp - 60, -0.0755148492);
      b = 255;
    }
    const cl = v => Math.max(0, Math.min(255, v));
    return { r: cl(r), g: cl(g), b: cl(b) };
  }

  // Multiplicadores de WB normalizados para que 5500 K sea ≈ neutro.
  function wbMultipliers(kelvin) {
    if (state.awb) return { r: 1, g: 1, b: 1 };
    const ref = kelvinToRGB(5500);
    const cur = kelvinToRGB(kelvin);
    // Simula el "render" de la escena bajo esa luz SIN corregirla:
    // luz cálida (K bajo) => imagen ámbar; luz fría (K alto) => imagen azul.
    const m = { r: cur.r / ref.r, g: cur.g / ref.g, b: cur.b / ref.b };
    const norm = m.g;  // ancla el verde para conservar la luminancia
    return { r: m.r / norm, g: 1, b: m.b / norm };
  }

  /* ---------- Escena base procedural (dos capas: fondo + sujeto) ----------
     Escena inspirada en la costa norte del Perú (Huanchaco): cielo, mar,
     muelle y pescador con caballito de totora como SUJETO en capa aparte,
     lo que permite desenfocar SOLO el fondo (DoF) y "mover" solo el
     sujeto (motion blur). Si existe assets/img/samples/base_escena.jpg
     se usará como fondo real. */
  const W = 960, H = 640;
  const bgCanvas = document.createElement('canvas');
  const fgCanvas = document.createElement('canvas');
  bgCanvas.width = fgCanvas.width = W;
  bgCanvas.height = fgCanvas.height = H;
  let userPhoto = null; // foto real opcional del usuario

  function paintBackground() {
    const c = bgCanvas.getContext('2d');
    if (userPhoto) {
      // Cubrir el lienzo con la foto del usuario (object-fit: cover)
      const s = Math.max(W / userPhoto.width, H / userPhoto.height);
      const w = userPhoto.width * s, h = userPhoto.height * s;
      c.drawImage(userPhoto, (W - w) / 2, (H - h) / 2, w, h);
      return;
    }
    // Cielo de media tarde (gradiente neutro de rango medio, bien expuesto)
    const sky = c.createLinearGradient(0, 0, 0, H * 0.62);
    sky.addColorStop(0, '#7fa8bc');
    sky.addColorStop(0.55, '#c9c2ae');
    sky.addColorStop(1, '#e0be93');
    c.fillStyle = sky;
    c.fillRect(0, 0, W, H * 0.62);
    // Sol bajo
    c.fillStyle = '#f2e2c4';
    c.beginPath(); c.arc(W * 0.72, H * 0.30, 46, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(242,226,196,0.35)';
    c.beginPath(); c.arc(W * 0.72, H * 0.30, 78, 0, Math.PI * 2); c.fill();
    // Mar
    const sea = c.createLinearGradient(0, H * 0.62, 0, H);
    sea.addColorStop(0, '#4d7d85');
    sea.addColorStop(1, '#27454e');
    c.fillStyle = sea;
    c.fillRect(0, H * 0.62, W, H * 0.38);
    // Brillo del sol sobre el agua
    c.fillStyle = 'rgba(240,220,180,0.25)';
    for (let i = 0; i < 26; i++) {
      const y = H * 0.63 + i * 8;
      const w = 90 - i * 2.6;
      c.fillRect(W * 0.72 - w / 2 + (Math.sin(i * 2.7) * 12), y, w, 3);
    }
    // Muelle de Huanchaco al fondo (silueta)
    c.fillStyle = '#2c3b40';
    c.fillRect(0, H * 0.585, W * 0.48, 10);
    for (let x = 24; x < W * 0.48; x += 46) c.fillRect(x, H * 0.585, 6, 44);
    // Cerros lejanos
    c.fillStyle = 'rgba(70,90,95,0.55)';
    c.beginPath();
    c.moveTo(W * 0.55, H * 0.62);
    c.quadraticCurveTo(W * 0.75, H * 0.52, W, H * 0.60);
    c.lineTo(W, H * 0.62); c.closePath(); c.fill();
    // Gaviotas
    c.strokeStyle = '#3a4a50'; c.lineWidth = 2.5;
    [[0.2, 0.18], [0.26, 0.22], [0.6, 0.14]].forEach(([fx, fy]) => {
      const x = W * fx, y = H * fy;
      c.beginPath();
      c.arc(x - 7, y, 7, Math.PI * 1.1, Math.PI * 1.9);
      c.arc(x + 7, y, 7, Math.PI * 1.1, Math.PI * 1.9);
      c.stroke();
    });
  }

  function paintSubject() {
    const c = fgCanvas.getContext('2d');
    c.clearRect(0, 0, W, H);
    // Pescador con caballito de totora (silueta original, primer plano)
    const bx = W * 0.30, by = H * 0.80;
    c.fillStyle = '#1d2426';
    // Caballito de totora (proa curvada hacia arriba)
    c.beginPath();
    c.moveTo(bx - 150, by);
    c.quadraticCurveTo(bx, by + 42, bx + 150, by);
    c.quadraticCurveTo(bx + 205, by - 30, bx + 215, by - 92);
    c.quadraticCurveTo(bx + 188, by - 34, bx + 140, by - 16);
    c.lineTo(bx - 140, by - 16);
    c.quadraticCurveTo(bx - 160, by - 10, bx - 150, by);
    c.closePath(); c.fill();
    // Pescador sentado con remo
    c.beginPath(); c.arc(bx - 20, by - 92, 15, 0, Math.PI * 2); c.fill(); // cabeza
    c.beginPath(); // torso
    c.moveTo(bx - 34, by - 80);
    c.quadraticCurveTo(bx - 20, by - 88, bx - 6, by - 80);
    c.lineTo(bx + 2, by - 22); c.lineTo(bx - 44, by - 22);
    c.closePath(); c.fill();
    c.strokeStyle = '#1d2426'; c.lineWidth = 7; c.lineCap = 'round';
    c.beginPath(); c.moveTo(bx - 10, by - 70); c.lineTo(bx + 62, by - 116); c.stroke(); // brazo+remo
    c.lineWidth = 5;
    c.beginPath(); c.moveTo(bx + 62, by - 116); c.lineTo(bx + 96, by - 150); c.stroke();
    c.fillStyle = '#1d2426';
    c.beginPath(); c.ellipse(bx + 100, by - 156, 8, 16, -0.7, 0, Math.PI * 2); c.fill(); // pala del remo
  }

  paintBackground();
  paintSubject();

  // Carga opcional de la foto real de Joshuan como fondo del motor.
  (function tryLoadUserPhoto() {
    const img = new Image();
    img.onload = () => { userPhoto = img; paintBackground(); notify(); };
    img.onerror = () => { /* sin foto: se mantiene la escena procedural */ };
    img.src = 'assets/img/samples/base_escena.jpg';
  })();

  /* ---------- Ruido precomputado (evita parpadeo entre renders) ---------- */
  const NPX = W * H;
  const noiseL = new Float32Array(NPX);   // ruido de luminancia
  const noiseCr = new Float32Array(NPX);  // ruido de croma (R-B)
  (function seedNoise() {
    // PRNG determinista (mulberry32) para un patrón de grano estable
    let s = 20260703;
    const rnd = () => {
      s |= 0; s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    for (let i = 0; i < NPX; i++) {
      noiseL[i] = (rnd() + rnd() - 1);      // ~triangular, media 0
      noiseCr[i] = (rnd() + rnd() - 1);
    }
  })();

  /* ---------- Render principal ---------- */
  const work = document.createElement('canvas');
  work.width = W; work.height = H;

  function render(targetCanvas) {
    const stops = currentStops();
    const mult = Math.pow(2, stops);              // brightnessMultiplier = 2^stops
    const wb = wbMultipliers(state.kelvin);

    const ctx = work.getContext('2d');
    ctx.clearRect(0, 0, W, H);

    // 6.3 — Profundidad de campo: blur SOLO en la capa de fondo.
    // blurPx = k · (f/N) · separación   (a menor N, mayor desenfoque)
    const blurPx = Math.min(28, K_DOF * (state.focal / state.N) * state.sep);
    ctx.filter = blurPx > 0.3 ? `blur(${blurPx.toFixed(1)}px)` : 'none';
    ctx.drawImage(bgCanvas, 0, 0);
    ctx.filter = 'none';

    // 6.4 — Motion blur del sujeto: estela ∝ t · velocidadAngular.
    const speed = MOTION_SPEED[state.motion] || 0;
    const trail = Math.min(120, state.t * speed);  // longitud de la estela (px)
    if (trail < 1.5) {
      ctx.drawImage(fgCanvas, 0, 0);
    } else {
      // Estela direccional horizontal: copias desplazadas con alfa decreciente
      const steps = Math.min(24, Math.max(6, Math.round(trail / 4)));
      for (let i = 0; i < steps; i++) {
        const frac = i / (steps - 1);
        ctx.globalAlpha = (1 - frac) * (1.6 / steps) + (i === steps - 1 ? 0.35 : 0);
        ctx.drawImage(fgCanvas, -trail * frac, 0);
      }
      ctx.globalAlpha = 1;
    }

    // Paso por píxel: exposición en espacio lineal + WB + ruido + clipping.
    const img = ctx.getImageData(0, 0, W, H);
    const d = img.data;
    // 6.5 — amplitudRuido = base · log2(ISO/100); ISO≤100 => limpio.
    const nAmp = state.iso > 100 ? NOISE_BASE * Math.log2(state.iso / 100) : 0;
    const nLin = nAmp / 255;                     // amplitud en espacio 0–1
    const chromaAmp = state.iso >= 1600 ? nLin * 0.7 : nLin * 0.25;
    let clipHi = 0, clipLo = 0;
    for (let p = 0, px = 0; p < d.length; p += 4, px++) {
      let r = LUT_S2L[d[p]] * mult * wb.r;
      let g = LUT_S2L[d[p + 1]] * mult * wb.g;
      let b = LUT_S2L[d[p + 2]] * mult * wb.b;
      if (nLin > 0) {
        const nl = noiseL[px] * nLin;            // luminancia (mismo en RGB)
        const nc = noiseCr[px] * chromaAmp;      // croma (opuesto R/B)
        r += nl + nc; g += nl; b += nl - nc;
      }
      // Recorte real: >1 => blanco (255); <0 => negro.
      if (r >= 1 && g >= 1 && b >= 1) clipHi++;
      if (r <= 0.004 && g <= 0.004 && b <= 0.004) clipLo++;
      d[p] = lin2srgb(r); d[p + 1] = lin2srgb(g); d[p + 2] = lin2srgb(b);
    }
    ctx.putImageData(img, 0, 0);

    // Copia al canvas visible (escalado por CSS)
    if (targetCanvas) {
      targetCanvas.width = W; targetCanvas.height = H;
      targetCanvas.getContext('2d').drawImage(work, 0, 0);
    }
    return {
      stops,
      blurPx,
      trail,
      imageData: img,
      clipHiPct: (clipHi / NPX) * 100,
      clipLoPct: (clipLo / NPX) * 100
    };
  }

  /* ---------- 6.7 Exposiciones equivalentes (reciprocidad) ---------- */
  // Devuelve combinaciones (N, t, ISO) con los MISMOS stops que el ajuste
  // actual, recorriendo la escala de aperturas de paso completo.
  function equivalents() {
    const target = computeStops(state.N, state.t, state.iso);
    const out = [];
    F_FULL.forEach(N => {
      // t que mantiene la exposición con el ISO actual:
      // stops = log2((t/t0)·(N0²/N²)·(ISO/ISO0))  =>  despejar t
      const t = REF.t0 * Math.pow(2, target) * (N * N) / (REF.N0 * REF.N0) * (REF.ISO0 / state.iso);
      // Ajustar al valor de escala más próximo y verificar desviación
      const idx = nearestIndex(SHUTTER, t, 'v');
      const snapped = SHUTTER[idx];
      const err = Math.abs(computeStops(N, snapped.v, state.iso) - target);
      if (err < 0.2) {
        out.push({
          N, t: snapped.v, tLabel: snapped.label, iso: state.iso,
          dof: N <= 2.8 ? 'shallow' : N >= 11 ? 'deep' : 'medium',
          motion: snapped.v <= 1 / 500 ? 'frozen' : snapped.v >= 1 / 30 ? 'blurred' : 'medium'
        });
      }
    });
    return out;
  }

  /* ---------- Suscripción / notificación ---------- */
  function onChange(fn) { listeners.push(fn); }
  function notify() { listeners.forEach(fn => fn(state)); }
  function set(patch) { Object.assign(state, patch); notify(); }

  /* ---------- API pública ---------- */
  return {
    F_FULL, F_THIRD, SHUTTER, ISO_SCALE, REF,
    state, set, onChange, notify,
    computeStops, currentStops, equivalents,
    kelvinToRGB, wbMultipliers,
    apertureScale, shutterLabel, nearestIndex,
    render, W, H
  };
})();
