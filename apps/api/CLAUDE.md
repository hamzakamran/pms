# API

Express 5, Mongoose, MongoDB Atlas. Will be hosted on Heroku.

## Layout

- `src/env.ts`: validated settings. Read `env`, never `process.env`.
- `src/app.ts`: middleware order and routes. Everything mounted after `requireUser` needs a signed-in user.
- `src/routes/`: one router per resource
- `src/models/`: Mongoose models, each with a `toX` function that builds the response. Never send raw documents.
- `src/lib/`, `src/middleware/`: sessions, errors, access checks

## Conventions

- Parse every body and id with a schema from `@pms/shared`. A failed parse becomes a 400 with messages per field.
- Throw `HttpError` for expected failures. Express 5 handles rejected promises, so don't wrap handlers in try/catch.
- Protect writes with `requireRole('manager')`. The signed-in user is `res.locals.user`.
- Write error messages for the person using the portal.

## Sign-in

- The portal sends a Google ID token to `POST /api/auth/google`. Only invited emails get in; after the first sign-in the Google account id is what's matched.
- Sessions are httpOnly cookies lasting 30 days; the database stores only a hash of the token.
- Users are loaded on each request, so role changes and removed access apply immediately.
- Requests that change data must come from `APP_ORIGIN`.
- `FIRST_ADMIN_EMAIL` becomes an admin at startup only if no active admin exists.

## Planned

- Files go in a private Cloudflare R2 bucket, opened through short-lived links after an access check. Don't save uploads to disk: Heroku wipes it.
- Heroku Scheduler runs a daily job for rent charges and 90/60/30-day expiry reminders, sent through Gmail. Runs can be skipped or repeated, so the job must catch up and must not send twice.
- Rent balances and paid/partial/late status are calculated from charges and payments, never stored.
- Leases attach to units. A single-family home gets one unit automatically.
