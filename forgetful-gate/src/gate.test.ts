import assert from 'node:assert/strict';
import { test } from 'node:test';
import { judge, normalizePlate, withCooldown } from './gate.ts';

const allowed = new Set(['RWDYBOY']);

test('spacing, dashes and case do not matter', () => {
  assert.equal(normalizePlate('rw-dy boy'), 'RWDYBOY');
});

test('a plate on the list is allowed', () => {
  assert.equal(judge([{ plate: 'RWDY BOY', ocrConfidence: 0.98 }], allowed), 'allowed');
});

test('a plate that is not on the list is unknown', () => {
  assert.equal(judge([{ plate: 'TSLAS1', ocrConfidence: 0.98 }], allowed), 'unknown');
});

test('an uncertain read is ignored, even when it matches', () => {
  assert.equal(judge([{ plate: 'RWDYBOY', ocrConfidence: 0.6 }], allowed), 'waiting');
});

test('an empty frame keeps waiting', () => {
  assert.equal(judge([], allowed), 'waiting');
});

test('one known car among several is enough', () => {
  const plates = [
    { plate: 'TSLAS1', ocrConfidence: 0.99 },
    { plate: 'RWDYBOY', ocrConfidence: 0.99 },
  ];
  assert.equal(judge(plates, allowed), 'allowed');
});

test('the gate opens once per cooldown', () => {
  let time = 1000;
  let opened = 0;
  const open = withCooldown(() => opened++, 8000, () => time);
  open();
  open();
  assert.equal(opened, 1);
  time += 8000;
  open();
  assert.equal(opened, 2);
});
