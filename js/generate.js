// Random voucher codes, made with the browser's secure random numbers.

export const SETS = {
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  lower: 'abcdefghijklmnopqrstuvwxyz',
  digits: '0123456789',
  // No spaces, commas, quotes or backslashes, so codes are easy to type and paste.
  symbols: '!@#$%&*+-=?',
};

/** Characters that are easy to mix up when read off a card. */
export const LOOK_ALIKE = 'Il1|O0oB8S5Z2';

export const GEN_DEFAULTS = Object.freeze({
  count: 30,
  length: 8,
  mode: 'read', // 'say' (letters only) | 'read' (no look-alikes) | 'all'
  upper: true,
  lower: true,
  digits: true,
  symbols: false,
  userMode: 'numbered', // 'numbered' | 'random'
  prefix: 'guest',
  // The first number exactly as typed: '0001' gives guest0001, guest0002...; '1' gives guest1, guest2...
  start: '0001',
});

/** The first number as typed (digits only). Old saved numbers are shown with 4 digits, as they printed. */
export function startText(start) {
  if (typeof start === 'number') return String(Math.max(0, Math.floor(start) || 0)).padStart(4, '0');
  const t = String(start ?? '').replace(/\D/g, '');
  return t || '1';
}

/** The first number after `n` usernames, keeping the typed width: '0001' + 10 -> '0011', '1' + 10 -> '11'. */
export function nextStart(start, n) {
  const t = startText(start);
  return String(Number(t) + n).padStart(t.length, '0');
}

/** A whole number from 0 to n - 1, without bias. */
export function randomInt(n, rand = crypto) {
  const limit = Math.floor(0x100000000 / n) * n;
  const buf = new Uint32Array(1);
  for (;;) {
    rand.getRandomValues(buf);
    if (buf[0] < limit) return buf[0] % n;
  }
}

/** The character types in use after applying the mode. */
export function activeSets(o) {
  const say = o.mode === 'say';
  const sets = [];
  for (const k of ['upper', 'lower', 'digits', 'symbols']) {
    if (!o[k] || (say && (k === 'digits' || k === 'symbols'))) continue;
    let chars = SETS[k];
    if (o.mode === 'read') chars = [...chars].filter((c) => !LOOK_ALIKE.includes(c)).join('');
    sets.push(chars);
  }
  if (!sets.length) sets.push(SETS.lower);
  return sets;
}

/** One random code. Each chosen character type appears at least once. */
export function makeCode(o, rand = crypto) {
  const sets = activeSets(o);
  const pool = sets.join('');
  const len = Math.max(sets.length, Math.min(64, Math.floor(o.length) || 8));
  const out = sets.map((s) => s[randomInt(s.length, rand)]);
  while (out.length < len) out.push(pool[randomInt(pool.length, rand)]);
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomInt(i + 1, rand);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out.join('');
}

/** How hard a code is to guess, in bits, and a rough rating. */
export function strength(o) {
  const pool = activeSets(o).join('').length;
  const bits = Math.round(Math.max(1, Math.floor(o.length) || 8) * Math.log2(pool));
  return { bits, level: bits < 36 ? 'weak' : bits < 60 ? 'fair' : 'strong' };
}

/**
 * A batch of vouchers. Usernames are numbered (guest0001, guest0002, ...) or random.
 * `taken` is a set of usernames already in the list, so no username repeats.
 */
export function makeVouchers(o, taken = new Set(), rand = crypto) {
  const n = Math.max(1, Math.min(1000, Math.floor(o.count) || 1));
  const list = [];
  const used = new Set(taken);
  const userOpts = { length: 8, mode: 'read', lower: true, digits: true };
  const first = startText(o.start);
  let num = Number(first);
  // As many digits as were typed; numbers that outgrow them simply get longer.
  const width = first.length;
  while (list.length < n) {
    let user;
    if (o.userMode === 'random') user = makeCode(userOpts, rand);
    else user = `${o.prefix ?? ''}${String(num++).padStart(width, '0')}`;
    if (used.has(user)) continue;
    used.add(user);
    list.push({ user, pass: makeCode(o, rand) });
  }
  return list;
}
