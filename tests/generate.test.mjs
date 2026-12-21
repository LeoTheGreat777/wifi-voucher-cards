import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCode, makeVouchers, strength, activeSets, LOOK_ALIKE, SETS, GEN_DEFAULTS, nextStart, startText } from '../js/generate.js';

test('codes have the right length and characters', () => {
  for (let i = 0; i < 300; i++) {
    const c = makeCode({ length: 10, mode: 'all', upper: true, lower: true, digits: true, symbols: true });
    assert.equal(c.length, 10);
    assert.match(c, /[A-Z]/);
    assert.match(c, /[a-z]/);
    assert.match(c, /[0-9]/);
    assert.ok([...c].some((ch) => SETS.symbols.includes(ch)));
  }
});

test('easy to read leaves out look-alikes, easy to say uses letters only', () => {
  const read = activeSets({ mode: 'read', upper: true, lower: true, digits: true }).join('');
  for (const ch of LOOK_ALIKE) assert.ok(!read.includes(ch), ch);
  for (let i = 0; i < 200; i++) {
    assert.match(makeCode({ length: 12, mode: 'say', lower: true, upper: true, digits: true, symbols: true }), /^[A-Za-z]{12}$/);
  }
});

test('nothing chosen falls back to lowercase', () => {
  assert.match(makeCode({ length: 8, mode: 'all' }), /^[a-z]{8}$/);
});

test('numbered usernames skip ones already in the list and never repeat', () => {
  const list = makeVouchers({ ...GEN_DEFAULTS, count: 5, start: '0001' }, new Set(['guest0002']));
  assert.deepEqual(list.map((v) => v.user), ['guest0001', 'guest0003', 'guest0004', 'guest0005', 'guest0006']);
  const rnd = makeVouchers({ ...GEN_DEFAULTS, count: 500, userMode: 'random' });
  assert.equal(new Set(rnd.map((v) => v.user)).size, 500);
  for (const v of rnd) assert.match(v.pass, /^[A-Za-z0-9]{8}$/);
});

test('strength rating', () => {
  assert.equal(strength({ length: 4, mode: 'read', lower: true }).level, 'weak');
  assert.equal(strength({ ...GEN_DEFAULTS }).level, 'fair');
  assert.equal(strength({ length: 16, mode: 'all', upper: true, lower: true, digits: true, symbols: true }).level, 'strong');
});

test('the first number is used exactly as typed', () => {
  const users = (start, count = 3) => makeVouchers({ ...GEN_DEFAULTS, prefix: 'user', count, start }).map((v) => v.user);
  assert.deepEqual(users('1'), ['user1', 'user2', 'user3']);
  assert.deepEqual(users('0001'), ['user0001', 'user0002', 'user0003']);
  assert.deepEqual(users('09'), ['user09', 'user10', 'user11']);
  assert.deepEqual(users('8', 3), ['user8', 'user9', 'user10']);
  assert.deepEqual(users(1), ['user0001', 'user0002', 'user0003']); // old saved number
  assert.equal(nextStart('0001', 10), '0011');
  assert.equal(nextStart('1', 10), '11');
  assert.equal(startText(''), '1');
  assert.equal(startText(5), '0005');
});
