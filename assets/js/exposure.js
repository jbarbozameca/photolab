/* ============================================================
   PhotoLab — exposure.js  (Sección 1: Exposición interactiva)
   Sliders de Apertura / Obturación / ISO con las escalas exactas,
   vista previa en vivo, histograma, indicador EV, avisos de
   recorte, WB en Kelvin, DoF, motion blur y modo de
   "exposiciones equivalentes".
   © 2026 Joshuan J. Barboza
   ============================================================ */
'use strict';

const ExposureUI = (() => {
  let canvas, histoCanvas, inited = false;

  const $ = id => document.getElementById(id);

  /* ---------- Sliders basados en índice de escala ---------- */
  function setupApertureSlider() {
    const scale = Engine.apertureScale();
    const s = $('ctl-aperture');
    s.min = 0; s.max = scale.length - 1; s.step = 1;
    // Mantener el valor actual al cambiar de escala completa/tercios
    s.value = Engine.nearestIndex(scale, Engine.state.N);
    Engine.state.N = scale[s.value];
  }

  function labelFor(id, text) { $(id).textContent = text; }

  function updateLabels() {
    const st = Engine.state;
    labelFor('lbl-aperture', 'f/' + st.N);
    labelFor('lbl-shutter', Engine.shutterLabel(st.t));
    labelFor('lbl-iso', 'ISO ' + st.iso);
    labelFor('lbl-kelvin', st.awb ? 'AWB' : st.kelvin + ' K');
    labelFor('lbl-focal', st.focal + ' mm');
    labelFor('lbl-sep', st.sep);
  }

  /* ---------- Render + indicadores ---------- */
  function refresh() {
    if (!inited) return;
    const stats = Engine.render(canvas);
    Histogram.draw(histoCanvas, stats.imageData);
    updateLabels();

    // Indicador EV (+X.X / −X.X) y estado "exposición correcta"
    const ev = stats.stops;
    const evEl = $('ev-indicator');
    if (Math.abs(ev) < 0.17) {
      evEl.textContent = '±0.0 EV — ' + I18N.t('expo.correct');
      evEl.className = 'ev-display ev-ok';
    } else {
      evEl.textContent = (ev > 0 ? '+' : '−') + Math.abs(ev).toFixed(1) + ' EV';
      evEl.className = 'ev-display ' + (ev > 0 ? 'ev-over' : 'ev-under');
    }

    // Avisos de recorte real
    $('warn-hi').classList.toggle('visible', stats.clipHiPct > 0.5);
    $('warn-lo').classList.toggle('visible', stats.clipLoPct > 2);

    // Texto contextual: explica el efecto estético del ajuste actual
    const st = Engine.state;
    const tips = [];
    tips.push(st.N <= 2.8 ? I18N.t('expo.tipWideAperture')
            : st.N >= 11 ? I18N.t('expo.tipNarrowAperture')
            : I18N.t('expo.tipMidAperture'));
    tips.push(st.t <= 1 / 500 ? I18N.t('expo.tipFastShutter')
            : st.t >= 1 / 30 ? I18N.t('expo.tipSlowShutter')
            : I18N.t('expo.tipMidShutter'));
    if (st.iso >= 3200) tips.push(I18N.t('expo.tipHighISO'));
    $('expo-context').textContent = tips.join(' · ');
  }

  /* ---------- Modo exposiciones equivalentes ---------- */
  function renderEquivalents() {
    const panel = $('equiv-panel');
    const combos = Engine.equivalents();
    const dofTxt = { shallow: I18N.t('expo.dofShallow'), medium: I18N.t('expo.dofMedium'), deep: I18N.t('expo.dofDeep') };
    const moTxt = { frozen: I18N.t('expo.moFrozen'), medium: I18N.t('expo.moMedium'), blurred: I18N.t('expo.moBlurred') };
    panel.innerHTML = `
      <p class="muted">${I18N.t('expo.equivIntro')}</p>
      <table class="data"><thead><tr>
        <th>f/N</th><th>t</th><th>ISO</th>
        <th>${I18N.t('expo.colDof')}</th><th>${I18N.t('expo.colMotion')}</th><th></th>
      </tr></thead><tbody>
      ${combos.map((c, i) => `
        <tr>
          <td>f/${c.N}</td><td>${c.tLabel}</td><td>${c.iso}</td>
          <td>${dofTxt[c.dof]}</td><td>${moTxt[c.motion]}</td>
          <td><button class="btn secondary equiv-apply" data-i="${i}">${I18N.t('ui.apply')}</button></td>
        </tr>`).join('')}
      </tbody></table>`;
    panel.querySelectorAll('.equiv-apply').forEach(b => {
      b.addEventListener('click', () => {
        const c = combos[+b.dataset.i];
        // Aplicar el combo: mismo brillo, distinto "look"
        Engine.set({ N: c.N, t: c.t, iso: c.iso, thirds: false });
        $('ctl-thirds').checked = false;
        setupApertureSlider();
        syncSliders();
      });
    });
    panel.hidden = false;
  }

  /* ---------- Sincronizar sliders con el estado ---------- */
  function syncSliders() {
    const st = Engine.state;
    $('ctl-aperture').value = Engine.nearestIndex(Engine.apertureScale(), st.N);
    $('ctl-shutter').value = Engine.nearestIndex(Engine.SHUTTER, st.t, 'v');
    $('ctl-iso').value = Engine.nearestIndex(Engine.ISO_SCALE, st.iso);
    $('ctl-kelvin').value = st.kelvin;
    refresh();
  }

  /* ---------- Inicialización ---------- */
  function init() {
    if (inited) return;
    inited = true;
    canvas = $('canvas-expo');
    histoCanvas = $('canvas-histo');

    // Apertura
    setupApertureSlider();
    $('ctl-aperture').addEventListener('input', e => {
      Engine.set({ N: Engine.apertureScale()[+e.target.value] });
    });
    // Toggle paso completo / tercios (solo apertura, según 6.1)
    $('ctl-thirds').addEventListener('change', e => {
      Engine.state.thirds = e.target.checked;
      setupApertureSlider();
      Engine.notify();
    });

    // Obturación
    const sh = $('ctl-shutter');
    sh.min = 0; sh.max = Engine.SHUTTER.length - 1; sh.step = 1;
    sh.value = Engine.nearestIndex(Engine.SHUTTER, Engine.state.t, 'v');
    sh.addEventListener('input', e => Engine.set({ t: Engine.SHUTTER[+e.target.value].v }));

    // ISO
    const iso = $('ctl-iso');
    iso.min = 0; iso.max = Engine.ISO_SCALE.length - 1; iso.step = 1;
    iso.value = Engine.nearestIndex(Engine.ISO_SCALE, Engine.state.iso);
    iso.addEventListener('input', e => Engine.set({ iso: Engine.ISO_SCALE[+e.target.value] }));

    // Balance de blancos: slider Kelvin + presets + AWB
    $('ctl-kelvin').addEventListener('input', e => Engine.set({ kelvin: +e.target.value, awb: false }));
    document.querySelectorAll('#wb-presets button').forEach(b => {
      b.addEventListener('click', () => {
        if (b.dataset.k === 'awb') { Engine.set({ awb: true }); }
        else { Engine.set({ kelvin: +b.dataset.k, awb: false }); $('ctl-kelvin').value = b.dataset.k; }
      });
    });

    // DoF: focal y separación sujeto-fondo
    $('ctl-focal').addEventListener('input', e => Engine.set({ focal: +e.target.value }));
    $('ctl-sep').addEventListener('input', e => Engine.set({ sep: +e.target.value }));

    // Motion: tipo de sujeto
    $('ctl-motion').addEventListener('change', e => Engine.set({ motion: e.target.value }));

    // Modo exposiciones equivalentes
    $('btn-equiv').addEventListener('click', renderEquivalents);

    // Suscripción al motor: cualquier cambio re-renderiza esta vista
    Engine.onChange(() => {
      const view = document.getElementById('sec-exposicion');
      if (view && view.classList.contains('active')) refresh();
    });
    I18N.onReady(() => { if (inited) refresh(); });

    refresh();
  }

  return { init, refresh, syncSliders };
})();
window.ExposureUI = ExposureUI;
