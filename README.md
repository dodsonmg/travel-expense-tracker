# Travel Expense Tracker

An offline-first PWA for tracking individual trip expenses by category —
Transport, Accommodation, Food & Dining, Pet Sitting, Entertainment, Misc.

No backend, no accounts, no sync. All data lives on the device (IndexedDB);
data leaves only through files you choose to export or back up. See
[`SPEC.md`](./SPEC.md) for the full product spec and [`TEST_PLAN.md`](./TEST_PLAN.md)
for test coverage.

## Features

- **Fast expense entry** — category dropdown, GBP and USD side by side, date
  defaulting to today but freely editable, optional note.
- **Receipt photos** — up to two optional device-local photos or PDFs (up to 10 MB each) per expense, added or edited from Entry/List, including clipboard screenshots where supported. Photos are not included in JSON backups.
- **Dual currency, no conversion** — GBP (receipt) and USD (once the charge
  lands on the card) are tracked separately and **never summed together**. An
  expense with GBP but no USD yet is flagged **"USD pending."** USD is the
  total that matters once it's filled in.
- **Totals by category** — GBP/USD kept separate, USD-pending rows flagged, a
  grand total row.
- **Exports** — a formatted **`.xlsx`** (ExcelJS) with a totals sheet (pending
  rows highlighted) plus raw rows, and a plain **CSV**. Shared via the Web
  Share API where available, or downloaded.
- **Receipt ZIP** — spreadsheet with matching receipt filenames and original attachments.
- **Installable & offline** — "Add to Home Screen"; works with no signal
  after first load. The app checks on registration, foreground, reconnection and every 15 minutes while visible and online. Help shows the build ID, last successful check and Check for updates button. Save unfinished work before choosing Reload; dismissing the alert leaves Reload available in Help.
- **Help** — iPhone and Android installation steps and common workflow questions.
- **Multi-trip** — create, rename, switch between, and delete trips from a
  header trip switcher. Each trip has its own expenses and per-category
  budget; a device always keeps at least one trip.
- **Annual spending** — calendar-year actual/planned USD totals across all trips, including archived trips; by trip, category and month; trip list sorts by expenditure, name or latest expense date. Active-trip budgets remain available separately. Consistent destination names (e.g. UK – Nov 2026) help group trips when sorted by name.
- **Trip archiving & rollup** — archive a finished trip to hide it from the
  everyday switcher list (still reachable via "Show archived," never
  deleted) and from the **Active budgets** mode of Rollup, which shows one tile per active trip
  (Budget/Actual/Planned/Remaining) plus a grand total across all of them.
- **Attachment backup** — full ZIP backup and confirmed restore, including photos and PDFs; legacy JSON still supported.
- **Full backup/restore** — a versioned, round-trippable JSON snapshot of
  every trip and expense on the device (distinct from the CSV/`.xlsx`
  exports, which are single-trip and display-oriented), with a confirm-gated
  restore and a dismissible nudge toast once it's been a while and enough
  has changed since the last backup.

## Tech stack

- [Vite](https://vite.dev) + [React 19](https://react.dev) + TypeScript (strict)
- [localForage](https://localforage.github.io/localForage/) over IndexedDB
- [vite-plugin-pwa](https://vite-pwa-org.netlify.app/) (service worker, manifest)
- CSV export is hand-rolled (no dependency); `.xlsx` via
  [ExcelJS](https://github.com/exceljs/exceljs), lazy-loaded and precached
- [Vitest](https://vitest.dev) + Testing Library, ESLint (flat config)

## Getting started

```bash
npm install
npm run dev        # http://localhost:5173/travel-expense-tracker/
```

The app is best viewed in a mobile viewport (Chrome/Safari DevTools device
mode). Data persists across reloads via IndexedDB.

### Scripts

| Script | What it does |
|--------|--------------|
| `npm run dev` | Vite dev server |
| `npm run build` | Type-check + production build → `dist/` |
| `npm run preview` | Serve the production build (test PWA/offline here) |
| `npm run typecheck` | `tsc` without emitting |
| `npm run lint` | ESLint over the project |
| `npm test` | Run the Vitest suite once |
| `npm run test:watch` | Vitest in watch mode |
| `npm run coverage` | Test coverage report |
| `npm run gen-icons` | Regenerate the app icon (travel hedgehog) |

> **PWA note:** the service worker only runs against a built app. To test
> install/offline behavior, run `npm run build && npm run preview` and open it
> on the phone (localhost or HTTPS).

## Project structure

```
src/
  types.ts          Domain model + fixed category set; isUsdPending
  db.ts             IndexedDB load/save (localForage): a trips registry +
                     activeTripId + lastBackup, plus per-trip expense keys.
                     Migrates pre-multi-trip data into a trip on first load.
  useTrips.ts       Owns the trip registry: create/rename/delete/select,
                     per-trip budget, archive/unarchive
  useTripData.ts    Owns one trip's expenses (loads once per active trip,
                     mirrors to IndexedDB)
  useAllTripsData.ts  Read-only, cross-trip expenses for the Rollup tab and
                     the backup nudge's edit count
  useBackup.ts      IO for full JSON backup/restore (fresh-read export,
                     validate-then-write restore)
  useBackupNudge.ts Nudges toward a backup once both a time and an
                     edit-count threshold since the last one are crossed
  lib/              Pure logic, no React — unit-tested
    totals.ts       By-category totals + grand total (GBP & USD separate)
    budget.ts       Budget vs. actual vs. planned, per-trip and cross-trip
    backup.ts       Full JSON backup file format + validation
    report.ts       Shared export model consumed by both exporters
    csv.ts          CSV export
    xlsx.ts         Formatted .xlsx export (ExcelJS, dynamically imported)
    share.ts        Web Share API + download-fallback helpers
    format.ts       Currency + date helpers; trip-name slugify for filenames
    id.ts           Shared id generator
  components/       One file per screen (Entry, List, Totals, Budget,
                    Rollup, Export) + TripSwitcher (header trip
                    create/rename/switch/delete/archive) + UpdateToast +
                    BackupNudgeToast + BackupPanel (rendered inside Export)
  App.tsx           Tab shell
scripts/gen-icons.mjs  Rasterizes the travel hedgehog SVG to every icon size (sharp)
```

The domain invariants (currencies never summed, fixed category order, USD
pending) are documented in [`CLAUDE.md`](./CLAUDE.md) and covered by tests in
`src/lib` and `src/*.test.ts`.

## Testing

```bash
npm test          # unit tests for the lib layer + component tests
npm run coverage
```

See [`TEST_PLAN.md`](./TEST_PLAN.md) for the full coverage plan, including the
manual PWA/offline verification pass.

## Deployment

Deployed to **GitHub Pages** via GitHub Actions on every push to `main`.
`vite.config.ts` sets `base` to `/travel-expense-tracker/` for Pages; set
`VITE_BASE=/` for a root deploy (Netlify / custom domain):

```bash
VITE_BASE=/ npm run build
```

CI (`.github/workflows/ci.yml`) runs lint, type-check, tests, and build on
pushes and PRs; `deploy.yml` publishes `dist/` to Pages.

The app icon is regenerated with `npm run gen-icons` (`scripts/gen-icons.mjs`,
using `sharp` — no browser needed).

## Roadmap

MVP (this scaffold) is Phase 1 in [`SPEC.md`](./SPEC.md). Phases 2–5 are done:

- **Phase 2 — budgeting:** pre-trip budget per category, budget-vs-actual view.
- **Phase 3 — multi-trip:** trip creation/switching/rename/delete via the
  header trip switcher; per-trip budgets and exports.
- **Phase 4 — data safety:** full JSON backup/restore (versioned,
  round-trippable, distinct from the CSV/`.xlsx` exports) with a dismissible
  backup nudge. Receipt attachments and full ZIP backup/restore are implemented.
- **Phase 5 — trip archiving & rollup:** archive/unarchive a trip without
  deleting its data; a Rollup tab summarizing all active trips'
  budget/actual/planned/remaining.

Annual spending is the default Rollup mode; Active budgets remains separately available.
