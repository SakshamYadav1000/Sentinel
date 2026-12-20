import test from 'node:test';
import assert from 'node:assert/strict';

test('intentional CI failure verification', () => {
  assert.equal(1, 2);
});
