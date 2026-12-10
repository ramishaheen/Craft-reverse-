// Lens Lab (#/lens): depth of field, bokeh and exposure for real cameras and lenses.
// State lives in one object (saved under lens:state). Selects and buttons rebuild the controls;
// sliders only refresh the numbers, the diagram and the monitor so dragging stays smooth.

import { h, toast } from '../js/core/dom.js';
import * as store from '../js/core/store.js';
import {
  SENSORS, SENSOR_ORDER, customSensor, BRANDS, CAMERAS, lensesFor, isFixedLensCamera, widestAt, logProfiles,
  SUBJECTS, SCENE_MAX, DIST_MIN, DIST_MAX, PRESETS, FOCAL_TICKS, APERTURE_TICKS, SCENES, SHUTTERS, WB_MODES,
  VIDEO, ND,
} from './data.js';
import { depthOfField, verticalFov, diffractionLimit, sceneClass, fmtLen, clamp } from './optics.js';
import {
  evaluate, exposeCorrectly, fmtShutter, isoChoices, videoShutters, shutter180, flickerSafe, wbKelvin, colourCast, noiseFor,
} from './exposure.js';
import { createDiagram } from './diagram.js';
import { createMonitor } from './monitor.js';
import { LENS_WIDE, LENS_TELE } from './figures.js';
import { LANGS, initialLang, setLang, currentLang, t } from './i18n/index.js';

const CSS_ID = 'lens-css';
const STATE_KEY = 'lens:state';
const DEFAULTS = {
  units: 'metric', camId: '', lensId: '', s: 72 * 25.4, f: 50, n: 1.8, sensor: 'ff', cw: 36, ch: 24, subject: 'human',
  scene: 'golden', intensity: 0, lightK: 3500, kind: 'photo', mode: 'M', shutter: 1 / 500, iso: 100, profile: 'standard', lut: false,
  wb: 'auto', wbK: 5500, vsys: 'PAL', fps: 25, vShutter: 1 / 50, autoIso: true, nd: 'none', vnd: 3, cpl: false, cplAngle: 90, uv: false,
};

const ICON = {
  units: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/></svg>',
  camera: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  lens: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 3l3 5.5M21 12l-6 1.5M12 21l-3-5.5M3 12l6-1.5"/></svg>',
  distance: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 12h18M3 8v8M21 8v8M7 9l-3 3 3 3M17 9l3 3-3 3"/></svg>',
  focal: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10" cy="10" r="6"/><path d="M14.5 14.5L21 21M7.5 10h5M10 7.5v5"/></svg>',
  sensor: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="5" width="14" height="14" rx="2"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/></svg>',
  subject: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="7" r="4"/><path d="M4 21c1-4.5 4-7 8-7s7 2.5 8 7"/></svg>',
};

export function mount(el, rest, ctx) {
  if (!document.getElementById(CSS_ID)) {
    document.head.append(h('link', { rel: 'stylesheet', href: new URL('./lens.css', import.meta.url).href, id: CSS_ID }));
  }
  const prevTitle = document.title;
  document.title = 'Lens Lab — Dr. Rami Shaheen Labs';
  const st = { ...DEFAULTS, ...sanitize(store.get(STATE_KEY, {})) };
  const root = h('div.lens');
  el.append(root);
  let ui = {};
  let diagram = null, monitor = null;
  let raf = 0;
  let destroyed = false;

  const save = () => store.set(STATE_KEY, st);

  // ---------- derived values ----------
  function derive() {
    const cam = CAMERAS.find(c => c.id === st.camId) || null;
    const lenses = lensesFor(cam);
    const lens = lenses.find(l => l.id === st.lensId) || null;
    const prime = !!lens && lens.min === lens.max;
    // A prime keeps the full 3–400 mm scale, locked at its focal length.
    const fMin = lens && !prime ? lens.min : 3;
    const fMax = lens && !prime ? lens.max : 400;
    const nMin = lens ? widestAt(lens, st.f) : 0.8;
    const sens = st.sensor === 'custom' ? customSensor(st.cw, st.ch) : SENSORS[st.sensor];
    const dof = depthOfField({ f: st.f, n: st.n, coc: sens.coc, s: st.s });
    const profiles = logProfiles(cam);
    const prof = profiles.find(p => p[0] === st.profile) || null;
    const minIso = prof ? prof[1] : 100;
    const video = st.kind === 'video';
    const scene = SCENES.find(s => s.id === st.scene) || SCENES[0];
    const ex = evaluate({
      sceneEv: scene.ev, intensity: st.intensity, nd: st.nd, vnd: st.vnd, cpl: st.cpl, mode: st.mode, shutter: st.shutter,
      iso: st.iso, video, autoIsoOn: st.autoIso, vShutter: st.vShutter, minIso, n: st.n,
    });
    return { cam, lenses, lens, prime, fMin, fMax, nMin, sens, dof, profiles, prof, minIso, video, scene, ex };
  }

  const fmt = (mm, d = 0) => fmtLen(mm, st.units, d);

  // ---------- header ----------
  function buildHeader() {
    // A compact chip (globe + language) with the native select laid invisibly over it.
    const cur = LANGS.find(l => l.code === currentLang()) || LANGS[4];
    const sel = h('select.lz-lang', { 'aria-label': t('language'), title: t('language'), onchange: e => changeLang(e.target.value) },
      LANGS.map(l => h('option', { value: l.code, selected: l.code === cur.code }, l.label)));
    ctx.headerSlot.replaceChildren(h('div.lz-header',
      h('span.lz-lang-chip', { 'aria-hidden': 'true' },
        h('span.lz-globe', { html: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></svg>' }),
        h('span.lz-lang-long', cur.label), h('b.lz-lang-short', cur.code.toUpperCase()),
        h('span.lz-caret', '▾')),
      sel));
  }
  async function changeLang(code) {
    await setLang(code);
    if (destroyed) return;
    buildHeader();
    build();
  }

  // ---------- controls ----------
  function slider(o) {
    const input = h('input', { type: 'range', 'aria-label': o.label, dataset: { k: o.key } });
    const ticks = h('div.lz-ticks', { 'aria-hidden': 'true' });
    const wrap = h('div.lz-slider' + (o.cls ? '.' + o.cls : ''), input, ticks);
    const api = {
      el: wrap, input,
      set({ min, max, step, value, tickList, disabled }) {
        if (min != null) input.min = String(min);
        if (max != null) input.max = String(max);
        if (step != null) input.step = String(step);
        if (value != null) input.value = String(value);
        input.disabled = !!disabled;
        const lo = Number(input.min), hi = Number(input.max);
        const pct = hi > lo ? ((Number(input.value) - lo) / (hi - lo)) * 100 : 0;
        input.style.setProperty('--pct', `${clamp(pct, 0, 100)}%`);
        if (tickList) {
          ticks.replaceChildren();
          // Every label is shown; one that would overlap its neighbour drops to a second row.
          let lastTop = -100, lastLow = -100;
          for (const tk of tickList) {
            const p = hi > lo ? ((tk.v - lo) / (hi - lo)) * 100 : 0;
            if (p < -0.5 || p > 100.5) continue;
            const w = ticks.clientWidth || 600;
            const need = (String(tk.label).length * 7.5 + 6) / w * 100;
            const low = p - lastTop < need && p - lastLow >= need;
            ticks.append(h('span.lz-tick' + (low ? '.low' : ''), { style: { left: `calc(9px + (100% - 18px) * ${clamp(p, 0, 100) / 100})` } }, tk.label));
            if (low) lastLow = p; else lastTop = p;
          }
        }
      },
    };
    input.addEventListener('input', () => { o.onInput(Number(input.value)); api.set({}); });
    // Sliders whose values need not sit on the step grid (a 3.6 mm webcam lens on a 1 mm slider)
    // keep a fine native step and move by the coarse step from the keyboard.
    if (o.keyStep) input.addEventListener('keydown', e => {
      const lo = Number(input.min), hi = Number(input.max), v = Number(input.value);
      const next = { ArrowRight: v + o.keyStep, ArrowUp: v + o.keyStep, ArrowLeft: v - o.keyStep, ArrowDown: v - o.keyStep,
        PageUp: v + (hi - lo) / 10, PageDown: v - (hi - lo) / 10, Home: lo, End: hi }[e.key];
      if (next == null || input.disabled) return;
      e.preventDefault();
      input.value = String(Math.round(clamp(next, lo, hi) * 1000) / 1000);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    return api;
  }

  const select = (key, label, options, value, onChange, attrs = {}) => {
    const s = h('select.input', { 'aria-label': label, dataset: { k: key }, onchange: e => onChange(e.target.value), ...attrs });
    for (const o of options) {
      if (o.group) s.append(h('optgroup', { label: o.group }, o.items.map(i => h('option', { value: i.value, selected: String(i.value) === String(value) }, i.label))));
      else s.append(h('option', { value: o.value, selected: String(o.value) === String(value), disabled: !!o.placeholder, hidden: !!o.placeholder }, o.label));
    }
    return s;
  };
  const label = (icon, text, readout) => h('div.lz-label', h('span.lz-ico', { html: ICON[icon] || '' }), h('span', text), readout || null);

  function applyLens(lens) {
    st.lensId = lens.id;
    if (lens.sensor) st.sensor = lens.sensor;
    st.f = clamp(st.f, lens.min, lens.max);
    const wide = widestAt(lens, st.f);
    st.n = lens.fixedAperture ? wide : Math.max(st.n, wide);
  }
  function setCamera(id) {
    st.camId = id; st.lensId = '';
    const cam = CAMERAS.find(c => c.id === id);
    if (cam) {
      st.sensor = cam.sensor;
      if (isFixedLensCamera(cam)) { const first = lensesFor(cam)[0]; if (first) applyLens(first); }
    }
    commit(true);
  }
  function setLens(id) {
    const d = derive();
    const lens = d.lenses.find(l => l.id === id);
    if (lens) applyLens(lens); else st.lensId = '';
    commit(true);
  }
  const resetBody = () => { st.camId = ''; st.lensId = ''; };

  /** Change state; rebuild the controls when the structure depends on it. */
  function commit(rebuild) {
    save();
    if (rebuild) build(); else schedule();
  }
  function schedule() {
    if (raf) return;
    raf = requestAnimationFrame(() => { raf = 0; refresh(); });
  }

  function build() {
    const focusKey = document.activeElement?.closest?.('.lens') ? document.activeElement.dataset?.k : null;
    const d = derive();
    root.setAttribute('lang', currentLang());
    ui = {};

    // Left column: diagram, numbers, lens controls, presets.
    const diagramHost = h('div.lz-diagram-host');
    diagram = createDiagram(diagramHost, { onDistance: mm => { st.s = mm; commit(false); } });

    ui.stats = ['near', 'far', 'total', 'hyperfocal'].map(k => {
      const v = h('div.lz-stat-value');
      return { k, v, el: h('div.lz-stat', h('div.lz-stat-label', t(k)), v) };
    });
    ui.badge = h('span.lz-badge');
    ui.hyperBtn = h('button.btn.sm.outline.lz-hyper', { type: 'button', dataset: { k: 'hyper' }, onclick: () => {
      const dd = derive();
      if (dd.dof.H <= SCENE_MAX) { st.s = Math.round(dd.dof.H / 25.4) * 25.4; /* nearest inch */ commit(true); }
    } }, t('setHyperfocal'));

    const unitsSeg = h('div.seg.compact.lz-units', { role: 'radiogroup', 'aria-label': t('units') },
      ['metric', 'imperial'].map(u => h('button', { type: 'button', role: 'radio', 'aria-pressed': String(st.units === u), 'aria-checked': String(st.units === u), dataset: { k: `units-${u}` }, onclick: () => { st.units = u; commit(true); } }, t(u))));

    const camSel = select('camera', t('camera'), [
      { value: '', label: `— ${t('manual')} —` },
      ...BRANDS.map(b => ({ group: b, items: CAMERAS.filter(c => c.brand === b).map(c => ({ value: c.id, label: `${b} ${c.model}` })) })),
    ], st.camId, setCamera);
    const makers = [...new Set(d.lenses.map(l => l.maker))];
    const lensSel = select('lens', t('lens'), [
      ...(isFixedLensCamera(d.cam) ? [] : [{ value: '', label: `— ${t('manual')} —` }]),
      ...makers.map(m => ({ group: m, items: d.lenses.filter(l => l.maker === m).map(l => ({ value: l.id, label: `${m} ${l.name}` })) })),
    ], st.lensId, setLens, { disabled: !d.cam });
    const lensChip = d.lens ? h('div.lz-lens-chip', [
      d.lens.maker,
      d.prime ? `${d.lens.min} mm` : `${d.lens.min}–${d.lens.max} mm`,
      d.lens.wide === d.lens.tele ? `f/${d.lens.wide}` : `f/${d.lens.wide}–${d.lens.tele}`,
      d.cam ? `${d.cam.brand} ${d.cam.model}` : '',
    ].filter(Boolean).join(' · ')) : null;

    ui.distRead = h('span.lz-readout.lz-lens-read');
    ui.focalRead = h('span.lz-readout.lz-lens-read');
    ui.apRead = h('span.lz-readout.lz-lens-read');
    ui.dist = slider({ key: 'distance', label: t('distance'), gap: 4, onInput: v => { st.s = Math.round(v / 25.4) * 25.4; commit(false); } });
    ui.focal = slider({ key: 'focal', label: t('focal'), gap: 4.5, keyStep: 1, onInput: v => {
      st.f = v;
      const dd = derive();
      if (dd.lens) st.n = dd.lens.fixedAperture ? widestAt(dd.lens, v) : Math.max(st.n, widestAt(dd.lens, v));
      commit(false);
    } });
    ui.ap = slider({ key: 'aperture', label: t('aperture'), gap: 4.5, onInput: v => { st.n = Math.round(v * 10) / 10; commit(false); } });
    ui.ffeq = h('span.lz-ffeq.faint');
    ui.diff = h('div.lz-warn.orange', { hidden: true });

    const sensorSel = select('sensor', t('sensor'), [{ value: '', label: t('sensor'), placeholder: true }, ...SENSOR_ORDER.map(id => ({ value: id, label: t(`sensors.${id}`) }))], st.sensor,
      v => { if (!v) return; st.sensor = v; resetBody(); commit(true); });
    const custom = st.sensor === 'custom' ? h('div.lz-custom',
      h('label', h('span.faint', t('width')), h('input.input', { type: 'number', min: 1, max: 100, step: 0.1, value: st.cw, dataset: { k: 'cw' }, oninput: e => { const v = Number(e.target.value); if (v > 0) { st.cw = v; commit(false); } } })),
      h('label', h('span.faint', t('height')), h('input.input', { type: 'number', min: 1, max: 100, step: 0.1, value: st.ch, dataset: { k: 'ch' }, oninput: e => { const v = Number(e.target.value); if (v > 0) { st.ch = v; commit(false); } } }))) : null;
    const subjSel = select('subject', t('subject'), [{ value: '', label: t('subject'), placeholder: true }, ...Object.keys(SUBJECTS).map(id => ({ value: id, label: t(`subjects.${id}`) }))], st.subject,
      v => { if (!v) return; st.subject = v; commit(true); });

    const presets = h('div.lz-presets', PRESETS.map(p => h('button.btn.sm.outline', { type: 'button', dataset: { k: `preset-${p.name}` }, onclick: () => {
      st.f = p.f; st.n = p.n; st.sensor = p.sensor; st.s = p.d; resetBody(); commit(true);
    } }, p.name)));

    const left = h('section.lz-left',
      h('div.card.lz-diagram-card', diagramHost, h('div.lz-hint.faint', t('dragHint'))),
      h('div.lz-stats', ui.stats.map(s => s.el)),
      h('div.lz-badges', ui.badge, ui.hyperBtn),
      h('div.card.lz-controls',
        h('div.lz-row.lz-row-units', label('units', t('units')), unitsSeg),
        h('div.lz-pair',
          h('div.lz-field', label('camera', t('camera')), camSel),
          h('div.lz-field', label('lens', t('lens')), lensSel)),
        lensChip,
        h('div.lz-srow', label('distance', `${t('distance')} (${st.units === 'imperial' ? 'ft' : 'm'})`, ui.distRead), ui.dist.el),
        h('div.lz-srow', label('focal', `${t('focal')} (mm)`, ui.focalRead), ui.focal.el),
        h('div.lz-lens-ends', h('span', { html: LENS_WIDE, title: t('wideLens'), role: 'img', 'aria-label': t('wideLens') }), ui.ffeq, h('span', { html: LENS_TELE, title: t('teleLens'), role: 'img', 'aria-label': t('teleLens') })),
        h('div.lz-srow', label('lens', t('aperture'), ui.apRead), ui.ap.el),
        ui.diff,
        h('div.lz-pair',
          h('div.lz-field', label('sensor', t('sensor')), sensorSel),
          h('div.lz-field', label('subject', t('subject')), subjSel)),
        custom),
      h('div.lz-presets-box', h('div.eyebrow', t('presets')), presets),
      h('p.lz-foot', h('a', { href: 'https://github.com/ramishaheen/Craft-reverse-', target: '_blank', rel: 'noopener' },
        h('span', { html: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 19c-4 1.3-4-2-6-2.5M15 22v-3.5c0-1 .1-1.5-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.3 4.3 0 0 0-.1-3.2s-1-.3-3.4 1.3a11.6 11.6 0 0 0-6 0C6.8 2.8 5.8 3.1 5.8 3.1a4.3 4.3 0 0 0-.1 3.2A4.6 4.6 0 0 0 4.4 9.5c0 4.6 2.7 5.7 5.5 6-.6.5-.6 1.2-.5 2V22"/></svg>' }),
        t('github'))));

    // Right column: monitor and light & exposure.
    const monHost = h('div.lz-monitor');
    monitor = createMonitor(monHost);
    ui.monCaption = h('p.lz-caption.faint');
    const right = h('aside.lz-right',
      h('div.lz-mon-title.eyebrow', t('monitor')),
      monHost, ui.monCaption,
      buildLightPanel(d));

    root.replaceChildren(h('div.lz-hero', h('div.eyebrow', 'Optics · Simulate'), h('h1', t('title')), h('p.muted', t('intro'))), h('div.lz-layout', left, right));
    if (focusKey) root.querySelector(`[data-k="${CSS.escape(focusKey)}"]`)?.focus();
    refresh();
  }

  function buildLightPanel(d) {
    const sceneSel = select('scene', t('lighting'), SCENES.map(s => ({ value: s.id, label: t(`scenes.${s.id}`) })), st.scene, v => {
      st.scene = v; const sc = SCENES.find(s => s.id === v); if (sc) st.lightK = sc.k; st.intensity = 0; commit(true);
    });
    ui.intRead = h('span.lz-readout');
    ui.kRead = h('span.lz-readout');
    ui.int = slider({ key: 'intensity', label: t('intensity'), cls: 'amber', onInput: v => { st.intensity = Math.round(v * 10) / 10; commit(false); } });
    ui.lk = slider({ key: 'lightK', label: t('lightColour'), cls: 'kelvin', onInput: v => { st.lightK = v; commit(false); } });

    const kindSeg = h('div.lz-kind', ['photo', 'video'].map(k => h(`button.btn.sm.${k === st.kind ? (k === 'video' ? 'lz-rec' : 'primary') : 'outline'}`, {
      type: 'button', 'aria-pressed': String(st.kind === k), dataset: { k: `kind-${k}` }, onclick: () => { st.kind = k; commit(true); },
    }, h('span', { html: k === 'photo' ? ICON.camera : '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/></svg>' }), t(k))));

    const field = (lbl, ctrl) => h('div.lz-field.sm', h('div.lz-sublabel', lbl), ctrl);
    const isoOpts = isoChoices(d.minIso).map(i => ({ value: i, label: String(i) }));
    let camBlock;
    if (d.video) {
      const sys = VIDEO[st.vsys];
      camBlock = h('div.lz-grid2',
        field(t('videoSystem'), select('vsys', t('videoSystem'), [{ value: 'PAL', label: 'PAL (50 Hz)' }, { value: 'NTSC', label: 'NTSC (60 Hz)' }], st.vsys, v => {
          st.vsys = v; st.fps = VIDEO[v].fps[0]; st.vShutter = shutter180(v, st.fps); commit(true);
        })),
        field(t('frameRate'), select('fps', t('frameRate'), sys.fps.map(f => ({ value: f, label: f === 24 ? '24p (23.98)' : `${f}p` })), st.fps, v => {
          st.fps = Number(v); st.vShutter = shutter180(st.vsys, st.fps); commit(true);
        })),
        field(t('shutter'), select('vshutter', t('shutter'), videoShutters(st.vsys, st.fps).map(x => ({ value: x, label: fmtShutter(x) })), st.vShutter, v => { st.vShutter = Number(v); commit(true); })),
        field(t('iso'), select('viso', t('iso'), [{ value: 'auto', label: t('isoAuto') }, ...isoOpts], st.autoIso ? 'auto' : Math.max(st.iso, d.minIso), v => {
          if (v === 'auto') st.autoIso = true; else { st.autoIso = false; st.iso = Number(v); }
          commit(true);
        })));
      ui.rule = h('div.lz-note');
    } else {
      const modeSeg = h('div.seg.compact.lz-mode', { role: 'radiogroup', 'aria-label': t('mode') }, ['M', 'A'].map(m =>
        h('button', { type: 'button', role: 'radio', 'aria-pressed': String(st.mode === m), 'aria-checked': String(st.mode === m), dataset: { k: `mode-${m}` }, onclick: () => { st.mode = m; commit(true); } }, t(`mode${m}`))));
      ui.aShutter = h('div.lz-ashutter');
      camBlock = h('div',
        modeSeg,
        h('div.lz-grid2',
          field(t('shutter'), st.mode === 'M'
            ? select('shutter', t('shutter'), SHUTTERS.map(x => ({ value: x, label: fmtShutter(x) })), st.shutter, v => { st.shutter = Number(v); commit(true); })
            : ui.aShutter),
          field(t('iso'), select('iso', t('iso'), isoOpts, Math.max(st.iso, d.minIso), v => { st.iso = Number(v); commit(true); }))));
      ui.rule = null;
    }

    const profSel = select('profile', t('profile'), [
      { value: 'standard', label: t('standard') },
      ...d.profiles.map(([name]) => ({ value: name, label: name === 'Log' && !d.cam ? t('logGeneric') : name })),
    ], d.prof ? st.profile : 'standard', v => { st.profile = v; commit(true); });
    const logBits = d.prof ? h('div',
      h('label.lz-check', h('input', { type: 'checkbox', checked: st.lut, dataset: { k: 'lut' }, onchange: e => { st.lut = e.target.checked; commit(true); } }), h('span', t('lutPreview'))),
      h('div.lz-note', t('logTip', d.minIso))) : null;

    const wbSel = select('wb', t('wb'), WB_MODES.map(m => ({ value: m, label: t(`wbModes.${m}`) })), st.wb, v => { st.wb = v; commit(true); });
    ui.wbRead = h('span.lz-readout');
    ui.wbk = st.wb === 'kelvin' ? slider({ key: 'wbK', label: t('wb'), cls: 'kelvin-wb', onInput: v => { st.wbK = v; commit(false); } }) : null;

    const ndSel = select('nd', t('nd'), ND.map(x => ({ value: x.id, label: x.id === 'none' ? t('none') : x.id === 'vnd' ? t('vnd') : `${x.id} (${t('stops', x.stops)})` })), st.nd, v => { st.nd = v; commit(true); });
    ui.vndRead = h('span.lz-readout');
    ui.vnd = st.nd === 'vnd' ? slider({ key: 'vnd', label: t('vnd'), onInput: v => { st.vnd = v; commit(false); } }) : null;
    ui.cplRead = h('span.lz-readout');
    ui.cplS = st.cpl ? slider({ key: 'cplAngle', label: t('cplRotation'), onInput: v => { st.cplAngle = v; commit(false); } }) : null;
    ui.loss = h('div.lz-note');
    ui.camWarn = h('div.lz-warns');
    const canExpose = d.video || st.mode === 'M';

    return h('div.card.lz-light',
      h('div.eyebrow', t('light')),
      h('div.lz-field.sm', h('div.lz-sublabel', t('lighting')), sceneSel),
      h('div.lz-srow.tight', h('div.lz-label', h('span', t('intensity')), ui.intRead), ui.int.el),
      h('div.lz-srow.tight', h('div.lz-label', h('span', t('lightColour')), ui.kRead), ui.lk.el),
      h('hr'),
      h('div.eyebrow', t('cameraSettings')),
      kindSeg,
      camBlock,
      ui.rule,
      h('div.lz-field.sm', h('div.lz-sublabel', t('profile')), profSel),
      logBits,
      h('div.lz-field.sm', h('div.lz-sublabel', t('wb')), wbSel),
      ui.wbk ? h('div.lz-srow.tight', h('div.lz-label', h('span'), ui.wbRead), ui.wbk.el) : null,
      h('hr'),
      h('div.eyebrow', t('filters')),
      h('div.lz-field.sm', h('div.lz-sublabel', t('nd')), ndSel),
      ui.vnd ? h('div.lz-srow.tight', h('div.lz-label', h('span'), ui.vndRead), ui.vnd.el) : null,
      h('div.lz-checks',
        h('label.lz-check', h('input', { type: 'checkbox', checked: st.cpl, dataset: { k: 'cpl' }, onchange: e => { st.cpl = e.target.checked; commit(true); } }), h('span', t('cpl'))),
        h('label.lz-check', h('input', { type: 'checkbox', checked: st.uv, dataset: { k: 'uv' }, onchange: e => { st.uv = e.target.checked; commit(true); } }), h('span', t('uv')))),
      ui.cplS ? h('div.lz-srow.tight', h('div.lz-label', h('span.faint', t('cplRotation')), ui.cplRead), ui.cplS.el) : null,
      ui.loss,
      canExpose ? h('button.btn.sm.outline.block.lz-expose', { type: 'button', dataset: { k: 'expose' }, onclick: () => {
        const dd = derive();
        const out = exposeCorrectly({
          sceneEv: dd.scene.ev, intensity: st.intensity, nd: st.nd, vnd: st.vnd, cpl: st.cpl, n: st.n, iso: st.iso,
          minIso: dd.minIso, video: dd.video, autoIsoOn: st.autoIso, vShutter: st.vShutter,
        });
        Object.assign(st, out);
        commit(true);
        toast(t('exposed'));
      } }, t('expose')) : null,
      ui.camWarn);
  }

  // ---------- refresh (numbers, drawings, warnings) ----------
  function refresh() {
    if (destroyed) return;
    const d = derive();
    const { dof, ex, sens } = d;

    // Sliders.
    const distTicks = st.units === 'imperial'
      ? Array.from({ length: 16 }, (_, i) => ({ v: (i + 1) * 2 * 304.8, label: `${(i + 1) * 2}'` }))
      : Array.from({ length: 10 }, (_, i) => ({ v: (i + 1) * 1000, label: `${i + 1}m` }));
    ui.dist.set({ min: DIST_MIN, max: DIST_MAX, step: 25.4, value: st.s, tickList: distTicks });
    const fTicks = !d.lens || d.prime ? FOCAL_TICKS : (() => {
      const q = (d.fMax - d.fMin) / 10;
      return [d.fMin, ...FOCAL_TICKS.filter(x => x > d.fMin + q && x < d.fMax - q), d.fMax];
    })();
    ui.focal.set({ min: d.fMin, max: d.fMax, step: 0.1, value: st.f, disabled: d.prime, tickList: fTicks.map(v => ({ v, label: String(v) })) });
    ui.ap.set({ min: d.nMin, max: 22, step: 0.1, value: st.n, disabled: !!d.lens?.fixedAperture, tickList: APERTURE_TICKS.filter(v => v >= d.nMin).map(v => ({ v, label: String(v) })) });
    ui.distRead.textContent = fmt(st.s, 1);
    ui.focalRead.textContent = `${Math.round(st.f * 10) / 10} mm`;
    ui.apRead.textContent = `f/${st.n.toFixed(1)}`;
    ui.ffeq.textContent = st.sensor === 'ff' ? '' : t('ffEq', Math.round(st.f * sens.crop));
    const dl = diffractionLimit(sens.coc);
    ui.diff.hidden = !(st.n > dl);
    ui.diff.textContent = t('diffraction', dl.toFixed(1));

    // Stats.
    const vals = { near: fmt(dof.nearC), far: dof.farInfinite ? '∞' : fmt(dof.farC), total: dof.farInfinite ? '∞' : fmt(dof.total), hyperfocal: fmt(dof.H) };
    for (const s of ui.stats) s.v.textContent = vals[s.k];
    const cls = sceneClass(dof.total);
    ui.badge.className = `lz-badge c-${cls}`;
    ui.badge.textContent = t(`classes.${cls}`);
    const hyperOk = dof.H <= SCENE_MAX;
    ui.hyperBtn.disabled = !hyperOk;
    ui.hyperBtn.title = hyperOk ? t('hyperOk') : t('hyperFar', fmt(dof.H));

    // Light sliders.
    ui.int.set({ min: -4, max: 4, step: 0.1, value: st.intensity });
    ui.intRead.textContent = `${st.intensity > 0 ? '+' : ''}${st.intensity.toFixed(1)} EV`;
    ui.lk.set({ min: 2000, max: 10000, step: 100, value: st.lightK });
    ui.kRead.textContent = `${st.lightK} K`;
    if (ui.wbk) { ui.wbk.set({ min: 2500, max: 10000, step: 100, value: st.wbK }); ui.wbRead.textContent = `${st.wbK} K`; }
    if (ui.vnd) { ui.vnd.set({ min: 1, max: 9, step: 0.5, value: st.vnd }); ui.vndRead.textContent = t('stops', st.vnd); }
    if (ui.cplS) { ui.cplS.set({ min: 0, max: 90, step: 1, value: st.cplAngle }); ui.cplRead.textContent = `${st.cplAngle}°`; }
    if (ui.aShutter) ui.aShutter.textContent = fmtShutter(ex.t);
    ui.loss.textContent = ex.filterLoss > 0 ? t('filterLoss', Math.round(ex.filterLoss * 10) / 10) : '';
    ui.loss.hidden = !(ex.filterLoss > 0);

    // Camera warnings.
    const warns = [];
    if (d.video) {
      const ideal = shutter180(st.vsys, st.fps);
      const ok = Math.abs(Math.log2(ex.t / ideal)) < 0.2;
      if (ui.rule) { ui.rule.textContent = `${ok ? '✓ ' : ''}${t('rule180', Math.round(1 / ideal))}`; ui.rule.classList.toggle('ok', ok); }
      const hz = VIDEO[st.vsys].hz;
      if (d.scene.pal.indoor && !flickerSafe(ex.t, hz)) warns.push(['orange', t('flicker', st.vsys === 'PAL' ? '1/50, 1/100' : '1/60, 1/120', hz)]);
      if (ex.autoAtLimit) warns.push(['red', t('isoLimit', ex.autoDisplay)]);
    } else {
      const safe = Math.round(st.f * sens.crop);
      if (ex.t > 1 / safe) warns.push(['orange', t('shake', safe)]);
    }
    ui.camWarn.replaceChildren(...warns.map(([c, msg]) => h(`div.lz-warn.${c}`, msg)));

    // Drawings.
    const vfov = verticalFov(sens.h, st.f);
    diagram.render({ s: st.s, nearC: dof.nearC, farC: dof.farC, subject: st.subject, f: st.f, n: st.n, vfov, system: st.units, label: t('diagram') });
    const ndTag = st.nd === 'vnd' ? `VND ${st.vnd}` : st.nd !== 'none' ? st.nd : '';
    monitor.render({
      f: st.f, n: st.n, coc: sens.coc, s: st.s, sensorH: sens.h, subject: st.subject, pal: d.scene.pal, delta: ex.delta,
      cast: colourCast(st.lightK, wbKelvin(st.wb, st.lightK, st.wbK)), noise: noiseFor(ex.iso, sens.crop),
      shutterLabel: d.video ? `${st.fps}p ${fmtShutter(ex.t)}` : fmtShutter(ex.t), isoLabel: ex.isoLabel, recording: d.video,
      cpl: st.cpl ? Math.sin((st.cplAngle * Math.PI) / 180) ** 2 : 0, uv: st.uv,
      filterTag: [ndTag, st.cpl ? 'CPL' : '', st.uv ? 'UV' : ''].filter(Boolean).join(' · '),
      logView: !!d.prof && !st.lut, profileTag: d.prof ? `${d.prof[0]}${st.lut ? ' + LUT' : ''}` : '',
      afLabel: fmt(st.s), label: t('monitor'),
    });
    ui.monCaption.textContent = d.scene.pal.indoor ? t('monCaptionIndoor') : t('monCaption');
  }

  const onTheme = () => schedule();
  window.addEventListener('themechange', onTheme);
  window.addEventListener('resize', onTheme);

  (async () => {
    await setLang(initialLang());
    if (destroyed) return;
    buildHeader();
    build();
  })();

  return {
    update() {},
    destroy() {
      destroyed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('themechange', onTheme);
      window.removeEventListener('resize', onTheme);
      ctx.headerSlot.replaceChildren();
      root.remove();
      document.getElementById(CSS_ID)?.remove();
      document.title = prevTitle;
    },
  };
}

/** Keep only known keys with values of the right type (saved state may be old or edited). */
function sanitize(saved) {
  const out = {};
  if (!saved || typeof saved !== 'object') return out;
  for (const [k, v] of Object.entries(DEFAULTS)) {
    if (k in saved && typeof saved[k] === typeof v && (typeof v !== 'number' || Number.isFinite(saved[k]))) out[k] = saved[k];
  }
  if (out.sensor && !(out.sensor in SENSORS) && out.sensor !== 'custom') delete out.sensor;
  if (out.subject && !(out.subject in SUBJECTS)) delete out.subject;
  if (out.scene && !SCENES.some(s => s.id === out.scene)) delete out.scene;
  if (out.vsys && !VIDEO[out.vsys]) { delete out.vsys; delete out.fps; delete out.vShutter; }
  if (out.nd && !ND.some(x => x.id === out.nd)) delete out.nd;
  if (out.camId && !CAMERAS.some(c => c.id === out.camId)) { delete out.camId; delete out.lensId; }
  if (typeof out.s === 'number') out.s = clamp(out.s, DIST_MIN, DIST_MAX);
  return out;
}
