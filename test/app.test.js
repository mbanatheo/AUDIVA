const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createApp } = require('../src/app');

test('the public homepage introduces AUDIVA and links to the existing client login', async (t) => {
  const app = createApp({
    pool: { query: async () => ({ rows: [] }) },
    sessionSecret: 'test-session-secret-with-more-than-thirty-two-bytes',
    production: false
  });
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));

  const response = await fetch(`http://127.0.0.1:${server.address().port}/`);
  const html = await response.text();

  assert.equal(response.status, 200);
  assert.match(html, /Get seen\.<br><span>Get chosen\.<\/span>/);
  assert.match(html, /href="\/login">Client Login<\/a>/);
  assert.match(html, /id="services"/);
  assert.match(html, /id="contact"/);
  assert.match(html, /href="https:\/\/wa\.me\/250781357833"/);
});
