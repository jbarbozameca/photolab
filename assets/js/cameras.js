/* ============================================================
   PhotoLab — cameras.js  (Sección 4: Simulador de cámaras)
   Controles esquemáticos ORIGINALES inspirados en la ergonomía
   de cada marca (sin logos ni menús propietarios). Todos los
   controles operan sobre el MISMO motor (engine.js) que la
   Sección 1: mover un dial = mover un slider de exposición.
   © 2026 Joshuan J. Barboza
   ============================================================ */
'use strict';

const CamerasUI = (() => {
  let data = null, brand = 'leica', inited = false;
  let canvas, histoCanvas;
  const $ = id => document.getElementById(id);

  // Estado de controles no fotométricos (didácticos): AF, área, disparo…
  const camState = {
    mode: 'M',          // P / A / S / M (afecta qué diales están activos)
    focus: 'AF-S', area: 'point', drive: 'single', meter: 'matrix',
    mfDistance: 3,      // escala de enfoque manual (m)
    crop: 28            // crop digital Leica Q3
  };

  // Valores de compensación de exposición del dial (±3 EV en tercios)
  const EV_COMP = [-3, -2.7, -2.3, -2, -1.7, -1.3, -1, -0.7, -0.3, 0, 0.3, 0.7, 1, 1.3, 1.7, 2, 2.3, 3];

  /* ---------- Diales genéricos: ciclado de valores ---------- */
  // Cada dial es un botón accesible: clic avanza, Shift+clic retrocede,
  // rueda del ratón también funciona. role=spinbutton para lectores.
  function makeDial({ id, name, values, format, get, set, tooltip }) {
    const div = document.createElement('div');
    div.className = 'cam-dial';
    div.tabIndex = 0;
    div.setAttribute('role', 'spinbutton');
    div.setAttribute('aria-label', name);
    div.dataset.tooltip = tooltip || '';
    const render = () => {
      div.innerHTML = `<div class="dial-name">${name}</div>
                       <div class="dial-value">${format(get())}</div>`;
      div.setAttribute('aria-valuetext', String(format(get())));
    };
    const step = dir => {
      const idx = values.findIndex(v => v === get() || (typeof v === 'object' && v.v === get()));
      const ni = Math.min(values.length - 1, Math.max(0, (idx < 0 ? 0 : idx) + dir));
      set(values[ni]);
      render();
      refresh();
    };
    div.addEventListener('click', e => step(e.shiftKey ? -1 : 1));
    div.addEventListener('keydown', e => {
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    });
    div.addEventListener('wheel', e => { e.preventDefault(); step(e.deltaY > 0 ? 1 : -1); }, { passive: false });
    div.addEventListener('mouseenter', () => showTooltip(div.dataset.tooltip));
    div.addEventListener('focus', () => showTooltip(div.dataset.tooltip));
    render();
    return div;
  }

  function showTooltip(text) {
    $('camera-tooltip').textContent = text || '';
  }

  /* ---------- Cuerpo esquemático SVG por marca ---------- */
  // Dibujo vectorial ORIGINAL y minimalista (vista superior), sin logos.
  function bodySVG(profile) {
    const accent = profile.accent || '#1e8a8a';
    return `
    <svg viewBox="0 0 640 150" role="img" aria-label="${I18N.t('cam.bodyAria')}" style="width:100%;max-height:160px">
      <rect x="10" y="30" width="620" height="110" rx="14" fill="#22292c" stroke="#3a4448" stroke-width="2"/>
      <rect x="20" y="14" width="180" height="30" rx="8" fill="#1b2124" stroke="#3a4448"/>
      <circle cx="320" cy="95" r="46" fill="#181d1f" stroke="${accent}" stroke-width="3"/>
      <circle cx="320" cy="95" r="30" fill="#0e1213" stroke="#3a4448"/>
      ${profile.hasApertureRing ? `
        <g>
          <circle cx="320" cy="95" r="40" fill="none" stroke="#556066" stroke-width="6" stroke-dasharray="4 7"/>
          <text x="320" y="152" text-anchor="middle" fill="#8fa5aa" font-size="10">${I18N.t('cam.apertureRing')}</text>
        </g>` : ''}
      <circle cx="520" cy="55" r="24" fill="#181d1f" stroke="${accent}" stroke-width="3"/>
      <rect x="512" y="33" width="16" height="6" fill="${accent}"/>
      <text x="520" y="59" text-anchor="middle" fill="#c8d4d8" font-size="10">${profile.topDialLabel}</text>
      <circle cx="585" cy="55" r="18" fill="#181d1f" stroke="#556066" stroke-width="2"/>
      <text x="585" y="59" text-anchor="middle" fill="#8fa5aa" font-size="9">${profile.secondDialLabel || 'EV'}</text>
      <rect x="440" y="40" width="34" height="18" rx="4" fill="#31393d"/>
      <text x="457" y="53" text-anchor="middle" fill="#c8d4d8" font-size="9">ISO</text>
      <circle cx="60" cy="90" r="6" fill="${accent}"/>
      <text x="60" y="118" text-anchor="middle" fill="#8fa5aa" font-size="9">AF</text>
    </svg>`;
  }

  /* ---------- Construcción de controles según perfil ---------- */
  function buildControls(profile) {
    const wrap = $('cam-controls');
    wrap.innerHTML = '';
    const T = key => I18N.t('cam.' + key);
    const tip = id => {
      const c = profile.tooltips && profile.tooltips[id];
      return c ? I18N.pick(c) : I18N.t('cam.tip_' + id);
    };
    const st = Engine.state;

    // Dial de modos con nomenclatura correcta por marca
    wrap.appendChild(makeDial({
      name: T('mode'), values: profile.modes,
      format: v => v, get: () => camState.mode,
      set: v => { camState.mode = v; },
      tooltip: tip('mode')
    }));

    // Apertura: anillo (Leica) o rueda
    wrap.appendChild(makeDial({
      name: profile.hasApertureRing ? T('apertureRing') : T('aperture'),
      values: Engine.F_FULL,
      format: v => 'f/' + v,
      get: () => st.N, set: v => Engine.set({ N: v }),
      tooltip: tip('aperture')
    }));

    // Obturación
    wrap.appendChild(makeDial({
      name: T('shutter'), values: Engine.SHUTTER,
      format: v => typeof v === 'object' ? v.label : Engine.shutterLabel(v),
      get: () => st.t, set: v => Engine.set({ t: v.v }),
      tooltip: tip('shutter')
    }));

    // ISO
    wrap.appendChild(makeDial({
      name: 'ISO', values: Engine.ISO_SCALE,
      format: v => v,
      get: () => st.iso, set: v => Engine.set({ iso: v }),
      tooltip: tip('iso')
    }));

    // Compensación de exposición
    wrap.appendChild(makeDial({
      name: T('evComp'), values: EV_COMP,
      format: v => (v > 0 ? '+' : '') + v + ' EV',
      get: () => st.evComp, set: v => Engine.set({ evComp: v }),
      tooltip: tip('evcomp')
    }));

    // Balance de blancos (presets estándar)
    const WB = [{ k: 3200, n: T('wbTungsten') }, { k: 4200, n: T('wbFluor') },
                { k: 5500, n: T('wbDaylight') }, { k: 6500, n: T('wbCloudy') },
                { k: 7500, n: T('wbShade') }, { k: 0, n: 'AWB' }];
    wrap.appendChild(makeDial({
      name: 'WB', values: WB,
      format: v => typeof v === 'object' ? v.n : v,
      get: () => (st.awb ? WB[5] : (WB.find(w => w.k === st.kelvin) || WB[2])),
      set: v => Engine.set(v.k === 0 ? { awb: true } : { kelvin: v.k, awb: false }),
      tooltip: tip('wb')
    }));

    // Modo de enfoque + escala MF
    wrap.appendChild(makeDial({
      name: T('focusMode'), values: ['AF-S', 'AF-C', 'MF'],
      format: v => v, get: () => camState.focus,
      set: v => { camState.focus = v; $('mf-scale-row').hidden = v !== 'MF'; },
      tooltip: tip('focus')
    }));

    // Área de enfoque
    wrap.appendChild(makeDial({
      name: T('afArea'), values: ['point', 'zone', 'wide'],
      format: v => T('area_' + v), get: () => camState.area,
      set: v => { camState.area = v; },
      tooltip: tip('area')
    }));

    // Modo de disparo
    wrap.appendChild(makeDial({
      name: T('drive'), values: ['single', 'cont', 'timer'],
      format: v => T('drive_' + v), get: () => camState.drive,
      set: v => { camState.drive = v; },
      tooltip: tip('drive')
    }));

    // Medición
    wrap.appendChild(makeDial({
      name: T('meter'), values: ['matrix', 'center', 'spot'],
      format: v => T('meter_' + v), get: () => camState.meter,
      set: v => { camState.meter = v; },
      tooltip: tip('meter')
    }));

    // Extras específicos del perfil (crop Leica, C1–C4 Sony, etc.)
    (profile.extras || []).forEach(ex => {
      if (ex.type === 'crop') {
        wrap.appendChild(makeDial({
          name: I18N.pick(ex.name), values: ex.values,
          format: v => v + ' mm',
          get: () => camState.crop,
          set: v => { camState.crop = v; Engine.set({ focal: v }); },
          tooltip: I18N.pick(ex.tooltip)
        }));
      } else if (ex.type === 'info') {
        const d = document.createElement('div');
        d.className = 'cam-dial';
        d.tabIndex = 0;
        d.innerHTML = `<div class="dial-name">${I18N.pick(ex.name)}</div>
                       <div class="dial-value">ⓘ</div>`;
        const show = () => showTooltip(I18N.pick(ex.tooltip));
        d.addEventListener('mouseenter', show);
        d.addEventListener('focus', show);
        d.addEventListener('click', show);
        wrap.appendChild(d);
      }
    });

    // Escala de enfoque manual (visible solo en MF)
    $('mf-scale-row').hidden = camState.focus !== 'MF';
  }

  /* ---------- Render de la vista de cámara ---------- */
  function refresh() {
    if (!inited) return;
    const view = document.getElementById('sec-camaras');
    if (!view || !view.classList.contains('active')) return;
    const stats = Engine.render(canvas);
    Histogram.draw(histoCanvas, stats.imageData);
    // Recordatorio EV en la vista de cámara
    const ev = stats.stops;
    $('cam-ev').textContent = (Math.abs(ev) < 0.17 ? '±0.0' : (ev > 0 ? '+' : '−') + Math.abs(ev).toFixed(1)) + ' EV';
  }

  function selectBrand(id) {
    brand = id;
    const profile = data.brands.find(b => b.id === id);
    document.querySelectorAll('.brand-tabs button').forEach(b =>
      b.classList.toggle('active', b.dataset.brand === id));
    $('camera-body').innerHTML = bodySVG(profile);
    $('cam-brand-note').textContent = I18N.pick(profile.note);
    $('cam-ergo').textContent = I18N.t('cam.inspiredBy') + ' ' + profile.label;
    buildControls(profile);
    showTooltip(I18N.t('cam.hoverHint'));
    refresh();
  }

  function init(camerasData) {
    if (inited || !camerasData) return;
    inited = true;
    data = camerasData;
    canvas = $('camera-canvas');
    histoCanvas = $('camera-histo');

    const tabs = $('brand-tabs');
    tabs.innerHTML = data.brands.map(b =>
      `<button data-brand="${b.id}">${b.label}</button>`).join('');
    tabs.querySelectorAll('button').forEach(b =>
      b.addEventListener('click', () => selectBrand(b.dataset.brand)));

    // Escala de enfoque manual
    $('ctl-mf').addEventListener('input', e => {
      camState.mfDistance = +e.target.value;
      $('lbl-mf').textContent = (+e.target.value).toFixed(1) + ' m';
      // La distancia de enfoque influye en la separación sujeto-fondo del motor
      Engine.set({ sep: Math.max(1, Math.min(10, 12 - camState.mfDistance)) });
    });

    Engine.onChange(refresh);
    I18N.onReady(() => { if (inited) selectBrand(brand); });
    selectBrand('leica'); // Leica Q3: protagonista
  }

  return { init, refresh };
})();
window.CamerasUI = CamerasUI;
