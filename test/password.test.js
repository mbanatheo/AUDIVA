const test = require('node:test');
const assert = require('node:assert/strict');
const { hashPassword, isValidEmail, normalizeEmail, verifyPassword } = require('../src/password');

test('password hashes are unique and verify only the original password', async () => {
  const firstHash = await hashPassword('a long test password');
  const secondHash = await hashPassword('a long test password');

  assert.notEqual(firstHash, secondHash);
  assert.equal(await verifyPassword('a long test password', firstHash), true);
  assert.equal(await verifyPassword('different password', firstHash), false);
});

test('malformed hashes and oversized passwords are rejected', async () => {
  assert.equal(await verifyPassword('password', 'not-a-hash'), false);
  assert.equal(await verifyPassword('x'.repeat(1025), 'not-a-hash'), false);
});

test('email addresses are normalized before validation and storage', () => {
  const email = normalizeEmail('  MEMBER@Example.com ');

  assert.equal(email, 'member@example.com');
  assert.equal(isValidEmail(email), true);
  assert.equal(isValidEmail('not-an-email'), false);
});
