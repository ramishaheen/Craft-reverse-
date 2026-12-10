// "What you see on the monitor": a 300 × 200 camera-eye view. The camera stands 60 in above the
// ground looking level, so the horizon sits mid-frame. Scene layers, in inches from the camera:
//   subject at the focus distance s · string lights at s + 80 · trees (or a curtain) at s + 180 ·
//   hills at 4000 · a twig close to the lens at max(0.4 s, 14).
// Each layer is drawn at its true scale for the focal length and sensor, and blurred by the size
// of its blur disc; the string lights become bokeh discs. Exposure, white balance, ISO grain,
// polariser and log profile then grade the picture.

import { SUBJECT_ART } from './figures.js';
import { blurDisc, clamp } from './optics.js';

const W = 300, H = 200, CAM = 60;
const MONO = 'font-family="ui-monospace, Menlo, monospace"';
const bboxCache = {};

/** Bounding box of a subject drawing, measured once in an off-screen SVG. */
function bbox(id) {
  if (bboxCache[id]) return bboxCache[id];
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('style', 'position:absolute;left:-9999px;top:0;width:10px;height:10px;visibility:hidden');
  const g = document.createElementNS(ns, 'g');
  g.innerHTML = (SUBJECT_ART[id] || SUBJECT_ART.human).art;
  svg.append(g);
  document.body.append(svg);
  let b = { x: -20, y: 0, w: 40, h: SUBJECT_ART[id]?.h ?? 72 };
  try {
    const r = g.getBBox();
    if (r.height > 0) b = { x: r.x, y: r.y, w: r.width, h: r.height };
  } catch { /* not rendered: keep the estimate */ }
  svg.remove();
  bboxCache[id] = b;
  return b;
}

// Log view: lift the shadows and flatten contrast (a log2 curve over 8 stops).
const LOG_TABLE = Array.from({ length: 65 }, (_, i) => {
  const x = (i / 64) * 8;
  return x <= 0 ? 0.03 : clamp((Math.log2(x) + 6) / 9, 0.03, 1);
}).map(v => v.toFixed(4)).join(' ');

export function createMonitor(host) {
  const box = document.createElement('div');
  box.className = 'lz-monitor-screen';
  host.append(box);

  /**
   * v: { f, n, coc, s (mm), sensorH, subject, pal, delta, cast, noise, shutterLabel, isoLabel,
   *      recording, cpl, uv, filterTag, logView, profileTag, afLabel, label }
   */
  function render(v) {
    const pal = v.pal;
    const field = d => (d * v.sensorH) / v.f;          // inches of scene covered by the frame height
    const k = d => H / field(d);                        // pixels per inch at distance d
    const halfW = d => (field(d) * (W / H)) / 2;        // half the frame width, in inches
    const blur = d => Math.min(80, (blurDisc({ f: v.f, n: v.n, coc: v.coc, s: s * 25.4 }, d * 25.4) / v.sensorH) * H);
    const sd = d => blur(d) / 2.5;
    const at = d => `translate(${W / 2} ${H / 2}) scale(${k(d)})`;
    const s = Math.round((v.s / 25.4) * 1e6) / 1e6, dLights = s + 80, dRow = s + 180, dHills = 4000, dTwig = Math.max(s * 0.4, 14);

    // Trees outdoors (one every 70 in), curtain panels indoors.
    const span = halfW(dRow) + 80;
    const xs = [];
    for (let x = -span; x <= span && xs.length < 60; x += 70) xs.push(x);
    const row = pal.indoor
      ? xs.map((x, i) => `<rect x="${(x - 35).toFixed(2)}" y="${CAM - 300}" width="36" height="300" fill="${pal.rows[i % 3]}"/>`).join('')
      : xs.map((x, i) => {
        const t = 150 + ((i * 37) % 60);
        return `<g transform="translate(${x.toFixed(2)} ${CAM})"><rect x="-5" y="${-t * 0.45}" width="10" height="${t * 0.45}" fill="${pal.trunk}"/><ellipse cx="0" cy="${-t * 0.62}" rx="${38 + (i % 3) * 6}" ry="${t * 0.32}" fill="${pal.rows[i % 3]}"/></g>`;
      }).join('');

    // String lights: a gently sagging line 80–100 in above the camera.
    const kL = k(dLights);
    const spanL = halfW(dLights) + 20;
    const step = Math.max(14, spanL / 30);
    const dot = Math.max(1.2 * kL, 0.6);
    const disc = Math.max(dot, blur(dLights) / 2);
    const alpha = clamp((dot / disc) * 2.2, 0.25, 1) * pal.glow;
    let lights = '';
    let n = 0;
    for (let x = -spanL; x <= spanL && n < 160; x += step, n++) {
      const y = -30 + 10 * Math.cos((x / 110) * Math.PI);
      lights += `<circle cx="${(W / 2 + x * kL).toFixed(2)}" cy="${(H / 2 + y * kL).toFixed(2)}" r="${disc.toFixed(2)}" fill="url(#lzm-bokeh-${n % pal.lights.length})" opacity="${alpha.toFixed(3)}"/>`;
    }

    // Subject: centred, feet on the ground (60 in below the lens).
    const b = bbox(v.subject);
    const kS = k(s);
    const subject = `<g transform="${at(s)}"><g transform="translate(${-(b.x + b.w / 2)} ${CAM - (b.y + b.h)})" fill="#2d2a32" stroke="#2d2a32" stroke-width="0">${(SUBJECT_ART[v.subject] || SUBJECT_ART.human).art}</g></g>`;
    const afW = (SUBJECT_ART[v.subject] || SUBJECT_ART.human).afW ?? b.w; // AF frame width: the subject's frame, not just its outline
    const af = { x: W / 2 - (afW * kS) / 2 - 4, y: H / 2 + (CAM - b.h) * kS - 4, w: afW * kS + 8, h: b.h * kS * 0.35 + 8 };

    // Twig near the lens, entering from the left edge.
    const fT = field(dTwig);
    const twig = `<g filter="url(#lzm-b-twig)"><g transform="${at(dTwig)}"><g transform="translate(${-halfW(dTwig)} ${-fT * 0.18}) scale(${fT / 60})">
      <path d="M-4 18Q8 10 16 4" stroke="${pal.indoor ? '#7a6a52' : '#3b2f22'}" stroke-width="1.2" fill="none"/>
      ${[0, 1, 2, 3, 4].map(i => { const x = 2 + i * 3.2, y = 15 - i * 2.6; return `<ellipse cx="${x}" cy="${y}" rx="3.4" ry="1.5" transform="rotate(${-30 + i * 9} ${x} ${y})" fill="${pal.leaves[i % 2]}"/>`; }).join('')}
    </g></g></g>`;

    const gain = 2 ** v.delta;
    const slope = v.cast.map(c => (c * gain) / (v.logView ? 8 : 1));
    const fn = (type, attrs) => ['R', 'G', 'B'].map((c, i) => `<feFunc${c} type="${type}" ${typeof attrs === 'function' ? attrs(i) : attrs}/>`).join('');
    const encode = v.logView
      ? `<feComponentTransfer>${fn('table', `tableValues="${LOG_TABLE}"`)}</feComponentTransfer><feColorMatrix type="saturate" values="0.6"/>`
      : `<feComponentTransfer>${fn('gamma', `amplitude="1" exponent="${1 / 2.2}" offset="0"`)}</feComponentTransfer>`;
    const ev = v.delta;
    const showEv = Math.abs(ev) >= 0.15;
    const blurDefs = [['hills', sd(dHills)], ['row', sd(dRow)], ['twig', sd(dTwig)]]
      .map(([id, x]) => `<filter id="lzm-b-${id}" filterUnits="userSpaceOnUse" x="-100" y="-100" width="${W + 200}" height="${H + 200}"><feGaussianBlur stdDeviation="${x}"/></filter>`).join('');

    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${v.label}">
      <defs>
        <clipPath id="lzm-frame"><rect width="${W}" height="${H}"/></clipPath>
        <linearGradient id="lzm-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${pal.sky[0]}"/><stop offset="1" stop-color="${pal.sky[1]}"/></linearGradient>
        <linearGradient id="lzm-ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${pal.ground[0]}"/><stop offset="1" stop-color="${pal.ground[1]}"/></linearGradient>
        <linearGradient id="lzm-cpl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c3e8a"/><stop offset="1" stop-color="#7c9ad0" stop-opacity=".2"/></linearGradient>
        ${pal.lights.map((c, i) => `<radialGradient id="lzm-bokeh-${i}"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="${c}" stop-opacity=".95"/><stop offset="1" stop-color="${c}" stop-opacity=".55"/></radialGradient>`).join('')}
        <filter id="lzm-grade" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}" color-interpolation-filters="sRGB">
          <feColorMatrix type="saturate" values="${(1 + (pal.indoor ? 0.05 : 0.35) * v.cpl).toFixed(3)}"/>
          <feComponentTransfer>${fn('gamma', 'amplitude="1" exponent="2.2" offset="0"')}</feComponentTransfer>
          <feComponentTransfer>${fn('linear', i => `slope="${slope[i]}" intercept="0"`)}</feComponentTransfer>
          ${encode}
        </filter>
        <filter id="lzm-grain" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}">
          <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="1" seed="3"/><feColorMatrix type="saturate" values="0"/>
        </filter>
        ${blurDefs}
      </defs>
      <g clip-path="url(#lzm-frame)">
        <g filter="url(#lzm-grade)">
          <rect width="${W}" height="${H / 2 + 1}" fill="url(#lzm-sky)"/>
          <rect y="${H / 2}" width="${W}" height="${H / 2}" fill="url(#lzm-ground)"/>
          ${!pal.indoor && v.cpl > 0 ? `<rect width="${W}" height="${H / 2}" fill="url(#lzm-cpl)" opacity="${(v.cpl * 0.55).toFixed(3)}" style="mix-blend-mode:multiply"/>` : ''}
          ${!pal.indoor ? `<g filter="url(#lzm-b-hills)"><path d="M0 101L0 87Q58 71 118 83.5T238 79.5T300 87.5L300 101Z" fill="${pal.hills}" opacity="${v.uv ? 0.92 : 0.8}"/></g>` : ''}
          <g filter="url(#lzm-b-row)"><g transform="${at(dRow)}">${row}</g></g>
          <g>${lights}</g>
          ${subject}
          ${twig}
        </g>
        ${v.noise > 0.01 ? `<rect width="${W}" height="${H}" filter="url(#lzm-grain)" opacity="${v.noise.toFixed(3)}" style="mix-blend-mode:overlay"/>` : ''}
        <g stroke="#fff" stroke-opacity=".25" stroke-width=".4">
          <line x1="${W / 3}" y1="0" x2="${W / 3}" y2="${H}"/><line x1="${W * 2 / 3}" y1="0" x2="${W * 2 / 3}" y2="${H}"/>
          <line x1="0" y1="${H / 3}" x2="${W}" y2="${H / 3}"/><line x1="0" y1="${H * 2 / 3}" x2="${W}" y2="${H * 2 / 3}"/>
        </g>
        ${af.w < W * 1.2 ? `<rect class="lzm-af" x="${af.x.toFixed(2)}" y="${af.y.toFixed(2)}" width="${af.w.toFixed(2)}" height="${af.h.toFixed(2)}" fill="none" stroke="#3ee07a" stroke-width="1"/>` : ''}
        <rect y="${H - 14}" width="${W}" height="14" fill="#000" opacity=".55"/>
        <text class="lzm-exp" x="5" y="${H - 4.5}" fill="#fff" font-size="6.5" ${MONO}>${v.shutterLabel}  F${v.n.toFixed(1)}  ISO ${v.isoLabel}</text>
        <g transform="translate(${W / 2 + 18} ${H - 7})">
          ${[-3, -2, -1, 0, 1, 2, 3].map(i => `<line x1="${i * 7}" y1="${i === 0 ? -4 : -2.5}" x2="${i * 7}" y2="0" stroke="#fff" stroke-width=".6"/>`).join('')}
          <line x1="-21" y1="0" x2="21" y2="0" stroke="#fff" stroke-width=".5"/>
          <path class="lzm-meter" data-ev="${clamp(ev, -3, 3).toFixed(3)}" d="M${(clamp(ev, -3, 3) * 7).toFixed(3)} 1l-2 3h4z" fill="${Math.abs(ev) > 3 ? '#ff5a5a' : '#ffd34d'}"/>
        </g>
        <text class="lzm-af-label" x="${W - 5}" y="${H - 4.5}" fill="#fff" font-size="6.5" text-anchor="end" ${MONO}>AF ${v.afLabel}</text>
        ${v.filterTag ? `<text class="lzm-filters" x="5" y="${v.recording ? 20 : 10}" fill="#9fd8ff" font-size="6" stroke="#000" stroke-width=".25" ${MONO}>${v.filterTag}</text>` : ''}
        ${v.recording ? `<g ${MONO}><circle cx="9" cy="8" r="3" fill="#ff3b3b"/><text class="lzm-rec" x="15" y="10.5" fill="#fff" font-size="7" stroke="#000" stroke-width=".25">REC</text></g>` : ''}
        ${showEv ? `<text class="lzm-ev" x="${W - 5}" y="9" fill="${Math.abs(ev) > 3 ? '#ff7a7a' : '#fff'}" font-size="7" text-anchor="end" ${MONO} stroke="#000" stroke-width=".25">${ev > 0 ? '+' : ''}${ev.toFixed(1)} EV</text>` : ''}
        ${v.profileTag ? `<text class="lzm-profile" x="${W - 5}" y="${showEv ? 19 : 9}" fill="#ffcf6b" font-size="6" text-anchor="end" stroke="#000" stroke-width=".25" ${MONO}>${v.profileTag}</text>` : ''}
      </g>
    </svg>`;
  }

  return { render, el: box };
}
