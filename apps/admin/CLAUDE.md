# Admin portal

React, Vite, Tailwind 4, shadcn/ui, TanStack Query, React Router, React Hook Form. Will be hosted on Vercel, which forwards `/api` to the API so cookies stay same-origin. Vite's proxy does this in development.

## Layout

- `src/main.tsx`: all routes
- `src/pages/`: one file per screen
- `src/features/<name>/`: data hooks and components for one area
- `src/components/ui/`: shadcn components, adjusted for touch. After adding one, check its phone size.
- `src/layout/`: app shell, navigation, page header

## Conventions

- Call the API through `src/lib/api.ts`, inside TanStack Query hooks in `features/`.
- Forms use `useApiForm` with a shared schema, inside `FormDialog` and `FormBody`, with inputs from `components/form-fields.tsx`. Use `MoneyField` for `...Cents` fields.
- Every screen that loads data shows `QueryStatus` for loading and errors, plus an empty state that says what to do next.
- Archived records go in `ArchivedList`; archive and restore with `ArchiveButton`.
- Show statuses with `StatusBadge`, through `LeaseBadge`, `RentBadge` or `WorkOrderBadges` where they fit. Use `Stats` for the figures at the top of a page.
- A `FormDialog` inside another form needs its submit event stopped, as in `TenantPicker`, or both forms submit.
- Query keys used by more than one feature live in `src/lib/query-client.ts`.
- Hide what a role can't use with `CanEdit` or `RequireRole`. The API still enforces it.

## Design

- Clean, neutral and light, with one green accent (`primary`) for main actions and the current location. Amber (`warning`) and red (`destructive`) only signal status.
- Colors are tokens in `src/index.css`; don't hard-code them. Font: Hanken Grotesk.
- Write phone styles first, then add `md:` for desktop. Phones get a bottom bar, stacked cards and full-screen forms; desktop gets a sidebar and tables.
- Touch targets are at least 44px on phones. Inputs use 16px text on phones so iOS doesn't zoom.
- Plain sentence-case wording. A button says what it does: "Add person", not "Submit".
