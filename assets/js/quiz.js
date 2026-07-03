/* ============================================================
   PhotoLab — quiz.js  (Sección Retos gamificados)
   · Retos por escenario: el usuario ajusta el triángulo y el
     sistema evalúa exposición Y decisiones estéticas, explicando
     el porqué (usa las mismas fórmulas del motor).
   · Quiz teórico con puntuación y feedback.
   · Progreso y logros en memoria de sesión (sin storage).
   © 2026 Joshuan J. Barboza
   ============================================================ */
'use strict';

const QuizUI = (() => {
  let inited = false;
  const $ = id => document.getElementById(id);

  /* ---------- Escenarios ----------
     sceneEV: cuánta luz tiene la escena respecto a la referencia
     (p. ej., atardecer = −3 EV). La exposición del usuario debe
     compensarla: stops_usuario + sceneEV ≈ 0.
     checks: restricciones estéticas con su explicación i18n. */
  const SCENARIOS = [
    {
      id: 'bird', sceneEV: -2,
      title: { es: 'Congela un ave al atardecer', en: 'Freeze a bird at sunset' },
      desc: {
        es: 'Un pelícano pasa volando frente al muelle de Huanchaco al atardecer (poca luz). Congela el movimiento con una exposición correcta.',
        en: 'A pelican flies past the Huanchaco pier at sunset (low light). Freeze the motion with a correct exposure.'
      },
      checks: [
        { ok: s => s.t <= 1 / 1000, key: 'q.needFast', good: 'q.goodFast' },
        { ok: s => s.N <= 5.6, key: 'q.needWideLow', good: 'q.goodWide' }
      ]
    },
    {
      id: 'waterfall', sceneEV: +2,
      title: { es: 'Efecto seda en una cascada al mediodía', en: 'Silky waterfall at noon' },
      desc: {
        es: 'Quieres agua sedosa a plena luz del día. Necesitas obturación larga sin sobreexponer (en la práctica usarías también filtro ND).',
        en: 'You want silky water in bright daylight. You need a long shutter without overexposing (in practice you would also use an ND filter).'
      },
      checks: [
        { ok: s => s.t >= 1 / 8, key: 'q.needSlow', good: 'q.goodSlow' },
        { ok: s => s.iso <= 100, key: 'q.needLowISO', good: 'q.goodLowISO' },
        { ok: s => s.N >= 16, key: 'q.needNarrow', good: 'q.goodNarrow' }
      ]
    },
    {
      id: 'portrait', sceneEV: -3,
      title: { es: 'Retrato con fondo desenfocado en interior', en: 'Indoor portrait with blurred background' },
      desc: {
        es: 'Retrato en un café con luz de ventana. Busca bokeh (fondo desenfocado) y una exposición limpia sin trepidación.',
        en: 'Portrait in a café with window light. Aim for bokeh (blurred background) and a clean, shake-free exposure.'
      },
      checks: [
        { ok: s => s.N <= 2.8, key: 'q.needBokeh', good: 'q.goodBokeh' },
        { ok: s => s.t <= 1 / 60, key: 'q.needHandhold', good: 'q.goodHandhold' },
        { ok: s => s.iso <= 6400, key: 'q.needModISO', good: 'q.goodModISO' }
      ]
    },
    {
      id: 'street', sceneEV: 0,
      title: { es: 'Calle a plena luz: zona enfocada amplia', en: 'Street in daylight: deep zone of focus' },
      desc: {
        es: 'Fotografía de calle tipo momento decisivo: quieres profundidad de campo amplia (enfoque zonal) y velocidad suficiente para gente caminando.',
        en: 'Decisive-moment street photography: you want deep depth of field (zone focusing) and enough speed for walking people.'
      },
      checks: [
        { ok: s => s.N >= 8, key: 'q.needZone', good: 'q.goodZone' },
        { ok: s => s.t <= 1 / 250, key: 'q.needWalk', good: 'q.goodWalk' }
      ]
    },
    {
      id: 'astro', sceneEV: -14,
      title: { es: 'Vía Láctea cerca de Trujillo', en: 'Milky Way near Trujillo' },
      desc: {
        es: 'Cielo oscuro en el desierto costero. Capta la Vía Láctea evitando trazas de estrellas (t ≤ 30 s con gran angular) — el brillo objetivo aquí admite hasta −1 EV.',
        en: 'Dark sky in the coastal desert. Capture the Milky Way avoiding star trails (t ≤ 30 s with a wide lens) — target brightness here allows down to −1 EV.'
      },
      tolerance: 1.4,
      checks: [
        { ok: s => s.t >= 8 && s.t <= 30, key: 'q.needAstroT', good: 'q.goodAstroT' },
        { ok: s => s.N <= 2.8, key: 'q.needAstroN', good: 'q.goodAstroN' },
        { ok: s => s.iso >= 1600, key: 'q.needAstroISO', good: 'q.goodAstroISO' }
      ]
    }
  ];

  /* ---------- Quiz teórico (bilingüe) ---------- */
  const QUESTIONS = [
    {
      q: { es: '¿Qué combinación deja pasar MÁS luz?', en: 'Which combination lets in MORE light?' },
      opts: [
        { es: 'f/2.8 · 1/250 · ISO 100', en: 'f/2.8 · 1/250 · ISO 100', ok: true },
        { es: 'f/5.6 · 1/250 · ISO 100', en: 'f/5.6 · 1/250 · ISO 100' },
        { es: 'f/2.8 · 1/1000 · ISO 100', en: 'f/2.8 · 1/1000 · ISO 100' }
      ],
      why: { es: 'f/2.8 abre 2 stops más que f/5.6 y 1/250 es 2 stops más lento que 1/1000. El ISO no "deja pasar" luz: amplifica la señal.', en: 'f/2.8 is 2 stops wider than f/5.6 and 1/250 is 2 stops slower than 1/1000. ISO does not admit light: it amplifies the signal.' }
    },
    {
      q: { es: 'Subir el ISO de 400 a 1600 son…', en: 'Raising ISO from 400 to 1600 equals…' },
      opts: [
        { es: '2 stops más de brillo', en: '2 stops brighter', ok: true },
        { es: '4 stops más de brillo', en: '4 stops brighter' },
        { es: '1 stop más de brillo', en: '1 stop brighter' }
      ],
      why: { es: '400→800 es 1 stop; 800→1600, otro. Cada duplicación del ISO equivale a +1 EV.', en: '400→800 is 1 stop; 800→1600 another. Each ISO doubling equals +1 EV.' }
    },
    {
      q: { es: 'Para MÁS profundidad de campo…', en: 'For MORE depth of field…' },
      opts: [
        { es: 'Cierra el diafragma (N mayor: f/11, f/16)', en: 'Stop down (higher N: f/11, f/16)', ok: true },
        { es: 'Abre el diafragma (f/1.4)', en: 'Open up (f/1.4)' },
        { es: 'Usa una focal más larga', en: 'Use a longer focal length' }
      ],
      why: { es: 'La DoF crece al cerrar el diafragma, al alejarse del sujeto y con focales cortas. f/1.4 y los teleobjetivos la reducen.', en: 'DoF grows when stopping down, moving farther away, and with short focal lengths. f/1.4 and telephotos reduce it.' }
    },
    {
      q: { es: 'El histograma pegado a la derecha con un pico en 255 indica…', en: 'A histogram slammed right with a spike at 255 indicates…' },
      opts: [
        { es: 'Altas luces recortadas (información perdida)', en: 'Clipped highlights (lost information)', ok: true },
        { es: 'Sombras empastadas', en: 'Crushed shadows' },
        { es: 'Exposición perfecta', en: 'Perfect exposure' }
      ],
      why: { es: 'Un pico en el extremo derecho significa píxeles saturados en blanco puro: no se recuperan ni en RAW.', en: 'A spike at the far right means pixels saturated at pure white: unrecoverable even in RAW.' }
    },
    {
      q: { es: '¿Qué velocidad sugiere "congelar" deporte rápido?', en: 'Which speed suggests "freezing" fast sports?' },
      opts: [
        { es: '1/1000 o más rápida', en: '1/1000 or faster', ok: true },
        { es: '1/60', en: '1/60' },
        { es: '1/8', en: '1/8' }
      ],
      why: { es: 'Regla práctica: 1/500 congela movimiento moderado; deporte veloz suele exigir 1/1000–1/4000. 1/30 revela movimiento.', en: 'Rule of thumb: 1/500 freezes moderate motion; fast sports usually need 1/1000–1/4000. 1/30 reveals motion.' }
    },
    {
      q: { es: 'La luz de tungsteno (~3200 K) sin corregir se ve…', en: 'Uncorrected tungsten light (~3200 K) looks…' },
      opts: [
        { es: 'Cálida / ámbar', en: 'Warm / amber', ok: true },
        { es: 'Azulada', en: 'Bluish' },
        { es: 'Verdosa', en: 'Greenish' }
      ],
      why: { es: 'Temperaturas bajas de color emiten más rojo: la escena queda ámbar salvo que el WB la compense.', en: 'Low color temperatures emit more red: the scene turns amber unless WB compensates.' }
    },
    {
      q: { es: '¿Cuál es la armonía de "Teal & Orange"?', en: 'Which harmony is "Teal & Orange"?' },
      opts: [
        { es: 'Complementaria', en: 'Complementary', ok: true },
        { es: 'Análoga', en: 'Analogous' },
        { es: 'Monocromática', en: 'Monochromatic' }
      ],
      why: { es: 'Teal (cian-verdoso) y naranja están opuestos en la rueda: máximo contraste cromático, y el naranja coincide con los tonos de piel.', en: 'Teal and orange sit opposite on the wheel: maximum chromatic contrast, and orange matches skin tones.' }
    },
    {
      q: { es: 'La hiperfocal es…', en: 'Hyperfocal distance is…' },
      opts: [
        { es: 'La distancia de enfoque que maximiza la zona nítida hasta infinito', en: 'The focus distance that maximizes sharpness out to infinity', ok: true },
        { es: 'La distancia mínima de enfoque del objetivo', en: 'The lens minimum focus distance' },
        { es: 'El punto donde el AF es más rápido', en: 'The point where AF is fastest' }
      ],
      why: { es: 'Enfocando a la hiperfocal, la nitidez aceptable va desde la mitad de esa distancia hasta el infinito. Clave en paisaje y zone focusing.', en: 'Focusing at the hyperfocal, acceptable sharpness spans from half that distance to infinity. Key for landscape and zone focusing.' }
    },
    {
      q: { es: 'En la "regla de los impares"…', en: 'In the "rule of odds"…' },
      opts: [
        { es: 'Un número impar de sujetos resulta más dinámico y natural', en: 'An odd number of subjects feels more dynamic and natural', ok: true },
        { es: 'Solo se puede fotografiar de noche', en: 'You can only shoot at night' },
        { es: 'Las líneas deben ser siempre diagonales', en: 'Lines must always be diagonal' }
      ],
      why: { es: 'Los grupos impares (3, 5…) evitan la simetría estática de los pares y guían el ojo por el encuadre.', en: 'Odd groups (3, 5…) avoid the static symmetry of even numbers and guide the eye through the frame.' }
    },
    {
      q: { es: 'RAW frente a JPEG…', en: 'RAW versus JPEG…' },
      opts: [
        { es: 'Guarda más profundidad de bits y tolera mejor la edición', en: 'Stores more bit depth and tolerates editing better', ok: true },
        { es: 'Pesa menos y ya viene procesado', en: 'Is lighter and comes processed' },
        { es: 'Solo sirve para vídeo', en: 'Is only for video' }
      ],
      why: { es: 'El RAW conserva 12–14 bits por canal y el WB sin "hornear": permite recuperar luces/sombras. El JPEG comprime a 8 bits con el procesado fijado.', en: 'RAW keeps 12–14 bits per channel and unbaked WB: it allows highlight/shadow recovery. JPEG compresses to 8 bits with processing baked in.' }
    }
  ];

  /* ---------- Estado de progreso (memoria de sesión) ---------- */
  const progress = { scenarios: {}, quizScore: 0, quizDone: 0 };

  function updateProgress() {
    const total = SCENARIOS.length + QUESTIONS.length;
    const done = Object.keys(progress.scenarios).length + progress.quizDone;
    $('progress-inner').style.width = Math.round(done / total * 100) + '%';
    $('progress-label').textContent =
      `${done}/${total} · ${I18N.t('q.score')}: ${progress.quizScore + Object.values(progress.scenarios).filter(Boolean).length}`;
    // Logros sencillos
    const badges = [];
    if (Object.values(progress.scenarios).filter(Boolean).length >= 3) badges.push(I18N.t('q.badgeScenarios'));
    if (progress.quizScore >= 8) badges.push(I18N.t('q.badgeQuiz'));
    if (done === total) badges.push(I18N.t('q.badgeAll'));
    $('badges').innerHTML = badges.map(b => `<span class="badge">${b}</span>`).join('');
  }

  /* ---------- Render de escenarios ---------- */
  function renderScenarios() {
    const wrap = $('quiz-scenarios');
    wrap.innerHTML = '';
    SCENARIOS.forEach(sc => {
      const card = document.createElement('div');
      card.className = 'challenge-card';
      const fOpts = Engine.F_FULL.map(v => `<option value="${v}">f/${v}</option>`).join('');
      const tOpts = Engine.SHUTTER.map((s, i) => `<option value="${i}">${s.label}</option>`).join('');
      const iOpts = Engine.ISO_SCALE.map(v => `<option value="${v}">ISO ${v}</option>`).join('');
      card.innerHTML = `
        <h4>${I18N.pick(sc.title)}</h4>
        <p class="muted">${I18N.pick(sc.desc)}</p>
        <div class="btn-group" role="group">
          <select aria-label="${I18N.t('ui.aperture')}" class="sc-N">${fOpts}</select>
          <select aria-label="${I18N.t('ui.shutter')}" class="sc-t">${tOpts}</select>
          <select aria-label="ISO" class="sc-iso">${iOpts}</select>
          <button class="btn orange sc-eval">${I18N.t('q.evaluate')}</button>
        </div>
        <div class="feedback" role="status"></div>`;
      // Valores iniciales neutros
      card.querySelector('.sc-N').value = 8;
      card.querySelector('.sc-t').value = Engine.nearestIndex(Engine.SHUTTER, 1 / 250, 'v');
      card.querySelector('.sc-iso').value = 100;

      card.querySelector('.sc-eval').addEventListener('click', () => {
        const s = {
          N: +card.querySelector('.sc-N').value,
          t: Engine.SHUTTER[+card.querySelector('.sc-t').value].v,
          iso: +card.querySelector('.sc-iso').value
        };
        // Brillo final = exposición elegida + luz de la escena
        const ev = Engine.computeStops(s.N, s.t, s.iso) + sc.sceneEV;
        const tol = sc.tolerance || 0.7;
        const expoOK = Math.abs(ev) <= tol;
        const results = sc.checks.map(c => ({ pass: c.ok(s), c }));
        const allOK = expoOK && results.every(r => r.pass);

        const fb = card.querySelector('.feedback');
        const lines = [];
        lines.push(expoOK
          ? `✔ ${I18N.t('q.expoOK')} (${ev >= 0 ? '+' : ''}${ev.toFixed(1)} EV)`
          : `✘ ${I18N.t(ev > 0 ? 'q.tooBright' : 'q.tooDark')} (${ev >= 0 ? '+' : ''}${ev.toFixed(1)} EV)`);
        results.forEach(r =>
          lines.push((r.pass ? '✔ ' + I18N.t(r.c.good) : '✘ ' + I18N.t(r.c.key))));
        fb.className = 'feedback ' + (allOK ? 'ok' : expoOK ? 'partial' : 'bad');
        fb.innerHTML = (allOK ? `<strong>${I18N.t('q.success')}</strong><br>` : '') + lines.join('<br>');

        if (allOK) progress.scenarios[sc.id] = true;
        else if (!(sc.id in progress.scenarios)) progress.scenarios[sc.id] = false;
        updateProgress();
      });
      wrap.appendChild(card);
    });
  }

  /* ---------- Render del quiz teórico ---------- */
  let qIndex = 0;
  const answered = new Set();

  function renderQuestion() {
    const wrap = $('quiz-theory');
    if (qIndex >= QUESTIONS.length) {
      wrap.innerHTML = `<p><strong>${I18N.t('q.finished')}</strong> ${progress.quizScore}/${QUESTIONS.length}</p>
        <button class="btn" id="quiz-restart">${I18N.t('q.restart')}</button>`;
      $('quiz-restart').addEventListener('click', () => {
        qIndex = 0; answered.clear();
        progress.quizScore = 0; progress.quizDone = 0;
        renderQuestion(); updateProgress();
      });
      return;
    }
    const q = QUESTIONS[qIndex];
    // Barajar opciones de forma estable por índice
    const opts = q.opts.map((o, i) => ({ ...o, i })).sort((a, b) => ((a.i + qIndex) % 3) - ((b.i + qIndex) % 3));
    wrap.innerHTML = `
      <p><strong>${qIndex + 1}/${QUESTIONS.length}</strong> · ${I18N.pick(q.q)}</p>
      ${opts.map(o => `<button class="quiz-option" data-ok="${o.ok ? 1 : 0}">${I18N.pick(o)}</button>`).join('')}
      <div class="feedback" role="status"></div>`;
    wrap.querySelectorAll('.quiz-option').forEach(btn => {
      btn.addEventListener('click', () => {
        if (answered.has(qIndex)) return;
        answered.add(qIndex);
        const ok = btn.dataset.ok === '1';
        btn.classList.add(ok ? 'correct' : 'wrong');
        wrap.querySelectorAll('.quiz-option').forEach(b => {
          if (b.dataset.ok === '1') b.classList.add('correct');
          b.disabled = true;
        });
        const fb = wrap.querySelector('.feedback');
        fb.className = 'feedback ' + (ok ? 'ok' : 'bad');
        fb.innerHTML = `${ok ? '✔' : '✘'} ${I18N.pick(q.why)}
          <br><button class="btn secondary mt-1" id="quiz-next">${I18N.t('q.next')}</button>`;
        if (ok) progress.quizScore++;
        progress.quizDone++;
        updateProgress();
        document.getElementById('quiz-next').addEventListener('click', () => {
          qIndex++; renderQuestion();
        });
      });
    });
  }

  function init() {
    if (inited) return;
    inited = true;
    renderScenarios();
    renderQuestion();
    updateProgress();
    I18N.onReady(() => {
      if (!inited) return;
      renderScenarios();
      if (!answered.has(qIndex)) renderQuestion();
      updateProgress();
    });
  }

  return { init };
})();
window.QuizUI = QuizUI;
