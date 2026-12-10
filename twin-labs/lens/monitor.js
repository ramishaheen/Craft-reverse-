// "What you see on the monitor": a small camera-eye view of the scene. The subject stands at the
// focus distance, string lights hang ~2 m behind it, a row of trees (or a curtain indoors) ~4.5 m
// behind, hills far away and a twig close to the lens. Each layer is blurred by the size of its
// blur disc, the string lights turn into bokeh, and exposure / white balance / ISO grade the image.

import { SUBJECTS } from './data.js';
import { subjectSvg, SUBJECT_SPAN, POSE_LENS } from './figures.js';
import { blurDisc, clamp } from './optics.js';

const W = 300, H = 200;
const MONO = 'font-family="ui-monospace, \'Geist Mono\', Menlo, monospace"';

export function createMonitor(host) {
  const box = document.createElement('div');
  box.className = 'lz-monitor-screen';
  host.append(box);

  /**
   * v: { f, n, coc, s, sensorH, subject, pal, delta, cast, noise, shutterLabel, isoLabel,
   *      recording, cpl, uv, filterTag, logView, profileTag, afLabel, label }
   */
  function render(v) {
    const sub = SUBJECTS[v.subject];
    const lens = POSE_LENS[sub.pose];
    const subH = sub.h / 10;
    const sCm = v.s / 10;
    const camH = lens.y;
    const aimH = subH * (v.subject.endsWith('Dog') ? 0.7 : 0.82);
    const opt = { f: v.f, n: v.n, coc: v.coc, s: v.s };
    const fieldH = d => (d * v.sensorH) / v.f; // cm of scene covered by the frame height at distance d
    const scale = d => H / fieldH(d);
    const sight = d => camH + ((aimH - camH) * d) / sCm;
    const sy = (d, y) => H / 2 + (sight(d) - y) * scale(d);
    const blurPx = d => Math.min(80, (blurDisc(opt, d * 10) / v.sensorH) * H);
    const sd = d => blurPx(d) / 2.5;
    const pal = v.pal;

    const horizon = clamp(H / 2 + ((aimH - camH) / sCm) * H * (v.f / v.sensorH), -3000, 3000);
    const dHills = 10000, dRow = sCm + 457, dLights = sCm + 203, dTwig = Math.max(sCm * 0.4, 35);

    // Distant hills (outdoors only).
    let hills = '';
    if (!pal.indoor) {
      const k = scale(dHills), base = sy(dHills, 0);
      let d = `M-20 ${base + 2}`;
      for (let x = -20; x <= W + 20; x += 10) {
        const hc = 700 + 380 * Math.sin(x / 41 + 1) + 220 * Math.sin(x / 15.5);
        d += ` L${x} ${base - hc * k}`;
      }
      hills = `<g filter="url(#lzm-b-hills)"><path d="${d} L${W + 20} ${base + 2} Z" fill="${pal.hills}" opacity="${v.uv ? 0.93 : 0.8}"/></g>`;
    }

    // Background row: trees outdoors, curtain panels indoors.
    const kRow = scale(dRow), baseRow = sy(dRow, 0);
    const halfRow = W / 2 / kRow + 300;
    let row = '';
    if (pal.indoor) {
      const step = 90;
      let i = 0;
      for (let x = -Math.ceil(halfRow / step) * step; x <= halfRow && i < 90; x += step, i++) {
        row += `<rect x="${(W / 2 + x * kRow).toFixed(2)}" y="${(baseRow - 420 * kRow).toFixed(2)}" width="${(step * 0.98 * kRow).toFixed(2)}" height="${(420 * kRow + 400).toFixed(2)}" fill="${pal.rows[(i + 300) % 3]}"/>`;
      }
      row += `<rect x="-10" y="${(baseRow - 435 * kRow).toFixed(2)}" width="${W + 20}" height="${(15 * kRow).toFixed(2)}" fill="${pal.leaves[0]}" opacity=".8"/>`;
    } else {
      const step = 310;
      let i = 0;
      for (let x = -Math.ceil(halfRow / step) * step; x <= halfRow && i < 60; x += step, i++) {
        const j = Math.abs(Math.round(x / step));
        const tall = 470 + ((j * 53) % 180);
        const cx = W / 2 + (x + ((j * 71) % 90) - 45) * kRow;
        row += `<rect x="${(cx - 13 * kRow).toFixed(2)}" y="${(baseRow - tall * 0.48 * kRow).toFixed(2)}" width="${(26 * kRow).toFixed(2)}" height="${(tall * 0.48 * kRow).toFixed(2)}" fill="${pal.trunk}"/>`;
        row += `<ellipse cx="${cx.toFixed(2)}" cy="${(baseRow - tall * 0.66 * kRow).toFixed(2)}" rx="${((105 + (j % 3) * 18) * kRow).toFixed(2)}" ry="${(tall * 0.31 * kRow).toFixed(2)}" fill="${pal.rows[j % 3]}"/>`;
      }
    }

    // String lights: a sagging line of bulbs; out of focus they become discs.
    const kL = scale(dLights);
    const halfL = W / 2 / kL + 40;
    const stepL = Math.max(38, (halfL * 2) / 150);
    const bulb = Math.max(2.2 * kL, 0.6);
    const disc = Math.max(bulb, blurPx(dLights) / 2);
    const alpha = clamp((bulb / disc) * 2.2, 0.25, 1) * pal.glow;
    let lights = '';
    let n = 0;
    for (let x = -halfL; x <= halfL && n < 160; x += stepL, n++) {
      const yCm = 235 - 22 * Math.cos((x / 270) * Math.PI);
      lights += `<circle cx="${(W / 2 + x * kL).toFixed(2)}" cy="${sy(dLights, yCm).toFixed(2)}" r="${disc.toFixed(2)}" fill="url(#lzm-bokeh-${n % pal.lights.length})" opacity="${alpha.toFixed(3)}"/>`;
    }

    // Subject.
    const kS = scale(sCm);
    const feetY = sy(sCm, 0);
    const subject = `<g transform="translate(${W / 2} ${feetY.toFixed(2)}) scale(${kS.toFixed(4)})" fill="#2c2932" stroke="#2c2932">${subjectSvg(v.subject, subH)}</g>`;
    const span = SUBJECT_SPAN[v.subject].map(u => u * subH / 100);
    const topY = sy(sCm, subH);
    const af = { x: W / 2 + span[0] * kS - 4, y: topY - 4, w: (span[1] - span[0]) * kS + 8, h: subH * kS * 0.36 + 8 };
    if (v.subject === 'desk') { af.x = W / 2 - 14 * subH / 100 * kS - 4; af.w = 34 * subH / 100 * kS + 8; }

    // Foreground twig near the lens, at the top-left corner.
    const twig = `<g filter="url(#lzm-b-twig)" transform="translate(-6 -4)">
      <path d="M0 34 Q22 22 48 8" stroke="${pal.indoor ? '#77684f' : '#3a2e21'}" stroke-width="2.4" fill="none"/>
      ${[0, 1, 2, 3, 4, 5].map(i => {
        const x = 6 + i * 7.5, y = 30 - i * 4.6;
        return `<ellipse cx="${x}" cy="${y}" rx="6.5" ry="2.6" transform="rotate(${-34 + i * 8} ${x} ${y})" fill="${pal.leaves[i % 2]}"/>`;
      }).join('')}</g>`;

    // Grading: decode gamma, apply exposure gain × colour cast in linear light, re-encode.
    const gain = 2 ** v.delta;
    const slope = v.cast.map(c => (c * gain / (v.logView ? 6 : 1)).toFixed(4)); // log keeps ~2.6 stops of headroom
    const logTable = Array.from({ length: 33 }, (_, i) => {
      const x = (i / 32) * 6;
      return (0.1 + 0.62 * (Math.log2(1 + 24 * x) / Math.log2(25))).toFixed(3);
    }).map(t => Math.min(1, Number(t))).join(' ');
    const fn = (type, attrs) => ['R', 'G', 'B'].map((c, i) => `<feFunc${c} type="${type}" ${typeof attrs === 'function' ? attrs(i) : attrs}/>`).join('');
    const encode = v.logView
      ? `<feComponentTransfer>${fn('table', `tableValues="${logTable}"`)}</feComponentTransfer><feColorMatrix type="saturate" values="0.62"/>`
      : `<feComponentTransfer>${fn('gamma', 'amplitude="1" exponent="0.4545" offset="0"')}</feComponentTransfer>`;

    const ev = v.delta;
    const meter = clamp(ev, -3, 3);
    const warn = Math.abs(ev) > 3;
    const blurDefs = [['hills', sd(dHills)], ['row', sd(dRow)], ['twig', sd(dTwig)]]
      .map(([id, s]) => `<filter id="lzm-b-${id}" filterUnits="userSpaceOnUse" x="-100" y="-100" width="${W + 200}" height="${H + 200}"><feGaussianBlur stdDeviation="${s.toFixed(2)}"/></filter>`).join('');
    const topTags = [];
    if (Math.abs(ev) >= 0.15) topTags.push(`<text x="${W - 5}" y="9.5" fill="${warn ? '#ff7d7d' : '#fff'}" font-size="7" text-anchor="end" ${MONO} stroke="#000" stroke-width=".25">${ev > 0 ? '+' : ''}${ev.toFixed(1)} EV</text>`);
    if (v.profileTag) topTags.push(`<text x="${W - 5}" y="${Math.abs(ev) >= 0.15 ? 19.5 : 9.5}" fill="#ffd27a" font-size="6" text-anchor="end" ${MONO} stroke="#000" stroke-width=".25">${v.profileTag}</text>`);

    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${v.label}">
      <defs>
        <clipPath id="lzm-frame"><rect width="${W}" height="${H}"/></clipPath>
        <linearGradient id="lzm-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${pal.sky[0]}"/><stop offset="1" stop-color="${pal.sky[1]}"/></linearGradient>
        <linearGradient id="lzm-ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${pal.ground[0]}"/><stop offset="1" stop-color="${pal.ground[1]}"/></linearGradient>
        <linearGradient id="lzm-cpl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c3e8c"/><stop offset="1" stop-color="#7c99cf" stop-opacity=".2"/></linearGradient>
        ${pal.lights.map((c, i) => `<radialGradient id="lzm-bokeh-${i}"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="${c}" stop-opacity=".95"/><stop offset="1" stop-color="${c}" stop-opacity=".5"/></radialGradient>`).join('')}
        <filter id="lzm-grade" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}" color-interpolation-filters="sRGB">
          <feColorMatrix type="saturate" values="${(1 + (pal.indoor ? 0.05 : 0.35) * v.cpl).toFixed(3)}"/>
          <feComponentTransfer>${fn('gamma', 'amplitude="1" exponent="2.2" offset="0"')}</feComponentTransfer>
          <feComponentTransfer>${fn('linear', i => `slope="${slope[i]}" intercept="0"`)}</feComponentTransfer>
          ${encode}
        </filter>
        <filter id="lzm-grain" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}">
          <feTurbulence type="fractalNoise" baseFrequency="1.5" numOctaves="1" seed="7"/><feColorMatrix type="saturate" values="0"/>
        </filter>
        ${blurDefs}
      </defs>
      <g clip-path="url(#lzm-frame)">
        <g filter="url(#lzm-grade)">
          <rect width="${W}" height="${H}" fill="url(#lzm-sky)"/>
          <rect x="-5" y="${horizon.toFixed(2)}" width="${W + 10}" height="${Math.max(0, H - horizon + 5).toFixed(2)}" fill="url(#lzm-ground)"/>
          ${!pal.indoor && v.cpl > 0 ? `<rect width="${W}" height="${clamp(horizon, 0, H).toFixed(2)}" fill="url(#lzm-cpl)" opacity="${(v.cpl * 0.55).toFixed(3)}" style="mix-blend-mode:multiply"/>` : ''}
          ${hills}
          <g filter="url(#lzm-b-row)">${row}</g>
          <g>${lights}</g>
          ${subject}
          ${twig}
        </g>
        ${v.noise > 0.01 ? `<rect width="${W}" height="${H}" filter="url(#lzm-grain)" opacity="${v.noise.toFixed(3)}" style="mix-blend-mode:overlay"/>` : ''}
        <g stroke="#fff" stroke-opacity=".25" stroke-width=".4">
          <line x1="${W / 3}" y1="0" x2="${W / 3}" y2="${H}"/><line x1="${W * 2 / 3}" y1="0" x2="${W * 2 / 3}" y2="${H}"/>
          <line x1="0" y1="${H / 3}" x2="${W}" y2="${H / 3}"/><line x1="0" y1="${H * 2 / 3}" x2="${W}" y2="${H * 2 / 3}"/>
        </g>
        ${af.w < W * 0.95 ? `<rect x="${af.x.toFixed(2)}" y="${af.y.toFixed(2)}" width="${af.w.toFixed(2)}" height="${af.h.toFixed(2)}" fill="none" stroke="#3ddf7a" stroke-width="1"/>` : ''}
        <rect y="${H - 14}" width="${W}" height="14" fill="#000" opacity=".55"/>
        <text x="5" y="${H - 4.5}" fill="#fff" font-size="6.5" ${MONO} xml:space="preserve">${v.shutterLabel}  F${v.n.toFixed(1)}  ISO ${v.isoLabel}</text>
        <g transform="translate(${W / 2 + 18} ${H - 7})">
          ${[-3, -2, -1, 0, 1, 2, 3].map(i => `<line x1="${i * 7}" y1="${i === 0 ? -4 : -2.5}" x2="${i * 7}" y2="0" stroke="#fff" stroke-width=".6"/>`).join('')}
          <line x1="-21" y1="0" x2="21" y2="0" stroke="#fff" stroke-width=".5"/>
          <path d="M${(meter * 7).toFixed(2)} 1 l-2 3 h4 z" fill="${warn ? '#ff5c5c' : '#ffd24c'}"/>
        </g>
        <text x="${W - 5}" y="${H - 4.5}" fill="#fff" font-size="6.5" text-anchor="end" ${MONO}>AF ${v.afLabel}</text>
        ${v.recording ? `<g ${MONO}><circle cx="9" cy="8" r="3" fill="#ff3b3b"/><text x="15" y="10.5" fill="#fff" font-size="7" stroke="#000" stroke-width=".25">REC</text></g>` : ''}
        ${v.filterTag ? `<text x="5" y="${v.recording ? 20 : 10}" fill="#a0d8ff" font-size="6" stroke="#000" stroke-width=".25" ${MONO}>${v.filterTag}</text>` : ''}
        ${topTags.join('')}
      </g>
    </svg>`;
  }

  return { render, el: box };
}
