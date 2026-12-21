# CLAUDE.md

Guidance for Claude Code in this repository. The owner writes in Polish; the UI is Polish, code and comments are English.

## Working principles

1. **Ask, don't assume.** Unclear intent: ask briefly in text before writing code. Bigger redesigns: propose first, build after an "ok".
2. **The simplest solution that works.** No speculative options, no building ahead of a need. Delete components that a change makes obsolete.
3. **Reuse before duplicating.** Check `app/components/ui/` and `app/utils/` first; one shared component used everywhere beats a look-alike.
4. **Don't touch unrelated code**, but point out problems you notice.
5. **Flag uncertainty.** Say what was checked (lint, typecheck, a measurement) and what was not.

## Stack

Nuxt 4, Nuxt UI v4, Tailwind 4, Pinia, ApexCharts, Drizzle ORM on Postgres (Neon), Zod 4, nuxt-auth-utils. TypeScript 6 (`vue-tsc` does not work with 7). pnpm.

## Commands

- `pnpm dev`, `pnpm build`
- `pnpm lint`, `pnpm typecheck`, `pnpm format` / `pnpm format:check`
- `pnpm db:generate` (SQL migration from the schema), `pnpm db:migrate`, `pnpm db:studio`
- `pnpm test:db` (Postgres in Docker, port 54390), then `pnpm test`: unit tests (`test/unit`) and API tests (`test/api`) that build the app, migrate a fresh database from zero and call the endpoints. Each API test makes its own user. `pnpm test:unit` needs no database. `pnpm test:e2e`: Playwright clicks through the main flows (`test/e2e`, one user, tests in order); select by role and visible text.
- A pre-commit hook (Husky + lint-staged) runs `eslint --fix` and `prettier --write` on staged files. CI runs format check, lint, typecheck, build and tests.

After a change: `npx prettier --write <files>`, `npx eslint <files>`, `npx nuxi typecheck`, and `pnpm test` when server logic changed (a new rule gets a test in `test/api`).

## Database safety

- `.env` holds several `DATABASE_URL` lines; only one is active. **Work on the test database only**; never change production without the owner's explicit consent. Before `pnpm db:migrate`, check which host the active line points to.
- Never print database passwords or full connection strings.
- The DB holds **more than one user** (a relative's account too). Every query filters by `user_id`; manual SQL as well. Never read or report other users' data.
- A schema change: edit `server/db/schema/*.ts`, `pnpm db:generate`, review the SQL, `pnpm db:migrate` on the test DB. Migrations under `server/db/migrations/` are generated, not formatted.
- The MyMoney MCP connector (claude.ai) talks to **production**: no writes through it.

## Server

```
server/api/[resource]/index.get.ts | index.post.ts | [id]/index.put.ts | [id]/index.delete.ts
```

- Endpoints are thin: validate, call a service with `userScope(event)`, wrap the result. They never import `db`, the schema or `drizzle-orm` (ESLint `no-restricted-imports` on `server/api/**` and `server/middleware/**`).
- All queries live in `server/utils/services/*.ts`, which take `user: UserScope` as the first argument (`forUser(userId)` in `server/utils/user-scope.ts`; MCP builds it the same way). Filter with `user.own(table, ...conditions)` or `user.one(table, id)`, insert with `userId: user.userId`. Ids a body points at (account, category, asset) go through `user.requireOwned({...}, tx)`; a bank, whose row the response needs, through `ownBank` in the accounts service.
- Params via `getValidatedRouterParams(event, idParamSchema.parse)`, body via `readValidatedBody(event, schema.parse)`.
- Request bodies live in `shared/schemas/index.ts` (fields in `shared/schemas/fields.ts`), shared by the forms and the endpoints; query and route params in `server/schema/query.ts`; limits in `VALIDATION` and enums in `shared/utils/const.ts`. PUT uses the same schema as POST. Only forms shaped differently from their body keep a schema in `app/schemas/`.
- Schemas carry no sentences: a check of our own adds `issue('key')` (a `ValidationKey`), and the browser words it through Zod's error map in `app/utils/validation.ts` (set up in `app/plugins/zod.client.ts`). The server keeps Zod's English. A new key needs its sentence in `MESSAGES`.
- Form state is typed `FormState<typeof schema>` (the schema's input without `null`).
- GET returns `satisfies APIResponse<Dto>`; POST, PUT and DELETE return `satisfies APIResponse` without data, unless a store puts the saved record in place (accounts, banks, categories): then `APIResponse<Dto>` with it.
- PUT and DELETE don't pre-select: `update/delete ... where(user.one(table, id)).returning()`, empty result = 404.
- Errors: `throw apiError(status, ERROR_CODES.X, params?)`; codes in `shared/utils/errors.ts`. The app turns a code into Polish with `errorMessage(e, fallback)` (`app/utils/errors.ts`); only codes the user can act on get their own sentence.
- Creating a record calls `requireBelowLimit(user, resource)` first. Limits live in `user_limits`: the row without `user_id` holds the defaults, a user's row overrides single columns; both change without a deploy (Drizzle Studio or SQL). A new resource needs a column and a counter in `server/utils/services/limits.ts`.
- Balances are the sum of transactions (`balanceDeltaSql`). An `adjustment` has a signed amount and stays out of income and expense; an account's opening balance is its one `isOpening` adjustment, a reconcile adds another (0 too) and keeps its day's balance: whatever changes transactions before that day wraps the change in `keepReconciles` (the same day counts as after it). A trade without an account comes from outside the app: it counts in Wkład and moves no balance.
- Joins use an explicit `db.select({...}).leftJoin(...)` (no Drizzle relations, so no `db.query.with`).
- Types: raw rows `App*` in `shared/types/entities.ts`, response shapes in `shared/types/dto.ts`. DTOs describe the JSON: a day is `YYYY-MM-DD` (mappers call `utcDay(date)`; forms send the day, `new Date(day)` stores it; a check keeps `transactions.date` at UTC midnight), a moment an ISO string, so the app needs no casts.

## UI conventions

**Layout**

- Layout follows the container, not the viewport: `@…/main:` (the page column) or a component's own `@container` (`UiPanel` and cards are containers).
- Root font size is 17px, so rem sizes are slightly larger than Tailwind's nominal pixels.

**Money and wording**

- Return is called **„Zwrot”**: the amount, then a smaller percent in `<span class="ms-1.5 text-xs">` (or `text-sm font-medium` next to large figures), no parentheses. `netClass(value)` colours it.
- What went in is **„Wkład”** (buys minus sells; an account counts its balance). Return % = gain / (start value + net invested).
- Amounts go through `UiAmount` (respects "hide amounts").
- Messages are short, natural and impersonal ("Dostępne do przydziału: …", not "Masz …"). Warnings that are not the user's mistake are yellow: a message is a `UiWarning`, a single figure `text-mm-warning-text` (amber in light mode, where yellow text is unreadable); input errors red.
- Wording is technical, without colloquialisms; an empty state reads "Brak …" ("Brak transakcji w tym okresie"), a missing record "Nie znaleziono …". One-line messages, placeholders and captions end without a period; text of two or more sentences keeps them.
- Name placeholders give an example ("np. Zakupy, Transport"), descriptions "Krótki opis...", amounts "0,00", searches "Szukaj ...".

**Colours**

- `mm-gain` / `mm-loss` and the yellow warning shades are deliberate and differ from Nuxt UI `success` / `error`; don't unify them. Text colours keep 4.5:1 against cards and pages (WCAG AA), edges of fields and focus outlines 3:1.
- Surfaces: page `bg-default`, cards `bg-muted`, inner boxes `bg-mm-inset`.

**Loading**

- Views must not jump when data arrives: skeletons match the final layout. Text lines use `UiSkeletonText` with the real text classes (`<UiSkeletonText class="text-2xl font-bold" width="w-36" />`); stacked block skeletons with margins collapse, so don't use them for text. Blocks are `UiSkeleton`, not `USkeleton`, which announces itself to screen readers as an alert.
- Tables are `UiTable` (UTable that loads in its own shape): `:skeleton="loading"` draws placeholder rows of the same columns, `skeleton-cells` gives a column another width, its own skeleton (`entrySkeleton` for an icon + two lines) or nothing; the cell slots step aside by themselves. UTable's own `loading` stays the bar.

**Shared building blocks** (`app/components/ui/`)

- `Table` (see Loading), `Panel` (titled card, optional "+" with `addItems` menu), `CardActions` (a card's corner buttons), `IconButton` (icon button whose `label` is its tooltip and accessible name), `ActionButton` (a row's small one, `action="edit|delete"`; `subject` names the record for screen readers), `AddButton`, `RowMenu` ("⋯" menu), `InfoPopover` (optional `tooltip`), `Warning` (a yellow alert), `Tiles` (picker tiles), `ChipPicker` (account / asset / category chips; `PickerField` wraps it as a form field with a "+" and a first-item tile), `ListRow`, `EmptyState` (`as="h1"` for a page's "Nie znaleziono"), `ModalButtons`, `ConfirmModal`, `Input*`, `SkeletonText`, `CardSkeleton`, `GroupHeaderSkeleton`.
- Table columns: `app/utils/table-columns.ts` (`trendCell`, sortable headers, action column).
- Modals open through `useModals()` (a fresh component per opening, so no reset watchers); forms live in `app/components/modal-form/` and submit through `useModalForm(state, { save, success, error, close })` (loading, toasts with `errorMessage`, change tracking). Dates in forms: `UiDateField` (the day as text; `quick` for Dziś / Wczoraj).
- Page data: `usePageData(key, load, errorText)` (SSR, lazy, one error toast; the key may follow a query; a return visit shows the last data while the fresh one comes). It returns `loading` (nothing to show yet) next to `pending`. Stores fetch with their own `useRequestFetch()`. Failed calls are logged once in `app/plugins/fetch.client.ts`.
- Helpers before writing a loop: `sumBy`, `percentOf`, `savingsRate`, `categoryShares`, `netInvested` (`shared/utils/money.ts`), `groupBy`, `toggleItem` (`shared/utils/lists.ts`), `monthKey`, `toIsoDay` (`shared/utils/dates.ts`), `periodReturn` (`app/utils/portfolios.ts`), `formatWholePercent`.
- Icon-only buttons get a tooltip (`UiIconButton`). With a menu, nest `UDropdownMenu > UTooltip > UButton` (the tooltip forwards the trigger's props, the menu does not) and give the tooltip `ignore-non-keyboard-focus`: focus goes back to the button on close, and the tooltip shows only for keyboard focus.

**Accessibility**

- Every page sets `useHead({ title })` ("Transakcje | MyMoney") and has one `h1` (`sr-only` where the page shows none).
- What only colour or an icon says gets a `sr-only` text (a transaction's type, "poza tolerancją"); a toggle states itself with `aria-pressed` / `aria-expanded`.

**Gotchas**

- tailwind-merge reads `text-caption` as a colour; write sizes as `text-(length:--text-caption) leading-(--text-caption--line-height)` when merging.
- Vue drops whitespace between an element and a newline-separated span: use `ms-1.5`, not a space, between an amount and its percent.
- `UTable`'s `onSelect` ignores clicks on `a, button, input, label, select, textarea`.

## Git

- The owner stages and commits; don't commit or push unless asked.
- Don't use `git rm` (it touches the index); delete files with `rm`.
- LF line endings everywhere (`.gitattributes`).
