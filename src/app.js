const path = require('node:path');
const { randomBytes, timingSafeEqual } = require('node:crypto');
const express = require('express');
const session = require('express-session');
const connectPgSimple = require('connect-pg-simple');
const { rateLimit } = require('express-rate-limit');
const helmet = require('helmet');
const { hashPassword, isValidEmail, normalizeEmail, verifyPassword } = require('./password');

const SESSION_MAX_AGE = 7 * 24 * 60 * 60 * 1000;
const PgSessionStore = connectPgSimple(session);

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

function page(title, content, { bodyClass = '', headerNote = 'Member access', description = 'AUDIVA member account' } = {}) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="description" content="${escapeHtml(description)}">
    <title>${escapeHtml(title)} | AUDIVA</title>
    <link rel="stylesheet" href="/style.css">
  </head>
  <body class="${escapeHtml(bodyClass)}">
    <header class="topbar"><a class="brand" href="/">AUDIVA<span>.</span></a><span class="topbar-note">${escapeHtml(headerNote)}</span></header>
    <main>${content}</main>
    <footer>Strategy. Visibility. Growth.</footer>
  </body>
</html>`;
}

function landingPage() {
  return page('Marketing Agency', `<div class="landing-content">
    <nav class="landing-nav" aria-label="Main navigation">
      <a href="#services">Services</a>
      <a href="#contact">Contact</a>
      <a class="landing-login" href="/login">Client Login</a>
    </nav>

    <section class="hero" aria-labelledby="hero-title">
      <div class="hero-copy">
        <p class="eyebrow">MARKETING FOR AMBITIOUS BRANDS</p>
        <h1 id="hero-title">Get seen.<br><span>Get chosen.</span></h1>
        <p class="hero-description">We help businesses in Rwanda build a clear identity, reach the right people, and turn attention into lasting growth.</p>
        <div class="hero-actions">
          <a class="landing-button" href="#services">Explore our services</a>
          <a class="hero-text-link" href="#contact">Let's talk <span aria-hidden="true">&rarr;</span></a>
        </div>
        <p class="hero-location">KIGALI, RWANDA <span aria-hidden="true">/</span> BUILT FOR WHAT'S NEXT</p>
      </div>
      <aside class="hero-art" aria-label="AUDIVA turns ideas into impact">
        <div class="art-orbit art-orbit-one"></div>
        <div class="art-orbit art-orbit-two"></div>
        <div class="art-caption">AUDIVA / 01</div>
        <p class="art-message">Ideas into<br><strong>impact.</strong></p>
        <div class="art-footer"><span>STRATEGY</span><span>CREATIVITY</span><span>GROWTH</span></div>
      </aside>
    </section>

    <section class="services-section" id="services" aria-labelledby="services-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">WHAT WE DO</p>
          <h2 id="services-title">Make your next move count.</h2>
        </div>
        <p>From the first idea to the final result, we bring the right pieces together to help your brand move forward.</p>
      </div>
      <div class="service-grid">
        <article class="service-card">
          <span class="service-number">01</span>
          <h3>Social media</h3>
          <p>Thoughtful content and consistent publishing that build a real connection with your audience.</p>
        </article>
        <article class="service-card">
          <span class="service-number">02</span>
          <h3>Brand identity</h3>
          <p>A distinctive look and clear voice that make your business easy to recognize and remember.</p>
        </article>
        <article class="service-card">
          <span class="service-number">03</span>
          <h3>Photo &amp; video</h3>
          <p>Professional visuals that tell your story and show the value behind what you do.</p>
        </article>
        <article class="service-card">
          <span class="service-number">04</span>
          <h3>Digital advertising</h3>
          <p>Focused campaigns that put your offer in front of the people most likely to care.</p>
        </article>
        <article class="service-card">
          <span class="service-number">05</span>
          <h3>Marketing strategy</h3>
          <p>A practical plan, clear priorities, and measurable steps for sustainable growth.</p>
        </article>
        <article class="service-card">
          <span class="service-number">06</span>
          <h3>Brand partnerships</h3>
          <p>Relevant creator and business collaborations that help your brand reach new audiences.</p>
        </article>
      </div>
    </section>

    <section class="contact-section" id="contact" aria-labelledby="contact-title">
      <div class="contact-intro">
        <p class="eyebrow">LET'S BUILD SOMETHING</p>
        <h2 id="contact-title">Your next chapter starts with a conversation.</h2>
        <p>Tell us what you are working on. We would love to hear from you.</p>
      </div>
      <div class="contact-details">
        <div class="contact-item">
          <span>CALL OR WHATSAPP</span>
          <div class="contact-actions">
            <a href="tel:+250781357833">+250 781 357 833</a>
            <a href="https://wa.me/250781357833" target="_blank" rel="noopener noreferrer">WhatsApp</a>
          </div>
        </div>
        <a href="mailto:audivamarketingagency@gmail.com"><span>EMAIL</span>audivamarketingagency@gmail.com</a>
        <a href="https://www.google.com/maps/search/?api=1&amp;query=Rindiro%2C%20Kibagabaga%2C%20Kimironko%2C%20Gasabo%2C%20Kigali%2C%20Rwanda" target="_blank" rel="noopener noreferrer"><span>FIND US</span>Kigali, Rwanda</a>
      </div>
    </section>
  </div>`, {
    bodyClass: 'landing-page',
    headerNote: 'Marketing agency | Kigali',
    description: 'AUDIVA helps ambitious brands in Rwanda grow through marketing strategy, creative work, and digital campaigns.'
  });
}

function authPage({ title, heading, description, action, submitLabel, switchText, switchHref, switchLabel, email = '', error = '', csrfToken }) {
  const errorBlock = error ? `<p class="form-error" role="alert">${escapeHtml(error)}</p>` : '';
  return page(title, `<section class="card">
    <p class="eyebrow">AUDIVA MEMBER PORTAL</p>
    <h1>${escapeHtml(heading)}</h1>
    <p class="muted">${escapeHtml(description)}</p>
    ${errorBlock}
    <form method="post" action="${action}">
      <input type="hidden" name="_csrf" value="${escapeHtml(csrfToken)}">
      <label for="email">Email address</label>
      <input id="email" name="email" type="email" autocomplete="email" maxlength="254" value="${escapeHtml(email)}" required>
      <label for="password">Password</label>
      <input id="password" name="password" type="password" autocomplete="${action === '/register' ? 'new-password' : 'current-password'}" minlength="12" maxlength="128" required>
      ${action === '/register' ? '<p class="hint">Use at least 12 characters.</p>' : ''}
      <button type="submit">${escapeHtml(submitLabel)}</button>
    </form>
    <p class="switch-link">${escapeHtml(switchText)} <a href="${switchHref}">${escapeHtml(switchLabel)}</a></p>
  </section>`);
}

function csrfTokenFor(req) {
  if (!req.session.csrfToken) {
    req.session.csrfToken = randomBytes(32).toString('hex');
  }
  return req.session.csrfToken;
}

function csrfIsValid(req) {
  const expected = req.session.csrfToken;
  const provided = req.body && req.body._csrf;
  if (typeof expected !== 'string' || typeof provided !== 'string') {
    return false;
  }
  const expectedBuffer = Buffer.from(expected);
  const providedBuffer = Buffer.from(provided);
  return expectedBuffer.length === providedBuffer.length && timingSafeEqual(expectedBuffer, providedBuffer);
}

function regenerateSession(req) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => error ? reject(error) : resolve());
  });
}

function saveSession(req) {
  return new Promise((resolve, reject) => {
    req.session.save((error) => error ? reject(error) : resolve());
  });
}

function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

function createApp({ pool, sessionSecret, production = process.env.NODE_ENV === 'production' }) {
  if (!pool || typeof pool.query !== 'function') {
    throw new Error('A PostgreSQL pool is required.');
  }
  if (typeof sessionSecret !== 'string' || Buffer.byteLength(sessionSecret) < 32) {
    throw new Error('SESSION_SECRET must contain at least 32 bytes.');
  }

  const app = express();
  const dummyPasswordHash = hashPassword(randomBytes(32).toString('base64url'));
  const sessionStore = new PgSessionStore({
    pool,
    tableName: 'user_sessions',
    createTableIfMissing: true
  });

  app.disable('x-powered-by');
  if (production) {
    app.set('trust proxy', 1);
  }
  app.use(helmet());
  app.use(express.urlencoded({ extended: false, limit: '10kb' }));
  app.use(session({
    name: 'audiva.sid',
    store: sessionStore,
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
      httpOnly: true,
      secure: production,
      sameSite: 'lax',
      maxAge: SESSION_MAX_AGE
    }
  }));
  app.use(express.static(path.join(__dirname, '..', 'public'), { index: false, maxAge: production ? '1h' : 0 }));

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: 'Too many attempts. Please wait a little while and try again.'
  });

  app.get('/healthz', asyncRoute(async (_req, res) => {
    await pool.query('SELECT 1');
    res.status(200).json({ status: 'ok' });
  }));

  app.get('/', (req, res) => {
    if (req.session.userId) {
      return res.redirect('/account');
    }
    res.send(landingPage());
  });

  app.get('/register', (req, res) => {
    if (req.session.userId) {
      return res.redirect('/account');
    }
    res.send(authPage({
      title: 'Create account',
      heading: 'Create your account',
      description: 'Join the AUDIVA member portal.',
      action: '/register',
      submitLabel: 'Create account',
      switchText: 'Already registered?',
      switchHref: '/login',
      switchLabel: 'Sign in',
      csrfToken: csrfTokenFor(req)
    }));
  });

  app.post('/register', authLimiter, asyncRoute(async (req, res) => {
    const email = normalizeEmail(req.body.email);
    const password = req.body.password;
    if (!isValidEmail(email) || typeof password !== 'string' || password.length < 12 || Buffer.byteLength(password, 'utf8') > 1024) {
      return res.status(400).send(authPage({
        title: 'Create account',
        heading: 'Create your account',
        description: 'Join the AUDIVA member portal.',
        action: '/register',
        submitLabel: 'Create account',
        switchText: 'Already registered?',
        switchHref: '/login',
        switchLabel: 'Sign in',
        email,
        error: 'Enter a valid email address and a password of at least 12 characters.',
        csrfToken: csrfTokenFor(req)
      }));
    }
    if (!csrfIsValid(req)) {
      return res.status(403).send(page('Request expired', '<section class="card"><h1>Request expired</h1><p class="muted">Refresh the page and try again.</p><a class="button-link" href="/register">Return to sign up</a></section>'));
    }

    const passwordHash = await hashPassword(password);
    let result;
    try {
      result = await pool.query(
        'INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id, email',
        [email, passwordHash]
      );
    } catch (error) {
      if (error.code === '23505') {
        return res.status(400).send(authPage({
          title: 'Create account',
          heading: 'Create your account',
          description: 'Join the AUDIVA member portal.',
          action: '/register',
          submitLabel: 'Create account',
          switchText: 'Already registered?',
          switchHref: '/login',
          switchLabel: 'Sign in',
          email,
          error: 'That account could not be created. If you have an account, sign in instead.',
          csrfToken: csrfTokenFor(req)
        }));
      }
      throw error;
    }

    await regenerateSession(req);
    req.session.userId = result.rows[0].id;
    req.session.csrfToken = randomBytes(32).toString('hex');
    await saveSession(req);
    res.redirect(303, '/account');
  }));

  app.get('/login', (req, res) => {
    if (req.session.userId) {
      return res.redirect('/account');
    }
    res.send(authPage({
      title: 'Sign in',
      heading: 'Welcome back',
      description: 'Sign in to your AUDIVA account.',
      action: '/login',
      submitLabel: 'Sign in',
      switchText: 'New to AUDIVA?',
      switchHref: '/register',
      switchLabel: 'Create an account',
      csrfToken: csrfTokenFor(req)
    }));
  });

  app.post('/login', authLimiter, asyncRoute(async (req, res) => {
    const email = normalizeEmail(req.body.email);
    const password = req.body.password;
    if (!isValidEmail(email) || typeof password !== 'string' || Buffer.byteLength(password, 'utf8') > 1024) {
      return res.status(400).send(authPage({
        title: 'Sign in',
        heading: 'Welcome back',
        description: 'Sign in to your AUDIVA account.',
        action: '/login',
        submitLabel: 'Sign in',
        switchText: 'New to AUDIVA?',
        switchHref: '/register',
        switchLabel: 'Create an account',
        email,
        error: 'Email or password is incorrect.',
        csrfToken: csrfTokenFor(req)
      }));
    }
    if (!csrfIsValid(req)) {
      return res.status(403).send(page('Request expired', '<section class="card"><h1>Request expired</h1><p class="muted">Refresh the page and try again.</p><a class="button-link" href="/login">Return to sign in</a></section>'));
    }

    const result = await pool.query('SELECT id, email, password_hash FROM users WHERE email = $1', [email]);
    const user = result.rows[0];
    const passwordHash = user ? user.password_hash : await dummyPasswordHash;
    const passwordMatches = await verifyPassword(password, passwordHash);
    if (!user || !passwordMatches) {
      return res.status(401).send(authPage({
        title: 'Sign in',
        heading: 'Welcome back',
        description: 'Sign in to your AUDIVA account.',
        action: '/login',
        submitLabel: 'Sign in',
        switchText: 'New to AUDIVA?',
        switchHref: '/register',
        switchLabel: 'Create an account',
        email,
        error: 'Email or password is incorrect.',
        csrfToken: csrfTokenFor(req)
      }));
    }

    await regenerateSession(req);
    req.session.userId = user.id;
    req.session.csrfToken = randomBytes(32).toString('hex');
    await saveSession(req);
    res.redirect(303, '/account');
  }));

  app.get('/account', asyncRoute(async (req, res) => {
    if (!req.session.userId) {
      return res.redirect('/login');
    }
    const result = await pool.query('SELECT email FROM users WHERE id = $1', [req.session.userId]);
    if (!result.rows[0]) {
      req.session.destroy((error) => {
        if (error) {
          return res.status(500).send(page('Error', '<section class="card"><h1>Something went wrong</h1><p class="muted">Please try again.</p></section>'));
        }
        res.clearCookie('audiva.sid');
        res.redirect(303, '/login');
      });
      return;
    }
    const email = escapeHtml(result.rows[0].email);
    res.send(page('Your account', `<section class="card">
      <p class="eyebrow">AUDIVA MEMBER PORTAL</p>
      <h1>You are signed in.</h1>
      <p class="muted">Account: <strong>${email}</strong></p>
      <form method="post" action="/logout">
        <input type="hidden" name="_csrf" value="${escapeHtml(csrfTokenFor(req))}">
        <button class="secondary" type="submit">Sign out</button>
      </form>
    </section>`));
  }));

  app.post('/logout', asyncRoute(async (req, res) => {
    if (!csrfIsValid(req)) {
      return res.status(403).send(page('Request expired', '<section class="card"><h1>Request expired</h1><p class="muted">Refresh the page and try again.</p><a class="button-link" href="/account">Return to your account</a></section>'));
    }
    await new Promise((resolve, reject) => {
      req.session.destroy((error) => error ? reject(error) : resolve());
    });
    res.clearCookie('audiva.sid', { httpOnly: true, secure: production, sameSite: 'lax' });
    res.redirect(303, '/login');
  }));

  app.use((_req, res) => {
    res.status(404).send(page('Not found', '<section class="card"><h1>Page not found</h1><p class="muted">The page you requested does not exist.</p><a class="button-link" href="/">Go to AUDIVA</a></section>'));
  });

  app.use((error, _req, res, next) => {
    if (res.headersSent) {
      return next(error);
    }
    console.error('Request failed', { message: error.message, code: error.code });
    res.status(500).send(page('Error', '<section class="card"><h1>Something went wrong</h1><p class="muted">Please try again shortly.</p></section>'));
  });

  return app;
}

module.exports = { createApp };
