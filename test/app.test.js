const assert = require('node:assert/strict');
const { createHmac } = require('node:crypto');
const { test } = require('node:test');
const { createApp } = require('../src/app');

const SESSION_SECRET = 'test-session-secret-with-more-than-thirty-two-bytes';

async function startTestServer(t, pool, { production = false, corsOrigins } = {}) {
  const app = createApp({
    pool,
    sessionSecret: SESSION_SECRET,
    production,
    adminEmails: 'admin@example.com',
    corsOrigins
  });
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));
  return `http://127.0.0.1:${server.address().port}`;
}

function authenticatedPool(user, offers = [], cart = []) {
  const calls = [];
  const sessionId = `test-session-${user.id}`;
  const sessionData = {
    cookie: {
      originalMaxAge: 604800000,
      expires: new Date(Date.now() + 604800000).toISOString(),
      httpOnly: true,
      path: '/',
      sameSite: 'lax',
      secure: false
    },
    userId: user.id,
    csrfToken: 'test-csrf-token',
    cart
  };
  const pool = {
    calls,
    query: async (sql, params = []) => {
      calls.push({ sql, params });
      if (sql.startsWith('SELECT to_regclass')) {
        return { rows: [{ to_regclass: 'user_sessions' }] };
      }
      if (sql.includes('SELECT sess FROM')) {
        return { rows: [{ sess: sessionData }] };
      }
      if (sql.includes('SELECT id, email FROM users')) {
        return { rows: [user] };
      }
      if (sql.includes("FROM seller_offers") && sql.includes("status = 'pending'")) {
        return { rows: offers };
      }
      if (sql.includes('UPDATE seller_offers')) {
        return { rows: [{ id: '7' }] };
      }
      if (sql.includes('UPDATE client_orders')) {
        return { rows: [{ id: '3' }] };
      }
      return { rows: [] };
    }
  };
  const signature = createHmac('sha256', SESSION_SECRET).update(sessionId).digest('base64').replace(/=+$/, '');
  const cookie = `audiva.sid=${encodeURIComponent(`s:${sessionId}.${signature}`)}`;
  return { pool, cookie, sessionData };
}

test('homepage links to the marketplace, seller offers, and client login', async (t) => {
  const baseUrl = await startTestServer(t, { query: async () => ({ rows: [] }) });
  const response = await fetch(`${baseUrl}/`);
  const html = await response.text();

  assert.equal(response.status, 200);
  assert.match(html, /Get seen\.<br><span>Get chosen\.<\/span>/);
  assert.match(html, /href="\/style\.css\?v=[a-f0-9]{12}"/);
  assert.match(html, /src="\/images\/audiva-profile\.png"/);
  assert.match(html, /href="\/marketplace">Marketplace<\/a>/);
  assert.match(html, /href="\/offers\/new">Post Seller Offer<\/a>/);
  assert.match(html, /href="\/login">Client Login<\/a>/);
  assert.match(html, /id="services"/);
  assert.match(html, /src="\/images\/services\/social-media\.jpg"/);
  assert.match(html, /aria-label="Instagram"/);
  assert.match(html, /aria-label="Facebook"/);
  assert.match(html, /aria-label="TikTok"/);
  assert.match(html, /id="contact"/);
});

test('language selection persists and only redirects to a local path', async (t) => {
  const baseUrl = await startTestServer(t, { query: async () => ({ rows: [] }) });
  const response = await fetch(`${baseUrl}/language/fr?returnTo=%2Fmarketplace%3Fq%3Dcoffee`, { redirect: 'manual' });

  assert.equal(response.status, 303);
  assert.equal(response.headers.get('location'), '/marketplace?q=coffee');
  assert.match(response.headers.get('set-cookie'), /audiva\.lang=fr/);

  const translated = await fetch(`${baseUrl}/`, { headers: { Cookie: 'audiva.lang=fr' } });
  const html = await translated.text();
  assert.match(html, /<html lang="fr">/);
  assert.match(html, /NOS SERVICES/);

  const unsafeRedirect = await fetch(`${baseUrl}/language/en?returnTo=%2F%2Fexample.com`, { redirect: 'manual' });
  assert.equal(unsafeRedirect.headers.get('location'), '/');
});

test('marketplace renders approved listings and searches only published offers', async (t) => {
  const queries = [];
  const pool = {
    query: async (sql, params = []) => {
      queries.push({ sql, params });
      if (sql.includes('FROM seller_offers')) {
        return {
          rows: [{
            id: '7',
            title: 'Coffee',
            description: 'Locally grown coffee beans from Rwanda.',
            category: 'Food',
            price: 'RWF 5,000',
            location: 'Kigali',
            contact_phone: '+250 781 357 833',
            status: 'approved'
          }]
        };
      }
      return { rows: [] };
    }
  };
  const baseUrl = await startTestServer(t, pool);
  const response = await fetch(`${baseUrl}/marketplace?q=Kigali`);
  const html = await response.text();

  assert.equal(response.status, 200);
  assert.match(html, /Locally grown coffee beans/);
  assert.match(html, /href="tel:\+250781357833"/);
  assert.match(queries[0].sql, /WHERE status = 'approved'/);
  assert.deepEqual(queries[0].params, ['Kigali', '%Kigali%']);
});

test('Food category includes curated Kigali restaurants and hotels', async (t) => {
  const baseUrl = await startTestServer(t, { query: async () => ({ rows: [] }) });
  const response = await fetch(`${baseUrl}/marketplace?category=Food`);
  const html = await response.text();

  assert.equal(response.status, 200);
  assert.match(html, /The Hut/);
  assert.match(html, /Kigali Serena Hotel/);
  assert.match(html, /Hotel des Mille Collines/);
  assert.match(html, /Four Points by Sheraton Kigali/);
  assert.match(html, /Question Coffee/);
  assert.match(html, /View on map/);
  assert.match(html, /src="\/images\/food\/restaurant-dining\.jpg"/);
  assert.match(html, /src="\/images\/food\/hotel-dining\.jpg"/);
  assert.match(html, /Restaurant Dining/);
  assert.match(html, /Hotel Food &amp; Services|Hotel Food & Services/);
  assert.match(html, /room reservations/);
});

test('Arts & crafts and Home include curated Rwanda directories', async (t) => {
  const baseUrl = await startTestServer(t, { query: async () => ({ rows: [] }) });

  const artsResponse = await fetch(`${baseUrl}/marketplace?category=Arts%20%26%20crafts`);
  const artsHtml = await artsResponse.text();
  assert.equal(artsResponse.status, 200);
  assert.match(artsHtml, /Inema Arts Center/);
  assert.match(artsHtml, /Gahaya Links/);
  assert.match(artsHtml, /Wood &amp; Weave Rwanda|Wood & Weave Rwanda/);
  assert.match(artsHtml, /Rwanda Arts &amp; Culture Centre|Rwanda Arts & Culture Centre/);
  assert.match(artsHtml, /Rwanda Arts &amp; Crafts|Rwanda Arts & Crafts/);

  const homeResponse = await fetch(`${baseUrl}/marketplace?category=Home`);
  const homeHtml = await homeResponse.text();
  assert.equal(homeResponse.status, 200);
  assert.match(homeHtml, /Real Estate/);
  assert.match(homeHtml, /Bars &amp; Nightlife|Bars & Nightlife/);
  assert.match(homeHtml, /Century Real Estate Rwanda/);
  assert.match(homeHtml, /Repub Lounge/);
  assert.match(homeHtml, /Habitat Homes Kigali/);
  assert.match(homeHtml, /Lemigo Sky Bar/);
});

test('curated category listings stay hidden until their category is selected', async (t) => {
  const baseUrl = await startTestServer(t, { query: async () => ({ rows: [] }) });
  const response = await fetch(`${baseUrl}/marketplace`);
  const html = await response.text();

  assert.equal(response.status, 200);
  assert.doesNotMatch(html, /The Hut/);
  assert.doesNotMatch(html, /Social Media Management/);
});

test('seller offer submission and admin dashboard require sign-in', async (t) => {
  const baseUrl = await startTestServer(t, { query: async () => ({ rows: [] }) });

  for (const route of ['/offers/new', '/admin']) {
    const response = await fetch(`${baseUrl}${route}`, { redirect: 'manual' });
    assert.equal(response.status, 303);
    assert.equal(response.headers.get('location'), '/login');
  }

  const response = await fetch(`${baseUrl}/offers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'title=Test&description=This+is+a+long+enough+offer+description&category=Food&location=Kigali&contactPhone=%2B250781357833',
    redirect: 'manual'
  });
  assert.equal(response.status, 303);
  assert.equal(response.headers.get('location'), '/login');
});

test('signed-in sellers submit pending offers and admins can approve them', async (t) => {
  const seller = authenticatedPool({ id: 12, email: 'seller@example.com' });
  const sellerUrl = await startTestServer(t, seller.pool);
  const sellerCookie = { Cookie: seller.cookie };
  const formResponse = await fetch(`${sellerUrl}/offers/new`, { headers: sellerCookie });
  assert.equal(formResponse.status, 200);
  assert.match(await formResponse.text(), /name="_csrf" value="test-csrf-token"/);

  const submission = await fetch(`${sellerUrl}/offers`, {
    method: 'POST',
    headers: { ...sellerCookie, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      _csrf: 'test-csrf-token',
      title: 'Seasonal coffee',
      description: 'Locally grown coffee beans harvested this season.',
      category: 'Food',
      price: 'RWF 5,000',
      location: 'Kigali',
      contactPhone: '+250 781 357 833'
    }),
    redirect: 'manual'
  });
  assert.equal(submission.status, 303);
  assert.equal(submission.headers.get('location'), '/account?offer=submitted');
  const insert = seller.pool.calls.find((call) => call.sql.includes('INSERT INTO seller_offers'));
  assert.deepEqual(insert.params, [12, 'Seasonal coffee', 'Locally grown coffee beans harvested this season.', 'Food', 'RWF 5,000', 'Kigali', '+250 781 357 833']);

  const pendingOffer = {
    id: '7',
    title: 'Seasonal coffee',
    description: 'Locally grown coffee beans harvested this season.',
    category: 'Food',
    price: 'RWF 5,000',
    location: 'Kigali',
    contact_phone: '+250 781 357 833',
    status: 'pending'
  };
  const admin = authenticatedPool({ id: 1, email: 'admin@example.com' }, [pendingOffer]);
  const adminUrl = await startTestServer(t, admin.pool);
  const dashboard = await fetch(`${adminUrl}/admin`, { headers: { Cookie: admin.cookie } });
  assert.equal(dashboard.status, 200);
  assert.match(await dashboard.text(), /Approve/);

  const review = await fetch(`${adminUrl}/admin/offers/7/status`, {
    method: 'POST',
    headers: { Cookie: admin.cookie, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: '_csrf=test-csrf-token&status=approved',
    redirect: 'manual'
  });
  assert.equal(review.status, 303);
  assert.equal(review.headers.get('location'), '/admin');
  const update = admin.pool.calls.find((call) => call.sql.includes('UPDATE seller_offers'));
  assert.deepEqual(update.params, ['7', 'approved']);
});

test('clients submit cart orders and admins confirm them', async (t) => {
  const client = authenticatedPool({ id: 12, email: 'client@example.com' }, [], ['7']);
  client.pool.query = async (sql, params = []) => {
    client.pool.calls.push({ sql, params });
    if (sql.includes('SELECT sess FROM')) {
      return { rows: [{ sess: client.pool.sessionData }] };
    }
    if (sql.includes('SELECT id, email FROM users')) {
      return { rows: [{ id: 12, email: 'client@example.com' }] };
    }
    if (sql.includes('SELECT id, title, description, price, location, contact_phone')) {
      return { rows: [{ id: 7, title: 'Seasonal coffee', description: 'Coffee for sale', price: 'RWF 5,000', location: 'Kigali', contact_phone: '+250781357833' }] };
    }
    if (sql.includes('INSERT INTO client_orders')) {
      return { rows: [{ id: 3 }] };
    }
    if (sql.includes('UPDATE client_orders')) {
      return { rows: [{ id: '3' }] };
    }
    return { rows: [] };
  };
  client.pool.sessionData = {
    cookie: {
      originalMaxAge: 604800000,
      expires: new Date(Date.now() + 604800000).toISOString(),
      httpOnly: true,
      path: '/',
      sameSite: 'lax',
      secure: false
    },
    userId: 12,
    csrfToken: 'test-csrf-token',
    cart: ['7']
  };

  const clientUrl = await startTestServer(t, client.pool);
  const submit = await fetch(`${clientUrl}/cart/submit`, {
    method: 'POST',
    headers: { Cookie: client.cookie, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: '_csrf=test-csrf-token',
    redirect: 'manual'
  });
  assert.equal(submit.status, 303);
  assert.equal(submit.headers.get('location'), '/account?order=submitted');
  const insert = client.pool.calls.find((call) => call.sql.includes('INSERT INTO client_orders'));
  assert.equal(insert.params[0], 12);
  assert.match(insert.params[1], /Seasonal coffee/);

  const admin = authenticatedPool({ id: 1, email: 'admin@example.com' });
  const adminUrl = await startTestServer(t, admin.pool);
  const review = await fetch(`${adminUrl}/admin/orders/3/status`, {
    method: 'POST',
    headers: { Cookie: admin.cookie, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: '_csrf=test-csrf-token&status=confirmed',
    redirect: 'manual'
  });
  assert.equal(review.status, 303);
  assert.equal(review.headers.get('location'), '/admin');
  const update = admin.pool.calls.find((call) => call.sql.includes('UPDATE client_orders'));
  assert.deepEqual(update.params, ['3', 'confirmed']);
});

test('JSON API supports the Vite client order and admin review flow', async (t) => {
  const offer = {
    id: '7',
    title: 'Seasonal coffee',
    description: 'Locally grown coffee beans harvested this season.',
    category: 'Food',
    price: 'RWF 5,000',
    location: 'Kigali',
    contact_phone: '+250 781 357 833'
  };
  const client = authenticatedPool({ id: 12, email: 'client@example.com' });
  client.pool.query = async (sql, params = []) => {
    client.pool.calls.push({ sql, params });
    if (sql.includes('SELECT sess FROM')) return { rows: [{ sess: client.sessionData }] };
    if (sql.includes('SELECT id, email FROM users')) return { rows: [{ id: 12, email: 'client@example.com' }] };
    if (sql.includes('FROM seller_offers') && sql.includes("status = 'approved'")) return { rows: [offer] };
    if (sql.includes('INSERT INTO client_orders')) {
      return { rows: [{ id: '3', items: JSON.parse(params[1]), status: 'pending', created_at: new Date().toISOString() }] };
    }
    return { rows: [] };
  };
  const clientUrl = await startTestServer(t, client.pool);
  const origin = 'http://localhost:5173';
  const session = await fetch(`${clientUrl}/api/session`, {
    headers: { Cookie: client.cookie, Origin: origin }
  });
  assert.equal(session.status, 200);
  assert.equal(session.headers.get('access-control-allow-origin'), origin);
  const sessionBody = await session.json();
  assert.equal(sessionBody.user.email, 'client@example.com');
  assert.equal(sessionBody.csrfToken, 'test-csrf-token');

  const orderResponse = await fetch(`${clientUrl}/api/orders`, {
    method: 'POST',
    headers: {
      Cookie: client.cookie,
      Origin: origin,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ _csrf: sessionBody.csrfToken, offerIds: ['7'] })
  });
  assert.equal(orderResponse.status, 201);
  assert.equal((await orderResponse.json()).order.status, 'pending');
  const orderInsert = client.pool.calls.find((call) => call.sql.includes('INSERT INTO client_orders'));
  assert.equal(orderInsert.params[0], 12);
  assert.match(orderInsert.params[1], /Seasonal coffee/);

  const admin = authenticatedPool({ id: 1, email: 'admin@example.com' });
  admin.pool.query = async (sql, params = []) => {
    admin.pool.calls.push({ sql, params });
    if (sql.includes('SELECT sess FROM')) return { rows: [{ sess: admin.sessionData }] };
    if (sql.includes('SELECT id, email FROM users')) return { rows: [{ id: 1, email: 'admin@example.com' }] };
    if (sql.includes('UPDATE client_orders')) return { rows: [{ id: '3', status: 'confirmed' }] };
    return { rows: [] };
  };
  const adminUrl = await startTestServer(t, admin.pool);
  const review = await fetch(`${adminUrl}/api/admin/orders/3/status`, {
    method: 'POST',
    headers: {
      Cookie: admin.cookie,
      Origin: origin,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ _csrf: admin.sessionData.csrfToken, status: 'confirmed' })
  });
  assert.equal(review.status, 200);
  assert.deepEqual(admin.pool.calls.find((call) => call.sql.includes('UPDATE client_orders')).params, ['3', 'confirmed']);

  const forbiddenOrigin = await fetch(`${clientUrl}/api/offers`, {
    headers: { Origin: 'https://untrusted.example' }
  });
  assert.equal(forbiddenOrigin.status, 403);
});

test('production API allows the configured Vercel origin and uses secure same-site sessions', async (t) => {
  const baseUrl = await startTestServer(
    t,
    { query: async () => ({ rows: [] }) },
    { production: true, corsOrigins: 'https://audiva-rw.vercel.app' }
  );
  const response = await fetch(`${baseUrl}/api/session`, {
    headers: {
      Origin: 'https://audiva-rw.vercel.app',
      'X-Forwarded-Proto': 'https'
    }
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('access-control-allow-origin'), 'https://audiva-rw.vercel.app');
  assert.match(response.headers.get('set-cookie'), /SameSite=Lax/);
  assert.match(response.headers.get('set-cookie'), /Secure/);

  const denied = await fetch(`${baseUrl}/api/session`, {
    headers: { Origin: 'https://other-site.example' }
  });
  assert.equal(denied.status, 403);
});
