// How long each voucher is valid. A voucher can carry its own validity:
//  - `valid`: a duration {d, h, m} ("3 days"), typed in or read from a file, or
//  - `until`: an expiry date ("2027-03-09T13:44:16", local time) read from a PDF or typed in.
//    The card then says how long is left when it is printed ("Valid for 12 days").
// Without either, the card uses the "Valid for" menu.
// Pure functions only, so they can be tested in Node.

import { parseDuration } from './parse.js';

const pad = (n) => String(n).padStart(2, '0');

/** A Date -> "2027-03-09T13:44:16" in local time (what we store). */
export const localIso = (dt) =>
  `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}:${pad(dt.getSeconds())}`;

/**
 * Reads a date (and optional time) from text, in local time. Returns "YYYY-MM-DDTHH:MM:SS" or null.
 * Understands 2027-03-09 13:44:16, 2027/03/09, 09/03/2027 14:00, 9.3.2027 and 09-03-2027
 * (day before month, as in Greece and Romania, unless the first number can only be a month).
 * A date without a time means the end of that day.
 */
export function parseDate(s) {
  if (!s) return null;
  const str = String(s).trim();
  let y, mo, d;
  let m = str.match(/(?<!\d)(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)/);
  if (m) [y, mo, d] = [+m[1], +m[2], +m[3]];
  else {
    m = str.match(/(?<!\d)(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})(?!\d)/);
    if (!m) return null;
    [d, mo, y] = [+m[1], +m[2], +m[3]];
    if (mo > 12 && d <= 12) [d, mo] = [mo, d]; // 12/31/2027
  }
  const rest = str.slice(m.index + m[0].length);
  const tm = rest.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([ap]\.?m\.?)?/i);
  let hh = 23;
  let mi = 59;
  let ss = 59;
  if (tm) {
    hh = +tm[1];
    mi = +tm[2];
    ss = tm[3] ? +tm[3] : 0;
    const ap = (tm[4] || '').toLowerCase()[0];
    if (ap === 'p' && hh < 12) hh += 12;
    if (ap === 'a' && hh === 12) hh = 0;
  }
  const dt = new Date(y, mo - 1, d, hh, mi, ss);
  // Reject impossible dates like 31/02 (Date would roll them over).
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d || hh > 23 || mi > 59 || ss > 59) return null;
  return localIso(dt);
}

/** An expiry text from a file -> {until} for a date, {valid} for a duration, or null. */
export function parseExpiry(s) {
  const until = parseDate(s);
  if (until) return { until };
  const valid = parseDuration(s);
  return valid ? { valid } : null;
}

const UNIT_WORDS = [
  ['d', /^(?:d|days?|μ|μέρ(?:α|ες)?|μερ(?:α|ες)?|ημ\.?|ημέρ(?:α|ες)?|ημερ(?:α|ες)?|z|zi|zile)$/iu],
  ['h', /^(?:h|hr|hrs|hours?|ώ|ω|ώρ\.?|ωρ\.?|ώρα|ώρες|ωρα|ωρες|o|or[ăa]|ore)$/iu],
  ['m', /^(?:m|min\.?|mins|minutes?|λ|λεπ\.?|λεπτ[όοάα]|minut|minute)$/iu],
];

/**
 * What someone typed in a voucher's validity box -> {valid}, {until}, {clear} or null when unreadable.
 * "3d", "12 h", "45 min", "3 μέρες", "2 ώρες", "5 zile", a date, or a bare number in `unit`.
 */
export function parseValidityInput(s, unit = 'd') {
  const str = String(s ?? '').trim();
  if (!str) return { clear: true };
  const until = parseDate(str);
  if (until) return { until };
  const m = str.match(/^(\d+)\s*([\p{L}.]*)$/u);
  if (m) {
    const n = parseInt(m[1], 10);
    if (!(n > 0)) return null;
    const u = m[2] ? UNIT_WORDS.find(([, re]) => re.test(m[2]))?.[0] : ['d', 'h', 'm'].includes(unit) ? unit : 'd';
    if (!u) return null;
    return { valid: { d: u === 'd' ? n : 0, h: u === 'h' ? n : 0, m: u === 'm' ? n : 0 } };
  }
  const valid = parseDuration(str);
  return valid ? { valid } : null;
}

/**
 * Time left until `until` at `now`, rounded to what a card should say:
 * whole days from 2 days up, whole hours from 1 hour, otherwise minutes.
 * Returns null once it has expired.
 */
export function timeLeft(until, now = new Date()) {
  const end = new Date(until);
  const ms = end - now;
  if (!(ms > 0)) return null;
  const mins = ms / 60000;
  if (mins >= 2 * 1440) return { d: Math.round(mins / 1440), h: 0, m: 0 };
  if (mins >= 60) return { d: 0, h: Math.round(mins / 60), m: 0 };
  return { d: 0, h: 0, m: Math.max(1, Math.round(mins)) };
}

/**
 * The voucher's own validity at `now`: a duration, 'expired', or null when it has none
 * (then the "Valid for" menu applies).
 */
export function ownValidity(v, now = new Date()) {
  if (v.until) return timeLeft(v.until, now) || 'expired';
  if (v.valid && (v.valid.d || v.valid.h || v.valid.m)) return v.valid;
  return null;
}

const SHORT = {
  en: { d: 'd', h: 'h', m: 'min' },
  el: { d: 'ημ.', h: 'ώρ.', m: 'λεπ.' },
  ro: { d: 'z', h: 'h', m: 'min' },
};

/** {d, h, m} -> a short form for the voucher list: "12 d", "8 ώρ.", "45 min". */
export function shortDuration(lang, dur) {
  if (!dur) return '';
  const u = SHORT[lang] || SHORT.en;
  return [dur.d ? `${dur.d} ${u.d}` : '', dur.h ? `${dur.h} ${u.h}` : '', dur.m ? `${dur.m} ${u.m}` : ''].filter(Boolean).join(' ');
}

/** Turns the `expiry` text that the parsers found into `until` / `valid` on each voucher. */
export function applyExpiry(list) {
  return list.map((v) => {
    const out = { ...v };
    const e = parseExpiry(v.expiry);
    delete out.expiry;
    if (e?.until) out.until = e.until;
    else if (e?.valid) out.valid = e.valid;
    return out;
  });
}
