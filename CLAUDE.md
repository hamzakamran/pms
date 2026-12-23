# Property management monorepo

Software for a family company that manages its own properties and other people's. Invite-only.

- `apps/api`: Express + MongoDB API. Details in `apps/api/CLAUDE.md`.
- `apps/admin`: React admin portal. Details in `apps/admin/CLAUDE.md`.
- `packages/shared`: Zod schemas, types and role rules used by every app. Ships TypeScript source, no build step.

App-specific details belong in that app's `CLAUDE.md`, not here.

## Commands

Run from the root:

- `pnpm dev`: API on :4000 and portal on :4001
- `pnpm check`: type checks, lint and production builds. Run before calling work done.
- `pnpm format`: Prettier

Ports: the API uses 4000. Frontend apps count up from 4001 (admin is 4001, the next app is 4002).

## Git

- Work directly on `main` for now. Production deploys from `main`, so run `pnpm check` before every push.
- The GitHub repository is public: never commit secrets, real tenant or property data, or documents.

## Rules

- Every app is designed for phones first. The admin portal must also work well on desktop.
- Keep testing to an absolute minimum. Run `pnpm check`, and only test core API work, with a few quick checks of the main behavior. No automated test suite.
- Request shapes live in `packages/shared`; the API and the forms validate with the same schema.
- Money is whole cents, in fields ending in `Cents`.
- Calendar dates (lease dates, due dates) are `YYYY-MM-DD` strings. Use `Date` only for moments in time.
- Archive business records; don't delete them.
- Rent rules live in `packages/shared/src/ledger.ts`, so the API and the forms always agree on what is owed.
- Roles, least to most access: viewer, manager, admin. Viewers read, managers also edit, admins also manage people. Managers can see all information.
- TypeScript stays on 6.0 until typescript-eslint supports 7.
- Never commit `.env` files. Add new settings to `.env.example`.
