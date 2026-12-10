// Side view: photographer, angle of view, subject at the focus distance and the depth-of-field band.
// SVG user units are centimetres; x = 0 is the front of the lens. Drag on it to move the subject.

import { SCENE_MAX, SUBJECTS } from './data.js';
import { subjectSvg, photographerSvg, POSE_LENS } from './figures.js';
import { fmtLen, clamp } from './optics.js';

const X_MIN = -100;

export function createDiagram(host, { onDistance }) {
  const wrap = document.createElement('div');
  wrap.className = 'lz-diagram';
  host.append(wrap);
  let svg = null;
  let dragging = false;

  function toX(ev) {
    if (!svg) return null;
    const m = svg.getScreenCTM();
    if (!m) return null;
    const p = svg.createSVGPoint();
    p.x = ev.clientX; p.y = ev.clientY;
    return p.matrixTransform(m.inverse()).x;
  }
  function move(ev) {
    const x = toX(ev);
    if (x == null) return;
    onDistance(clamp(x * 10, 50, SCENE_MAX));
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

  /** v: { s, nearC, farC, subject, f, n, vfov, system, label } (lengths in mm) */
  function render(v) {
    const sub = SUBJECTS[v.subject];
    const pose = sub.pose;
    const lens = POSE_LENS[pose];
    const subH = sub.h / 10;
    const s = v.s / 10, near = v.nearC / 10, far = v.farC / 10;
    const X = SCENE_MAX / 10;
    const px = wrap.clientWidth || 960; // keep labels readable on narrow screens
    const fs = 12 * clamp(900 / px, 1, 2.6);
    const u = fs / 12;
    const G = Math.max(190, subH + 10) + 18 * u; // ground line
    const H = G + 40 * u;
    const apexY = G - lens.y;
    const aimY = G - subH * 0.6;
    const axis = Math.atan2(aimY - apexY, Math.max(1, s));
    const half = (v.vfov / 2) * Math.PI / 180;
    const up = Math.tan(clamp(axis - half, -1.5, 1.5)), down = Math.tan(clamp(axis + half, -1.5, 1.5));
    const cone = `M0,${apexY} L${X},${apexY + X * up} L${X},${apexY + X * down} Z`;
    const fmt = (mm, d = 0) => fmtLen(mm, v.system, d);
    const showEnds = v.farC - v.nearC > 457;
    const endLabels = cls => showEnds ? `
      <text class="${cls}" font-size="${fs * 0.8}" transform="translate(${near - 3} ${G - 4}) rotate(-90)">${fmt(v.nearC)}</text>
      <text class="${cls}" font-size="${fs * 0.8}" transform="translate(${far + 3} ${G - subH + 4}) rotate(90)">${fmt(v.farC)}</text>` : '';

    wrap.innerHTML = `<svg viewBox="${X_MIN} 0 ${X - X_MIN + 8} ${H}" role="img" aria-label="${v.label}" preserveAspectRatio="xMidYMid meet">
      <defs>
        <clipPath id="lz-cone-clip"><path d="${cone}"/></clipPath>
        <clipPath id="lz-scene-clip"><rect x="0" y="0" width="${X}" height="${G}"/></clipPath>
      </defs>
      <line x1="${X_MIN}" y1="${G}" x2="${X + 8}" y2="${G}" class="lz-ground"/>
      <g clip-path="url(#lz-scene-clip)"><path d="${cone}" class="lz-cone"/></g>
      <g class="lz-photographer" transform="translate(${-lens.x} ${G})">${photographerSvg(pose)}</g>
      <text x="${X_MIN + 4}" y="${(fs * 1.15 + 2).toFixed(1)}" class="lz-dg-lens" font-size="${fs * 1.15}">${v.f}mm f/${v.n}</text>
      <rect x="${near}" y="${G - subH}" width="${Math.max(0.4, far - near)}" height="${subH}" class="lz-band"/>
      <g class="lz-subj-out" transform="translate(${s} ${G})">${subjectSvg(v.subject, subH)}</g>
      <g clip-path="url(#lz-cone-clip)"><g class="lz-subj-in" transform="translate(${s} ${G})">${subjectSvg(v.subject, subH)}</g></g>
      <line x1="${near}" y1="${G - subH}" x2="${near}" y2="${G}" class="lz-band-edge"/>
      <line x1="${far}" y1="${G - subH}" x2="${far}" y2="${G}" class="lz-band-edge"/>
      <line x1="${s}" y1="${G - subH - 6}" x2="${s}" y2="${G}" class="lz-focus"/>
      ${endLabels('lz-dg-text')}
      <text x="${s}" y="${G + 13 * u}" class="lz-dg-text" text-anchor="middle" font-size="${fs}">${fmt(v.s)}</text>
      <g class="lz-measure">
        <line x1="${near}" y1="${G + 19 * u}" x2="${near}" y2="${G + 25 * u}"/>
        <line x1="${far}" y1="${G + 19 * u}" x2="${far}" y2="${G + 25 * u}"/>
        <line x1="${near}" y1="${G + 22 * u}" x2="${far}" y2="${G + 22 * u}"/>
      </g>
      <text x="${clamp((near + far) / 2, 30, X - 30)}" y="${G + 36 * u}" class="lz-dg-text lz-dg-total" text-anchor="middle" font-size="${fs}">${fmt(v.farC - v.nearC, 1)}</text>
    </svg>`;
    svg = wrap.firstElementChild;
  }

  return { render, el: wrap };
}
