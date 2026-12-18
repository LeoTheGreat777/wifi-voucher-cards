import test from 'node:test';
import assert from 'node:assert/strict';
import { parseVouchers } from '../js/parse.js';
import { parseDate, parseExpiry, parseValidityInput, timeLeft, ownValidity, shortDuration, applyExpiry } from '../js/validity.js';

// Made-up vouchers laid out like a FortiGate printout with expiry dates.
const FORTI_DATES = `Network Guest Access Credentials
User ID guest0001
Password abcd2345
Expiration 2027-03-09 13:44:16
The above account may be used to access Internet content.

Network Guest Access Credentials
User ID guest0002
Password efgh6789
Expiration 2026-12-30 23:00:00
The above account may be used to access Internet content.`;

test('reads dates in the usual layouts', () => {
  assert.equal(parseDate('2027-03-09 13:44:16'), '2027-03-09T13:44:16');
  assert.equal(parseDate('2027/3/9 08:05'), '2027-03-09T08:05:00');
  assert.equal(parseDate('09/03/2027 14:00'), '2027-03-09T14:00:00');
  assert.equal(parseDate('9.3.2027'), '2027-03-09T23:59:59');
  assert.equal(parseDate('12/31/2027 2:30 PM'), '2027-12-31T14:30:00');
  assert.equal(parseDate('31/02/2027'), null);
  assert.equal(parseDate('12 hour(s) and 0 minute(s)'), null);
});

test('an expiry is a date or a duration', () => {
  assert.deepEqual(parseExpiry('2026-12-30 23:00:00'), { until: '2026-12-30T23:00:00' });
  assert.deepEqual(parseExpiry('12 hour(s) and 0 minute(s)'), { valid: { d: 0, h: 12, m: 0 } });
  assert.equal(parseExpiry('soon'), null);
});

test('FortiGate dates become a date on each voucher', () => {
  const res = parseVouchers(FORTI_DATES);
  assert.equal(res.validity, null);
  const list = applyExpiry(res.vouchers);
  assert.deepEqual(list, [
    { user: 'guest0001', pass: 'abcd2345', until: '2027-03-09T13:44:16' },
    { user: 'guest0002', pass: 'efgh6789', until: '2026-12-30T23:00:00' },
  ]);
});

test('time left is said in days, hours or minutes', () => {
  const now = new Date(2026, 11, 18, 13, 51, 0);
  assert.deepEqual(timeLeft('2026-12-30T23:00:00', now), { d: 12, h: 0, m: 0 });
  assert.deepEqual(timeLeft('2027-03-09T13:44:16', now), { d: 81, h: 0, m: 0 });
  assert.deepEqual(timeLeft('2026-12-19T22:00:00', now), { d: 0, h: 32, m: 0 });
  assert.deepEqual(timeLeft('2026-12-18T14:20:00', now), { d: 0, h: 0, m: 29 });
  assert.equal(timeLeft('2026-12-18T13:00:00', now), null);
  assert.equal(ownValidity({ until: '2026-12-01T00:00:00' }, now), 'expired');
  assert.equal(ownValidity({ user: 'x' }, now), null);
  assert.deepEqual(ownValidity({ valid: { d: 3, h: 0, m: 0 } }, now), { d: 3, h: 0, m: 0 });
});

test('typed validity: short units in three languages, dates, bare numbers', () => {
  const d = (n) => ({ valid: { d: n, h: 0, m: 0 } });
  const h = (n) => ({ valid: { d: 0, h: n, m: 0 } });
  assert.deepEqual(parseValidityInput('3d'), d(3));
  assert.deepEqual(parseValidityInput('3 ημ.'), d(3));
  assert.deepEqual(parseValidityInput('3 μέρες'), d(3));
  assert.deepEqual(parseValidityInput('5 zile'), d(5));
  assert.deepEqual(parseValidityInput('12h'), h(12));
  assert.deepEqual(parseValidityInput('12 ώρ.'), h(12));
  assert.deepEqual(parseValidityInput('2 ώρες'), h(2));
  assert.deepEqual(parseValidityInput('45 min'), { valid: { d: 0, h: 0, m: 45 } });
  assert.deepEqual(parseValidityInput('6', 'h'), h(6));
  assert.deepEqual(parseValidityInput('6'), d(6));
  assert.deepEqual(parseValidityInput('31/12/2026'), { until: '2026-12-31T23:59:59' });
  assert.deepEqual(parseValidityInput(''), { clear: true });
  assert.equal(parseValidityInput('abc'), null);
  assert.equal(parseValidityInput('0d'), null);
});

test('short forms for the list', () => {
  assert.equal(shortDuration('en', { d: 12, h: 0, m: 0 }), '12 d');
  assert.equal(shortDuration('el', { d: 0, h: 8, m: 0 }), '8 ώρ.');
  assert.equal(shortDuration('ro', { d: 0, h: 0, m: 45 }), '45 min');
});

test('a pasted line can end with its validity', () => {
  const res = parseVouchers('user1 pass1 3 days\nuser2 pass2 2027-01-31 12:00');
  const list = applyExpiry(res.vouchers);
  assert.deepEqual(list[0], { user: 'user1', pass: 'pass1', valid: { d: 3, h: 0, m: 0 } });
  assert.deepEqual(list[1], { user: 'user2', pass: 'pass2', until: '2027-01-31T12:00:00' });
});

test('one duration among dates does not set the menu for everyone', () => {
  const text = 'User ID a1 Password p1 Expiration 2027-03-09 13:44:16\nUser ID a2 Password p2 Expiration 2 day(s) and 0 hour(s)';
  const res = parseVouchers(text);
  assert.equal(res.validity, null);
  const list = applyExpiry(res.vouchers);
  assert.equal(list[0].until, '2027-03-09T13:44:16');
  assert.deepEqual(list[1].valid, { d: 2, h: 0, m: 0 });
});
