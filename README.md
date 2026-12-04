# AUDIVA

AUDIVA is a marketing homepage and member portal with account registration,
sign-in, and sign-out. User records and server-side sessions are stored in
PostgreSQL.

## Local development

Use Node.js 20 or newer and a PostgreSQL database.

1. Install dependencies with `npm ci`.
2. Set `DATABASE_URL` to your PostgreSQL connection string.
3. Set `SESSION_SECRET` to a random secret of at least 32 bytes.
4. Run `npm start`.

The app creates the `users` table on startup. Sign up at `/register`; successful
sign-ins are redirected to `/account`. Passwords are stored as scrypt hashes,
and sessions use HTTP-only, same-site cookies backed by PostgreSQL.
The homepage at `/` introduces AUDIVA's services and contact information, with
a Client Login link to the existing sign-in flow.

## Render deployment

Create a Node web service from this repository with:

- Build command: `npm install`
- Start command: `npm start`
- `DATABASE_URL`: the database's **internal** Render connection URL
- `SESSION_SECRET`: a randomly generated secret (at least 32 bytes)

Keep the web service in the same Render region as the database. The application
requires HTTPS in production and uses the internal database connection.

The current free Render Postgres instance is for testing only and expires
January 4, 2027. Upgrade it before using it for persistent customer accounts.
