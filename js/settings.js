// Card design, printer settings and saved logos, kept in this browser only.
import { CARD_TEXT, validityLine } from './i18n.js';
import { GEN_DEFAULTS, startText } from './generate.js';

import { DEFAULT_PALETTE, cardColours } from './palette.js';

const CARD_COLOURS = cardColours(DEFAULT_PALETTE);

const BASE = Object.freeze({
  uiLang: 'en',
  theme: 'auto', // 'auto' (follow the system) | 'light' | 'dark'
  lang: 'en', // card language
  validity: { d: 0, h: 8, m: 0 },
  accent: CARD_COLOURS.accent, // the card colours follow the logo's colours
  ink: CARD_COLOURS.ink,
  logo: 'none', // 'none' or the id of a saved logo
  logoStyle: 'dither', // 'dither' | 'threshold'
  qr: false,
  ssid: 'Guest_WiFi',
  wifiKey: '',
  // Printer
  labelSize: '103x78', // Zebra label size: '103x78' | '90x50' (the printers are all 203 dpi)
  darkness: 15,
  speed: '',
  offsetX: 0, // mm
  offsetY: 4.5, // mm
  copies: 1,
  output: 'zebra', // 'zebra' | 'a4'
  a4Paper: 'plain', // A4 paper: 'plain' (90 x 50 with cut lines) | 'cards85' (pre-cut 85 x 54 card sheet)
  // Moves everything on an A4 sheet, in mm, to make up for a printer. 0 by default: with the
  // accent line inside the card (2026-12-21) a small offset no longer shows.
  a4OffsetX: 0,
  a4OffsetY: 0,
  addTab: 'file', // how vouchers are added: 'file' | 'type' | 'gen'
  gen: GEN_DEFAULTS, // random code generator options
});

/** The card texts for a language, with the validity line filled in. */
export function cardTextFor(lang, validity) {
  return { ...CARD_TEXT[lang], subtitle: validityLine(lang, validity) };
}

export function defaults(lang = 'en') {
  return { ...BASE, uiLang: lang, lang, ...cardTextFor(lang, BASE.validity) };
}

const KEY = 'wifi-voucher-cards.settings.v1';
const LIST_KEY = 'wifi-voucher-cards.vouchers.v1';
const LOGOS_KEY = 'wifi-voucher-cards.logos.v1';

function safe(fn, fallback) {
  try {
    return fn();
  } catch {
    return fallback;
  }
}

export function loadSettings(detectedLang) {
  const saved = safe(() => JSON.parse(localStorage.getItem(KEY) || 'null'), null);
  if (!saved) return defaults(detectedLang);
  const s = { ...defaults(saved.lang || 'en'), ...saved };
  // Older versions kept a single uploaded logo in the settings.
  if (s.customLogo) {
    const id = addLogo('My logo', s.customLogo);
    if (s.logo === 'custom') s.logo = id || 'none';
    delete s.customLogo;
  }
  // The built-in company logos were removed; their card colours go with them.
  if (s.logo === 'custom' || s.logo === 'builtin' || s.logo === 'builtin-cpw') s.logo = 'none';
  const OLD_COLOURS = { '#7dba00/#002e63': 1, '#58595b/#710030': 1 };
  if (OLD_COLOURS[`${String(s.accent).toLowerCase()}/${String(s.ink).toLowerCase()}`] && s.logo === 'none') {
    s.accent = BASE.accent;
    s.ink = BASE.ink;
  }
  if (!String(s.ssid || '').trim()) s.ssid = BASE.ssid;
  // Only 203 dpi printers are used, so the resolution setting is gone.
  delete s.dpi;
  if (!['90x50', '103x78'].includes(s.labelSize)) s.labelSize = BASE.labelSize;
  if (!['plain', 'cards85'].includes(s.a4Paper)) s.a4Paper = BASE.a4Paper;
  s.gen = { ...GEN_DEFAULTS, ...(saved.gen || {}) };
  // The first number is kept as typed text now; an old saved number keeps printing with 4 digits.
  s.gen.start = startText(s.gen.start);
  // Earlier versions used capitalised labels; move untouched ones to the new defaults.
  const OLD_LABELS = { USERNAME: 1, PASSWORD: 1, 'ΟΝΟΜΑ ΧΡΗΣΤΗ': 1, ΚΩΔΙΚΟΣ: 1, UTILIZATOR: 1, PAROLĂ: 1, 'ID χρήστη': 1, Κωδικός: 1, 'ID utilizator': 1, Parolă: 1 };
  const OLD_TITLES = { 'Guest Wi-Fi': 1, 'Wi-Fi Επισκεπτών': 1, 'Wi-Fi Vizitatori': 1 };
  if (OLD_TITLES[s.title]) s.title = CARD_TEXT.en.title;
  if (s.footer === 'Συνδεθείτε στο δίκτυο επισκεπτών και εισέλθετε με τα παραπάνω στοιχεία.') s.footer = CARD_TEXT.el.footer;
  if (OLD_LABELS[s.userLabel]) s.userLabel = CARD_TEXT[s.lang]?.userLabel || CARD_TEXT.en.userLabel;
  if (OLD_LABELS[s.passLabel]) s.passLabel = CARD_TEXT[s.lang]?.passLabel || CARD_TEXT.en.passLabel;
  // The default validity went from 12 to 8 hours; move the old default over once.
  if (!saved.v8h) {
    const v = s.validity || {};
    if (!v.d && v.h === 12 && !v.m) s.validity = { ...BASE.validity };
    s.v8h = true;
  }
  // New Zebra defaults (2026-10-20): 103 x 78 mm labels, darkness 15, shifted down 4.5 mm.
  // Applied once to settings saved before then; after that the browser keeps whatever is chosen.
  if (!saved.zebra103) {
    s.labelSize = BASE.labelSize;
    if (s.darkness === '' || s.darkness == null) s.darkness = BASE.darkness;
    if (!s.offsetY) s.offsetY = BASE.offsetY;
    s.zebra103 = true;
  }
  // The A4 shift went from the office printer's correction (-2.7 / -0.6, then -2.2 / -0.3 mm)
  // back to 0; move untouched old defaults once, keep values someone typed.
  if (!saved.a4shift0) {
    const old = `${s.a4OffsetX}/${s.a4OffsetY}`;
    if (old === '-2.7/-0.6' || old === '-2.2/-0.3') {
      s.a4OffsetX = BASE.a4OffsetX;
      s.a4OffsetY = BASE.a4OffsetY;
    }
    s.a4shift0 = true;
  }
  // -2.2 / -0.3 mm is now built into the A4 position (shift 0 prints there), so a typed
  // -2.2 / -0.3 would move it twice; turn it into 0 once.
  if (!saved.a4base) {
    if (`${s.a4OffsetX}/${s.a4OffsetY}` === '-2.2/-0.3') {
      s.a4OffsetX = 0;
      s.a4OffsetY = 0;
    }
    s.a4base = true;
  }
  // Uppercase letters (ABC) became part of the default codes; turn them on once.
  if (!saved.genUp) {
    s.gen.upper = true;
    s.genUp = true;
  }
  // The validity line always follows the menu.
  s.subtitle = validityLine(s.lang, s.validity);
  return s;
}

export function saveSettings(s) {
  safe(() => localStorage.setItem(KEY, JSON.stringify(s)));
}

/** Vouchers are kept for this tab only (cleared when the tab closes). */
export function loadVouchers() {
  return safe(() => JSON.parse(sessionStorage.getItem(LIST_KEY) || '[]'), []);
}

export function saveVouchers(list) {
  safe(() => sessionStorage.setItem(LIST_KEY, JSON.stringify(list)));
}

// ---------- saved logos ----------

/** @returns {Array<{id: string, name: string, data: string, palette?: object|null}>} */
export function listLogos() {
  const saved = safe(() => JSON.parse(localStorage.getItem(LOGOS_KEY) || '[]'), []);
  return Array.isArray(saved) ? saved : [];
}

export function findLogo(id) {
  return listLogos().find((l) => l.id === id) || null;
}

function storeLogos(list) {
  try {
    localStorage.setItem(LOGOS_KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

/** Saves a logo (with its colours) and returns its id, or null when the browser has no room left. */
export function addLogo(name, data, palette) {
  const saved = listLogos();
  const existing = saved.find((l) => l.data === data);
  if (existing) return existing.id;
  const id = 'logo-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const logo = { id, name: String(name || 'Logo').slice(0, 60), data, trimmed: true };
  if (palette !== undefined) logo.palette = palette;
  saved.push(logo);
  return storeLogos(saved) ? id : null;
}

/** Changes some fields of a saved logo. */
export function updateLogo(id, patch) {
  storeLogos(listLogos().map((l) => (l.id === id ? { ...l, ...patch } : l)));
}

/** Remembers the colours found in a saved logo. */
export function setLogoPalette(id, palette) {
  updateLogo(id, { palette });
}

export function deleteLogo(id) {
  storeLogos(listLogos().filter((l) => l.id !== id));
}
