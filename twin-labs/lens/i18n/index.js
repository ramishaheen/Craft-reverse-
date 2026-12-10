// Lens Lab interface language. English is the base; every other language is merged over it.

import EN from './en.js';
import * as store from '../../js/core/store.js';

export const LANGS = [
  { code: 'de', label: 'Deutsch' },
  { code: 'bs', label: 'Bosanski' },
  { code: 'sr', label: 'Srpski' },
  { code: 'sq', label: 'Shqip' },
  { code: 'en', label: 'English' },
  { code: 'tr', label: 'Türkçe' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
  { code: 'ru', label: 'Русский' },
  { code: 'ja', label: '日本語' },
  { code: 'zh', label: '中文（普通话）' },
  { code: 'ko', label: '한국어' },
];

let lang = 'en';
let dict = EN;

const merge = (base, over) => {
  const out = { ...base };
  for (const [k, v] of Object.entries(over || {})) out[k] = v && typeof v === 'object' ? { ...base[k], ...v } : v;
  return out;
};

export const currentLang = () => lang;

/** Language to start with: saved choice, then the browser's, then English. */
export function initialLang() {
  const saved = store.get('lens:lang', null);
  if (saved && LANGS.some(l => l.code === saved)) return saved;
  const nav = (navigator.language || 'en').slice(0, 2).toLowerCase();
  return LANGS.some(l => l.code === nav) ? nav : 'en';
}

export async function setLang(code) {
  const ok = LANGS.some(l => l.code === code) ? code : 'en';
  lang = ok;
  if (ok === 'en') dict = EN;
  else {
    try { dict = merge(EN, (await import(`./${ok}.js`)).default); }
    catch { dict = EN; lang = 'en'; }
  }
  store.set('lens:lang', lang);
  return lang;
}

/** Translate a dotted key, filling {x} and {y}. */
export function t(key, x, y) {
  const dot = key.indexOf('.'); // only the first dot separates a group (sensor ids contain dots)
  const parts = dot < 0 ? [key] : [key.slice(0, dot), key.slice(dot + 1)];
  let v = dict;
  for (const p of parts) v = v?.[p];
  if (v == null) { v = EN; for (const p of parts) v = v?.[p]; }
  if (typeof v !== 'string') return key;
  return v.replace('{x}', x ?? '').replace('{y}', y ?? '');
}
