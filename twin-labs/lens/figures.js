// Hand-drawn silhouettes for the side diagram and the monitor, as SVG paths.
// Units are inches. Every subject is drawn inside a box of its own height: y = 0 at the top of the
// box, y = height at the ground, x = 0 at the subject's front (the focus plane), facing left
// towards the camera. The photographer faces right with the front of the lens at x = 0, y = 14.3.

// Blooms on a golden-angle spiral, with leaves sticking out round the rim.
const BOUQUET = (() => {
  const cx = -8, cy = 11, R = 5.6, out = [];
  for (let i = 0; i < 110; i++) {
    const t = i * 2.39996, r = R * Math.sqrt((i + 0.5) / 110);
    out.push(`<circle cx="${(cx + r * Math.cos(t)).toFixed(2)}" cy="${(cy + r * 0.86 * Math.sin(t)).toFixed(2)}" r="${(0.55 + ((i * 7) % 5) * 0.09).toFixed(2)}"/>`);
  }
  for (let i = 0; i < 11; i++) {
    const t = -3.1 + i * 0.27 + ((i * 13) % 7) * 0.03, L = R + 0.3 + ((i * 5) % 4) * 0.25, x = cx + L * Math.cos(t), y = cy + L * 0.86 * Math.sin(t);
    out.push(`<ellipse cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" rx="${(0.9 + (i % 3) * 0.3).toFixed(2)}" ry=".3" transform="rotate(${((t * 180) / Math.PI).toFixed(1)} ${x.toFixed(2)} ${y.toFixed(2)})"/>`);
  }
  return out.join('');
})();

/** The woman holding a bouquet (72 in tall). */
const WOMAN = `
<path d="M2.6 .6C4.8 .2 7.2 1.6 7 4.4C6.9 6 6.2 7 6.6 8.6C7 9.6 6 10.2 5.2 10L5.4 11C7.2 11.4 7.8 13 7.4 16C7 19 6 21.5 6.2 24C7 26.5 8.6 28 8.6 31C8.8 36 9.4 44 10.6 52C11.6 58 12.8 64 13.4 68.6C13.6 70 13 71.2 11.6 71.4L9 71.4C8.2 71.4 8.4 70.6 9 70.2C8.6 64 7.4 57 6.2 50L5.6 46C5.2 52 5 60 5.2 69C5.3 70.6 4.8 71.6 3.6 71.6L-.6 71.6C-1.8 71.6-1.8 70.6-.6 70C.2 69.4.6 68.8.6 67C.4 58 .6 48 .8 40C1 34 .6 31 1.2 28C1.6 26 1.6 24 1.4 22C1 19-.4 17.4-.2 15.4C0 13.6.8 12.4 1.6 11.6C2 11 2.2 10.2 2 9.6C1.2 9.4.6 9 .6 8.2C.2 8 .4 7.4.2 7C-.2 6.6 0 6.2-.4 5.8C-.8 5.4-.2 5 0 4.6C0 3.6.2 2.2 1 1.4C1.4 1 2 .7 2.6 .6Z"/>
<path d="M3 12.2C5.6 11.4 6.6 13.2 6.4 16L6 21.4C5.9 23.2 5 24.4 3.6 24.8L-1.8 25.6C-3 25.8-3.6 24.6-2.8 23.8L-1.6 23.4L3.4 22.2L3.6 16.4C3.6 14.6 2.6 13.4 3 12.2Z"/>
<path d="M-1.2 26.2L-13.6 14.2Q-9 9.6-2.8 11.8Z"/>
<g>${BOUQUET}</g>
<path d="M-1.6 25.6C-3.4 27.6-1 28.6-2.6 30.6C-3.4 31.6-2.4 32.4-1.6 31.8M-.8 25.8C.4 27.8-1 29.4.4 30.4" fill="none" stroke-width=".45" stroke-linecap="round"/>`;

/** Someone typing at a desk on an office chair (54 in tall). */
const DESK = `
<path d="M1.2 .6C3.6-.2 6.2 1.2 5.8 4.2C5.6 6 4.8 7 4.6 8L4.8 9C7.4 9.4 8.4 11.6 8 15C7.6 19 7.4 24 7.8 29C8 31 7.4 32.2 6 32.4L-3.4 33.2C-4.6 33.4-5.2 34.4-5.2 35.6L-5.6 51.6C-5.6 52.4-5 53-4.2 53.2L-9.6 53.6C-10.6 53.6-10.6 52.6-9.6 52.2C-8.4 51.8-7.8 51.4-7.8 50.4L-8.4 34.2C-8.4 31-6.6 29.4-4 29L1.6 28.2C1 26 .4 22 .2 18C0 15 .2 12 .8 10.8C1.2 10 1.4 9 1 8.4C.4 8.2-.2 7.6 0 6.8C-.4 6.4-.2 6-.6 5.6C-.4 5-.2 4.6-.2 4.2C-.2 2.8.2 1.2 1.2 .6Z"/>
<path d="M2.6 10.4C5 9.6 5.8 11.6 5.4 14L4.8 21.8C4.6 23.8 3.6 24.6 2.4 24.6L-3.4 27.4C-4.4 27.8-5 26.8-4.2 26.2L1.8 22L2.6 14.2C2.8 12.6 2 11.4 2.6 10.4Z"/>
<path d="M-17 28.6H1.4V30H-17Z"/>
<path d="M-15.6 30H-14.2V54H-15.6Z"/>
<path d="M-13.4 7.2L-11.8 6.8L-8.8 21.6L-10.4 22Z"/>
<path d="M-10.2 21.4L-9.2 21.4L-8.6 27.4L-6.6 28.6H-13.2L-10.6 27.4Z"/>
<path d="M-6.2 27.8H-.6V28.6H-6.2Z"/>
<path d="M8.8 18.2L9.8 18.4L10.2 31.4C10.2 33 9.2 34 7.8 34H1.8C1.2 34 1.2 32.6 1.8 32.6H8.4C8.9 32.6 9.1 32.2 9.1 31.6Z"/>
<path d="M4.8 34H6.4V48.6L11.4 51.2C12 51.6 11.6 52.4 11 52.1L5.6 49.6L.2 52.1C-.4 52.4-.8 51.6-.2 51.2L4.8 48.6Z"/>
<circle cx="-.2" cy="52.9" r=".9"/><circle cx="11.2" cy="52.9" r=".9"/><circle cx="5.6" cy="53.1" r=".8"/>`;

/** A small dog sitting, bat-eared (20 in tall). */
const SMALL_DOG = `
<path d="M1.2 3.2L.6 1L2.8.4C3.4 1.4 3.6 2.6 3.6 3.4L4.6 3.4L5.4.8C6.2 2 6.4 3.4 6 4.8C6.6 6.4 7.2 8 8.8 9.4C11.4 11 12.6 13.4 12.4 16.4C12.4 18 12 19.4 10.8 19.8L6.2 19.8C5.6 19.8 5.4 19.2 5.8 18.8C6.4 18.4 6.8 17.4 6.4 16.6L4.4 16.8L4.2 19.2C4.2 19.8 3.6 20 2.4 20L1.2 20C.6 20 .6 19.2 1.2 19L2.4 18.8L2.4 12C2 10.6 1.4 9.4 1.6 8.6C.6 8.4-.4 7.6-.6 6.6C-1 6-.8 5-.2 4.8C.2 4 .6 3.4 1.2 3.2Z"/>
<path d="M12 18.4C13.2 18 13.8 17 13.6 16.2C14.4 16.8 14.2 18.6 12.6 19.4Z"/>`;

/** A medium, long-coated herding dog standing (30 in tall). */
const MEDIUM_DOG = `
<path d="M-1 6.6C.6 5.4 2.6 4.4 4 3.6C4.4 2.2 5.2 1.2 6 .6L6.6 0L7.6 2.4C9.4 3.4 10.4 5 11 7C12 8.6 13.4 9 15.4 9.2C20 9.6 24 9.6 26.4 11.6C28.4 13.2 29 15.6 28.8 18C29.6 19.6 30.2 21.4 29.4 23L30.2 24L29 24.4L29.6 25.6L28.2 25.4C27.4 24.4 27.2 23 27 22C27.8 24 28 26 27.2 27.4L27.6 29.4C27.6 30 27 30 26 30L24.8 30C24.4 29.6 24.8 29.2 25.4 29L25.6 27.2C24.6 25.6 24 24 24.2 22.4L23.2 23.4L22.6 22.2L21.6 23.4L21 22L20 23.2L19.4 21.8L18.2 22.8L17.6 21.6L16.4 22.4L15.6 21.4L15 21.6L15.2 28.6C15.2 29.6 14.8 30 13.8 30L12.4 30C12 29.6 12.4 29.2 13 29L13 23.6L11.6 23.2L11.8 28.8C11.8 29.6 11.4 30 10.4 30L9 30C8.6 29.6 9 29.2 9.6 29L9.4 22.4L8.4 21.6L8.8 20.4L7.6 19.6L8 18.4L6.8 17.4L7.2 16.2L6.2 15L6.6 13.8L5.8 12.6L6 11.2C5.4 9.8 4.6 8.8 3.6 8.4C2 8 .6 7.6-.6 7.4C-1.2 7.2-1.4 6.8-1 6.6Z"/>
<path d="M22.4 22.8C22.6 25 22.4 27 22 28.8C22 29.6 21.4 30 20.4 30L19.4 30C19 29.6 19.4 29.2 20 29L20.2 23Z"/>`;

/** A large feathered gun dog standing, head up (40 in tall). */
const LARGE_DOG = `
<path d="M-1.8 6.2C-.6 4.6 1.6 3.4 3.6 2.8C4.6 1.2 6.4.4 8 .6C9.8.8 11 2.2 11.4 4.2C12.2 7.6 13.4 11 15.6 13.4C18.6 15.4 22 15.2 26 15C30 14.8 33.6 15.4 36 17.6C38 19.2 39.8 21.6 41.4 23.8L43.6 26.2L41.8 26L42.8 27.6L40.8 26.8L41 28.2L39.4 27C38 25.8 37 24.2 36.4 23.4C37 26.6 37.8 30.4 37.4 33C37 34.8 36.4 36.6 36.6 38.4C37.2 39.4 36.6 40 35.4 40L33.2 40C32.8 39.4 33.6 39 34.4 38.8L34.6 34C34.4 31.8 33 29.4 31.4 27.6C27 26.6 22 27.2 17 27.8L16.2 29L15.2 27.8L14.2 29.2L13.2 28L12.2 29L11.4 28.4L10.8 38.2C10.8 39.6 10.2 40 9 40L7.2 40C6.8 39.4 7.4 39 8.2 38.8L8.2 28C6.6 26 5.6 23 5.2 20C4.8 16.6 4.6 12.6 3.8 10C3.2 8.6 2 8 .6 7.6C-.6 7.2-1.6 7-1.9 6.7C-2.1 6.5-2 6.3-1.8 6.2Z"/>
<path d="M13.4 28.6L14 38.4C14 39.4 13.4 40 12.4 40L11.4 40C11 39.6 11.4 39.1 12 38.9L11.8 28.8Z"/>
<path d="M30.8 27.4C31.8 29.6 32.4 31.8 32 34C31.8 35.6 31.4 37 31.6 38.6C32 39.4 31.4 40 30.4 40L28.8 40C28.4 39.6 28.8 39.1 29.6 38.9L29.8 34.2C29.8 31.8 29 29.6 28.2 27.6Z"/>
<path d="M8 1.8C10.4 2 11.4 4.4 11.2 7.2C11 9.4 9.8 10.4 8.8 9.6C7.8 7.8 7.4 4.6 8 1.8Z"/>`;

/** The photographer, leaning into the shot with a camera at eye level. */
const PHOTOGRAPHER = `
<path d="M-14.2 7.78C-13.8 6.44-11.6 5.91-9.6 6.18C-8.4 6.31-7.8 6.85-7.6 7.52L-5.6 7.92C-5.4 8.25-6 8.45-7.4 8.32L-7.2 11L-6.6 10.6L-4.6 10.6L-4.2 11L-2.8 11L-2.8 12.4L0 12.4L0 16.2L-2.8 16.2L-2.8 17.2L-6.6 17.2C-7.6 19.6-9 22.2-10.8 24.4C-11.8 25.4-13 25-13.6 24C-14.4 23.4-15.4 23-16.2 23.2C-16 27-16.2 31-16.8 34.6C-14 38-12.6 41-12.8 44C-13.2 52-14 60-14.4 68L-14.4 69.4C-12 69.6-9.4 70-9 71C-9 71.8-10 72-11 72L-17.6 72C-18 71.4-17.8 70.4-17.4 69.6C-17.2 62-16.8 54-17.4 47C-18.4 44-19.8 42.6-21.4 43C-24 48-28 54-32 59C-35 63-36.4 66.4-36.6 68.6C-35.2 69.4-33.6 70.2-33.6 71.2C-33.6 71.9-34.6 72-35.6 72L-41.2 72C-41.6 71.4-41.4 70.2-40.6 69C-38.6 65-35.6 60-31.6 54.6C-29 51-26.8 47-26.4 42C-26.8 38-27.2 35-26.6 32C-26.4 26-25 19-22.6 14.4C-21.4 12-19.4 10.73-17 10.46C-15.8 10.33-15 9.66-14.8 8.99C-14.6 8.45-14.4 8.05-14.2 7.78Z"/>
<path d="M-12.6 12.6C-10.6 13.2-8.8 14.6-7.8 16.6L-9.4 17.6C-10.4 16-11.6 15-13.2 14.4Z" class="lz-ph-gap"/>`;

/** Subjects: drawing and the height of their box in inches. */
export const SUBJECT_ART = {
  human: { art: WOMAN, h: 72, afW: 44.3 },
  desk: { art: DESK, h: 54, afW: 45.7 },
  smallDog: { art: SMALL_DOG, h: 20, afW: 11.5 },
  mediumDog: { art: MEDIUM_DOG, h: 30, afW: 27 },
  largeDog: { art: LARGE_DOG, h: 40, afW: 54.5 },
};

export const subjectSvg = id => (SUBJECT_ART[id] || SUBJECT_ART.human).art;
export const photographerSvg = () => PHOTOGRAPHER;

/** A short ultra-wide lens with a bulging front element. */
export const LENS_WIDE = `<svg viewBox="0 0 80 56" class="lz-lensart" aria-hidden="true">
  <rect x="6" y="14" width="10" height="28" rx="2" class="lz-la-metal"/>
  <rect x="14" y="10" width="30" height="36" rx="4" class="lz-la-body"/>
  <g class="lz-la-grip">${[18, 22, 26, 30, 34, 38].map(x => `<rect x="${x}" y="10" width="2" height="36"/>`).join('')}</g>
  <path d="M44 8 h8 a20 20 0 0 1 0 40 h-8 z" class="lz-la-body"/>
  <path d="M52 12 a16 16 0 0 1 0 32" class="lz-la-glass"/>
  <path d="M55 18 a10 10 0 0 1 0 20" class="lz-la-shine"/>
  <rect x="14" y="24" width="30" height="2" class="lz-la-ring"/>
</svg>`;

/** A long white telephoto zoom with a tripod foot and hood. */
export const LENS_TELE = `<svg viewBox="0 0 120 56" class="lz-lensart" aria-hidden="true">
  <rect x="4" y="18" width="8" height="20" rx="2" class="lz-la-metal"/>
  <rect x="11" y="15" width="30" height="26" rx="3" class="lz-la-white"/>
  <rect x="40" y="13" width="34" height="30" rx="3" class="lz-la-white"/>
  <g class="lz-la-grip">${[44, 48, 52, 56, 60, 64].map(x => `<rect x="${x}" y="13" width="2" height="30"/>`).join('')}</g>
  <rect x="73" y="10" width="20" height="36" rx="3" class="lz-la-white"/>
  <rect x="92" y="7" width="22" height="42" rx="3" class="lz-la-body"/>
  <rect x="36" y="15" width="2" height="26" class="lz-la-ring"/>
  <path d="M24 41 v6 h14 v-6" class="lz-la-metal"/>
  <rect x="20" y="47" width="22" height="4" rx="1.5" class="lz-la-metal"/>
  <ellipse cx="113" cy="28" rx="2.5" ry="17" class="lz-la-glass"/>
</svg>`;
