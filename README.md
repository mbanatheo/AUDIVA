# AUDIVA

AUDIVA is a multilingual Vite/React marketing site and Express member portal
with a moderated seller marketplace and client order confirmation. User
accounts, offers, orders, and sessions are stored in PostgreSQL.

## Local development

Use Node.js 20 or newer.

1. Install dependencies with `npm ci`.
2. Run `npm run dev` to start the Vite frontend.

The local Vite server proxies API requests to the deployed Render backend.
Actions in the local preview, including account registration and submitting
offers or orders, use live service data. To use an isolated local backend
instead, configure PostgreSQL and `.env`, start it with `npm start`, and change
the `/api` proxy target in `vite.config.js` to `http://localhost:3000`.

The app creates its database tables on startup. The homepage at `/` introduces
AUDIVA's services and contact information. The marketplace at `/marketplace`
shows approved seller offers. Signed-in users can submit offers for review;
offers are not public until an administrator approves them.
Signed-in clients can add approved offers to a cart and submit an order.
Administrators can confirm or reject pending client orders in `/admin`.

Set `ADMIN_EMAILS` to a comma-separated list of administrator email addresses.
Each administrator must create an account using an allowlisted address. Admins
can review pending offers at `/admin`. Registration does not verify mailbox
ownership, so only allowlist addresses you control; the allowlist alone is not
proof that an account owner controls that email address. The language selector
supports English, Kinyarwanda, and French. Passwords are stored as scrypt
hashes, and sessions use HTTP-only, same-site cookies backed by PostgreSQL.

## Render deployment

Create a Node web service from this repository with:

- Build command: `npm ci`
- Start command: `npm start`
- `DATABASE_URL`: the database's **internal** Render connection URL
- `SESSION_SECRET`: a randomly generated secret (at least 32 bytes)
- `ADMIN_EMAILS`: comma-separated email addresses allowed to moderate offers

Keep the web service in the same Render region as the database. The application
requires HTTPS in production and uses the internal database connection.

The current free Render Postgres instance is for testing only and expires
January 4, 2027. Upgrade it before using it for persistent customer accounts.

## Vercel frontend

The Vercel project builds the React frontend with `npm run build` (or
`vite build`) and publishes the generated `dist/` directory. `vercel.json`
rewrites `/api/*` requests to the Render backend so session cookies remain
first-party on the Vercel domain. Update its destination if the Render service
URL changes.

The Render backend must allow the production Vercel origin in `CORS_ORIGINS`.
The Render blueprint currently allowlists `audivamarketingagency@gmail.com` in
`ADMIN_EMAILS`; edit `render.yaml` to change it. That administrator must
register before confirming orders or reviewing seller offers. The API proxy
keeps session cookies first-party on Vercel with `Secure`, `HttpOnly`, and
`SameSite=Lax` attributes.
