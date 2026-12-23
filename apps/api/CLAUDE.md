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

## Records

- Updates are `PUT` with the full record: `replaceFields` clears any field left out.
- Archive and restore are `POST /:id/archive` and `/:id/restore`. Lists return archived records too, with `archivedAt` set; the portal separates them.
- Leases attach to units, so every property has at least one. A single-family home has exactly one, labelled `SINGLE_FAMILY_UNIT_LABEL`.
- Use a transaction when a change must touch several collections together (see creating a property).

## Leases and rent

- A lease and its renewals share a `tenancyId` (the first lease's id) and one ledger, so a balance carries over when a lease is renewed.
- Rent charges are calculated from the lease terms, never stored, and so are balances and paid/partial/late status. Only payments and one-off charges or credits are saved, as ledger entries.
- `src/lib/leases.ts` works out each lease's status and last day from the other leases on its unit. Load leases through it, not from the model.
- Change leases only inside `changeLeases`: it makes simultaneous changes wait and rejects overlapping leases.
- Rent keeps adding up after the end date until the lease is renewed, the move-out is recorded, or another lease starts on the unit.
- Use `today()` from `src/lib/today.ts` for the current date. The server runs in UTC; `TIME_ZONE` says where the business is.

## Documents

- Files live in a private Cloudflare R2 bucket and never pass through the API: `POST /api/documents` returns an upload link, the browser sends the file, then `/:id/complete` checks it arrived. Heroku wipes its own disk, so never save files there.
- Records without `uploadedAt` are unfinished uploads. Never show them.
- `GET /:id/file` checks access, then redirects to a link that lasts 5 minutes.
- The R2 settings are optional; without them only document uploads and opening fail. The bucket needs a CORS rule allowing `PUT` with `content-type` from the portal's address.

## Sign-in

- The portal sends a Google ID token to `POST /api/auth/google`. Only invited emails get in; after the first sign-in the Google account id is what's matched.
- Sessions are httpOnly cookies lasting 30 days; the database stores only a hash of the token.
- Users are loaded on each request, so role changes and removed access apply immediately.
- Requests that change data must come from `APP_ORIGIN`.
- `FIRST_ADMIN_EMAIL` becomes an admin at startup only if no active admin exists.

## Planned

- Heroku Scheduler runs a daily job for 90/60/30-day expiry reminders, sent through Gmail. Runs can be skipped or repeated, so the job must catch up and must not send twice. It should also delete unfinished uploads older than a day.
