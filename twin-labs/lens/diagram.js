// Side view of the shot. SVG units are inches: x = 0 is the front of the lens, x grows towards the
// subject and the diagram ends at the scene limit (360 in). The box is as tall as the subject; the
// lens sits 14.3 in below its top and the angle-of-view cone opens symmetrically from there.
// The subject stands with its front on the focus plane; the depth of field is a red band over it.
// Drag across the drawing to move the subject.

import { SCENE_MAX } from './data.js';
import { SUBJECT_ART, photographerSvg } from './figures.js';
import { fmtLen, clamp } from './optics.js';

const IN = 25.4;
const LEFT = -43.5;   // room for the photographer
const LENS_Y = 14.3;  // lens height below the top of the box

/** Cone outline from the lens, clipped to the box [0, far] × [0, h]. */
function conePath(fovDeg, far, h) {
  const t = Math.tan((fovDeg / 2) * Math.PI / 180);
  const pts = [`M0,${LENS_Y - 1}`];
  // upper edge: reaches the top of the box at x = LENS_Y / t
  const xTop = LENS_Y / t;
  if (xTop < far) pts.push(`L${xTop},0`, `L${far},0`);
  else pts.push(`L${far},${LENS_Y - t * far}`);
  pts.push(`L${far},${LENS_Y}`);
  const xBottom = (h - LENS_Y) / t;
  if (xBottom < far) pts.push(`L${far},${h}`, `L${xBottom},${h}`);
  else pts.push(`L${far},${LENS_Y + t * far}`);
  pts.push(`L0,${LENS_Y + 1}`, 'Z');
  return pts.join(' ');
}

export function createDiagram(host, { onDistance }) {
  const wrap = document.createElement('div');
  wrap.className = 'lz-diagram';
  host.append(wrap);
  let svg = null;
  let dragging = false;

  function move(ev) {
    const m = svg?.getScreenCTM();
    if (!m) return;
    const p = svg.createSVGPoint();
    p.x = ev.clientX; p.y = ev.clientY;
    const x = p.matrixTransform(m.inverse()).x;
    onDistance(clamp(x, 5, SCENE_MAX / IN) * IN);
  }
  wrap.addEventListener('pointerdown', ev => {
    if (ev.button !== 0) return;
    dragging = true;
    wrap.setPointerCapture?.(ev.pointerId);
    move(ev);
  });
  wrap.addEventListener('pointermove', ev => { if (dragging) move(ev); });
  const stop = () => { dragging = false; };
  wrap.addEventListener('pointerup', stop);
  wrap.addEventListener('pointercancel', stop);

  /** v: { s, nearC, farC, subject, f, n, vfov, system, label } — lengths in mm */
  function render(v) {
    const sub = SUBJECT_ART[v.subject] || SUBJECT_ART.human;
    const h = sub.h;
    const far = SCENE_MAX / IN;
    const s = v.s / IN, near = v.nearC / IN, farC = v.farC / IN;
    const cone = conePath(v.vfov, far, h);
    const fmt = (inches, d = 1) => fmtLen(inches * IN, v.system, d);
    const ends = farC - near > 18;
    const endLabels = cls => ends ? `
      <text class="${cls}" font-size="3" transform="translate(${near - 0.5} ${h - 1}) rotate(-90)">${fmt(near, 0)}</text>
      <text class="${cls}" font-size="3" transform="translate(${farC + 0.5} 1) rotate(90)">${fmt(farC, 0)}</text>` : '';
    const art = sub.art;

    wrap.innerHTML = `<svg viewBox="${LEFT} 0 ${far} ${h + 12}" role="img" aria-label="${v.label}">
      <defs>
        <clipPath id="lz-fov"><path d="${cone}"/></clipPath>
        <clipPath id="lz-box"><rect x="${LEFT - 10}" y="0" width="${far + 60}" height="${h}"/></clipPath>
      </defs>
      <path d="${cone}" class="lz-cone"/>
      <g class="lz-photographer" clip-path="url(#lz-box)">${photographerSvg()}</g>
      <line x1="${near}" y1="${h + 7}" x2="${near}" y2="${h + 9}" class="lz-measure"/>
      <line x1="${farC}" y1="${h + 7}" x2="${farC}" y2="${h + 9}" class="lz-measure"/>
      <line x1="${near}" y1="${h + 8}" x2="${farC}" y2="${h + 8}" class="lz-measure"/>
      <text x="${near + (farC - near) / 2}" y="${h + 10.7}" font-size="3" text-anchor="middle" class="lz-dg-text">${fmt(farC - near)}</text>
      <text x="-1" y="5" font-size="4" text-anchor="end" class="lz-dg-lens">${v.f}mm f/${v.n}</text>
      ${endLabels('lz-dg-text')}
      <text x="${s}" y="${h + 3.5}" font-size="3" text-anchor="middle" class="lz-dg-text">${fmt(s, 0)}</text>
      <g class="lz-subj-out" transform="translate(${s})">${art}</g>
      <g clip-path="url(#lz-fov)"><g class="lz-subj-in" transform="translate(${s})">${art}</g></g>
      ${ends ? `<g clip-path="url(#lz-fov)">${endLabels('lz-dg-text in')}</g>` : ''}
      <line x1="${s}" y1="0" x2="${s}" y2="${h}" class="lz-focus"/>
      <rect x="${near}" y="0" width="${Math.max(0, farC - near)}" height="${h}" class="lz-band"/>
    </svg>`;
    svg = wrap.firstElementChild;
  }

  return { render, el: wrap };
}
