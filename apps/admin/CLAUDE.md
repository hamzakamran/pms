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
- Forms use `useApiForm` with a shared schema, inside `FormDialog` and `FormBody`, with inputs from `components/form-fields.tsx`. Use `MoneyField` for `...Cents` fields, which formats dollars as you type, and `PhoneField` for phone numbers, which are stored as ten digits and shown with `formatPhone`.
- Every form passes `saved`, the message shown once it succeeds. Confirm anything else that changes data with `showToast`.
- Every screen that loads data shows `QueryStatus` for loading and errors, plus an `EmptyState` that says what to do next.
- Lists are a `DataTable`. Each column says where it goes in the stacked phone rows (`phone`) and how much room it needs on desktop (`needs`).
- A record's page is a `PageHeader`, optional `Stats`, then `DetailLayout` with its facts in the aside.
- Archived records go in `ArchivedList`. Archive from the page header with `ArchiveMenu`, or inside an edit dialog with `ArchiveButton` in a `FormExtra`. Archiving offers an undo, so it isn't confirmed; use `ConfirmDialog` for what can't be undone that way.
- Show statuses with `StatusBadge`, through `LeaseBadge`, `RentBadge` or `WorkOrderBadges` where they fit.
- A `FormDialog` inside another form needs its submit event stopped, as in `TenantPicker`, or both forms submit.
- Query keys used by more than one feature live in `src/lib/query-client.ts`.
- Hide what a role can't use with `CanEdit` or `RequireRole`. The API still enforces it.

## Design

- Architectural and calm: warm off-white page, white surfaces, hairline borders. Forest green (`primary`) is for main actions and the current location, sage for quieter marks. No gradients, and shadows only on things that float.
- `src/index.css` is the source of truth. Don't hard-code colors, radiuses or shadows.
- Pick text styles by role: `type-display`, `type-title`, `type-figure`, `type-heading`, `type-meta`, `type-caption`. Plain text needs no class. Font: Geist.
- Other shared utilities: `surface` (white bordered container), `focus-ring`, `text-link`. Don't nest surfaces.
- Only statuses that need attention get a filled chip (`warning`, `bad`). The rest are a dot and plain text.
- Money is `formatAmount` in table columns, so cents line up, and `formatMoney` everywhere else.
- `Elevation` draws a property as its units: filled is leased, pale has a lease coming, hollow is vacant. Always put the same facts in words beside it.
- One primary button per view.
- Write phone styles first, then add `md:` for desktop. Phones get a bottom bar, stacked cards and full-screen forms; desktop gets a sidebar (an icon rail on tablets, or when collapsed) and tables.
- Touch targets are at least 44px on phones. Inputs use 16px text on phones so iOS doesn't zoom.
- Plain sentence-case wording. A button says what it does: "Add person", not "Submit".
