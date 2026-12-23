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
- Records without `uploadedAt` are unfinished uploads. Never show them. The daily job deletes them after a day.
- `GET /:id/file` checks access, then redirects to a link that lasts 5 minutes.
- The R2 settings are optional; without them only document uploads and opening fail. The bucket needs a CORS rule allowing `PUT` with `content-type` from the portal's address.

## Sign-in

- The portal sends a Google ID token to `POST /api/auth/google`. Only invited emails get in; after the first sign-in the Google account id is what's matched.
- Sessions are httpOnly cookies lasting 30 days; the database stores only a hash of the token.
- Users are loaded on each request, so role changes and removed access apply immediately.
- Requests that change data must come from `APP_ORIGIN`.
- `FIRST_ADMIN_EMAIL` becomes an admin at startup only if no active admin exists.

## Insurance, work orders and the dashboard

- A policy counts as `replaced` once a later one of the same type covers the property. Renewing adds a new policy; the old one stays as history.
- Receipts are documents with a `workOrderId`, so they also appear in the property's documents.
- `src/lib/deadlines.ts` lists the leases, policies and LLC filings that need attention. The dashboard and the reminder emails both use it.

## Daily job

- `src/daily.ts` sends reminders and removes unfinished uploads. Run it with `pnpm daily:dev`, or `pnpm daily` after a build. Heroku Scheduler will run it, and may skip or repeat a run.
- Reminders go to active admins and managers through Gmail, once for each of the 90, 60 and 30-day periods. Each is claimed in the `reminders` collection before sending, so repeated or simultaneous runs don't send twice, and a missed day is caught up.
- Overdue items are shown on the dashboard, not emailed.
- `daily:dev` uses the database and Gmail account in `.env`, so it sends real email.

## Sample data

- `pnpm seed` in `apps/api` fills the database in `.env` with made-up records covering every status, and `pnpm seed --clear` removes them. It refuses production and any database not named `dev…`, `test…` or `local…`.
- The records are in `src/seed/data.ts`, with dates relative to today, so seed again when they go stale. That resets edits to sample records and leaves everyone else's alone.
- Sample ids start with `5eed5eed`. Sample admins and managers stay disabled so they are never emailed or counted as the first admin, and sample deadlines are marked as already reminded.
