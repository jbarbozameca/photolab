/* ============================================================
   PhotoLab — histogram.js
   Histograma en vivo (RGB + luminancia) a partir del ImageData
   producido por el motor. Reacciona al brillo y al clipping.
   © 2026 Joshuan J. Barboza
   ============================================================ */
'use strict';

const Histogram = (() => {

  // Calcula los 4 histogramas (R, G, B, luminancia) de un ImageData.
  function compute(imageData) {
    const r = new Uint32Array(256), g = new Uint32Array(256),
          b = new Uint32Array(256), l = new Uint32Array(256);
    const d = imageData.data;
    for (let i = 0; i < d.length; i += 4) {
      r[d[i]]++; g[d[i + 1]]++; b[d[i + 2]]++;
      // Luminancia Rec.709
      l[Math.round(0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2])]++;
    }
    return { r, g, b, l };
  }

  // Dibuja el histograma en un canvas destino.
  function draw(canvas, imageData) {
    if (!canvas || !imageData) return;
    const { r, g, b, l } = compute(imageData);
    const W = canvas.width = 512, H = canvas.height = 160;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0a0f10';
    ctx.fillRect(0, 0, W, H);

    // Escala logarítmica suave para que las colas sean visibles
    let max = 1;
    for (let i = 0; i < 256; i++) max = Math.max(max, l[i], r[i], g[i], b[i]);
    const scale = v => H - (Math.log1p(v) / Math.log1p(max)) * (H - 8);

    // Canales RGB semitransparentes en modo aditivo
    ctx.globalCompositeOperation = 'lighter';
    const channels = [
      [r, 'rgba(230,80,70,0.55)'],
      [g, 'rgba(90,200,110,0.55)'],
      [b, 'rgba(80,130,235,0.55)']
    ];
    channels.forEach(([h, color]) => {
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let i = 0; i < 256; i++) ctx.lineTo((i / 255) * W, scale(h[i]));
      ctx.lineTo(W, H); ctx.closePath();
      ctx.fillStyle = color; ctx.fill();
    });
    ctx.globalCompositeOperation = 'source-over';

    // Curva de luminancia en blanco
    ctx.beginPath();
    for (let i = 0; i < 256; i++) {
      const x = (i / 255) * W, y = scale(l[i]);
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.strokeStyle = 'rgba(240,240,240,0.9)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Guías de tercios (sombras / medios / luces)
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1;
    [1 / 3, 2 / 3].forEach(f => {
      ctx.beginPath(); ctx.moveTo(W * f, 0); ctx.lineTo(W * f, H); ctx.stroke();
    });

    // Avisos visuales de recorte en los extremos
    const total = imageData.width * imageData.height;
    if (l[255] / total > 0.005) { ctx.fillStyle = 'rgba(224,82,82,0.9)'; ctx.fillRect(W - 5, 0, 5, H); }
    if (l[0] / total > 0.02) { ctx.fillStyle = 'rgba(53,196,189,0.9)'; ctx.fillRect(0, 0, 5, H); }
  }

  return { compute, draw };
})();
