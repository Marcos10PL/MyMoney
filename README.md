# MyMoney

A personal finance app for tracking bank accounts, transactions, loans and investments, with monthly analysis of savings and wealth. Built as a personal project for my own needs; the UI is in Polish.

## Key Features

- **Accounts and banks**: bank, cash, investment and other accounts, with a deposit end date shown as a countdown on the dashboard.
- **Transactions**: income, expense, transfers between accounts, loans given and returned (with a debtors list), and investment buys and sells. You can filter, search, sort and page through them, with a summary for the current filter.
- **Balance adjustments**: reconciling records the difference between the booked and the real balance on a given day. An account's first reconcile is its opening balance, and a new account asks for it right after it is created.
- **Assets**: bonds, ETFs, funds, stocks, crypto and more. Each asset has a valuation history and its purchase history. A buy or sell can come from outside the app: it counts in net invested and moves no account balance.
- **Portfolios**: target allocations built from groups (sections) of assets and accounts, with a maximum deviation and a deposit simulator. Return over time is shown per year.
- **Analysis**: a monthly table and chart of income, expenses, savings rate and change in wealth. Reconcile adjustments are shown separately.
- **Dashboard**: net worth, spending by category, top balances, investment structure, portfolios and recent transactions.
- **Global search**: a command palette across accounts, categories, assets and portfolios, plus navigation.
- **MCP server**: an AI assistant (e.g. Claude) can read balances and transactions and add or update transactions, authorised by a per-user token.
- **Per-user limits**: caps on how many records a user can create, changed in the database without a deploy.
- **Preferences**: stored per user: theme, hiding amounts, account grouping, collapsed category lists.
- **Guest mode**: a visitor can enter as a guest and try the app on its own copy of sample data, removed after 2 hours.
- **Accessibility**: page titles, one `h1` per page, labelled controls and states for screen readers, keyboard focus, and text colours that meet WCAG AA contrast in both themes.

## Table of Contents

- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Available Scripts](#available-scripts)
- [Architecture](#architecture)
- [Money Model](#money-model)
- [Database Schema](#database-schema)
- [API Reference](#api-reference)
- [MCP Server](#mcp-server)
- [Per-user Limits](#per-user-limits)
- [Testing](#testing)
- [Code Quality and CI](#code-quality-and-ci)
- [Troubleshooting](#troubleshooting)

---

## Tech Stack

| Layer       | Technology                                    |
| ----------- | --------------------------------------------- |
| Framework   | Nuxt 4 (Vue 3 + Nitro)                        |
| UI          | Nuxt UI 4, Tailwind CSS 4                     |
| State       | Pinia                                         |
| Charts      | ApexCharts (`vue3-apexcharts`)                |
| Tables      | TanStack Vue Table (through Nuxt UI `UTable`) |
| Auth        | nuxt-auth-utils (sealed cookie sessions)      |
| Database    | PostgreSQL (developed on Neon)                |
| ORM         | Drizzle ORM + drizzle-kit migrations          |
| Validation  | Zod 4 (schemas shared by forms and endpoints) |
| AI access   | Model Context Protocol SDK                    |
| Language    | TypeScript 6 (`vue-tsc` does not support 7)   |
| Package mgr | pnpm 11                                       |

---

## Prerequisites

- **Node.js** 24 (the version is pinned in `.nvmrc`)
- **pnpm** 11: `corepack enable` (the version comes from `packageManager` in `package.json`)
- **PostgreSQL**: a local install or a cloud service such as [Neon](https://neon.tech)

---

## Getting Started

### 1. Clone the repository

```bash
git clone <repo-url>
cd MyMoney
```

### 2. Install dependencies

```bash
pnpm install
```

`postinstall` runs `nuxt prepare` (generated types), and `prepare` installs the Husky git hooks.

### 3. Configure environment variables

Create a `.env` file in the project root:

```env
NUXT_SESSION_PASSWORD=a-very-secret-random-string-at-least-32-chars
DATABASE_URL=postgresql://USER:PASSWORD@HOST:PORT/DATABASE
```

Generate the session password with `openssl rand -base64 32`.

### 4. Run database migrations

```bash
pnpm db:migrate
```

Migrations live in `server/db/migrations/`. Besides the tables, they insert the default row of `user_limits` (see [Per-user Limits](#per-user-limits)).

### 5. Create a user

```bash
pnpm script:create-admin
```

An interactive prompt asks for a login and a password; the password is stored as a scrypt hash. There is no sign-up page.

### 6. Start the development server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) and log in.

---

## Environment Variables

| Variable                | Required | Description                                                   |
| ----------------------- | -------- | ------------------------------------------------------------- |
| `NUXT_SESSION_PASSWORD` | Yes      | Seals the session cookie; at least 32 characters              |
| `DATABASE_URL`          | Yes      | PostgreSQL connection string, used by the app and drizzle-kit |

Connection string examples:

```
# Neon
postgresql://USER:PASSWORD@ep-example.eu-central-1.aws.neon.tech/neondb?sslmode=require

# Local PostgreSQL
postgresql://postgres:postgres@localhost:5432/mymoney
```

Keep separate databases for development and production. `pnpm db:migrate` runs against whatever `DATABASE_URL` points to, so check it before you migrate.

---

## Available Scripts

| Command                        | Description                                        |
| ------------------------------ | -------------------------------------------------- |
| `pnpm dev`                     | Start the development server                       |
| `pnpm build`                   | Production build (`.output/`)                      |
| `pnpm preview`                 | Preview the production build                       |
| `pnpm lint`                    | ESLint                                             |
| `pnpm typecheck`               | `nuxt typecheck` (vue-tsc)                         |
| `pnpm format`                  | Prettier, writing changes                          |
| `pnpm format:check`            | Prettier, check only (used in CI)                  |
| `pnpm test`                    | Unit and API tests (API tests need `pnpm test:db`) |
| `pnpm test:unit`               | Unit tests only, no database                       |
| `pnpm test:db`                 | Start the test Postgres in Docker                  |
| `pnpm test:e2e`                | Browser tests (Playwright; needs `pnpm test:db`)   |
| `pnpm db:generate`             | Generate an SQL migration from `server/db/schema/` |
| `pnpm db:migrate`              | Apply pending migrations                           |
| `pnpm db:studio`               | Open Drizzle Studio, a database GUI                |
| `pnpm script:create-admin`     | Create a user interactively                        |
| `pnpm script:create-mcp-token` | Generate an MCP token for a user (shown once)      |

---

## Architecture

### Directory structure

```
├── app/                         # Nuxt app (browser + SSR)
│   ├── components/
│   │   ├── accounts/ assets/ categories/ portfolios/ transactions/
│   │   ├── analysis/            # Monthly table and chart
│   │   ├── dashboard/           # Dashboard widgets
│   │   ├── performance/         # Yearly return tables
│   │   ├── modal-form/          # Every create/edit/delete form, opened as a modal
│   │   ├── ui/                  # Shared building blocks (Table, Panel, ChipPicker, Warning, ...)
│   │   └── AppCommandPalette.vue  # Global search
│   ├── composables/             # useModals, useModalForm, usePageData, ...
│   ├── pages/
│   │   ├── index.vue            # Dashboard
│   │   ├── transactions.vue
│   │   ├── accounts.vue         # Accounts and banks
│   │   ├── categories.vue
│   │   ├── analysis.vue
│   │   ├── assets/              # List and [id] detail
│   │   ├── portfolios/          # List and [id] detail
│   │   └── (auth)/login.vue
│   ├── plugins/                 # Zod error map (Polish messages), fetch error logging
│   ├── schemas/                 # Only forms shaped differently from their request body
│   ├── stores/                  # Pinia: accounts, banks, categories, ...
│   └── utils/                   # Labels, formatting, error messages, table columns
├── server/
│   ├── api/                     # Thin endpoints: validate, call a service, wrap the result
│   ├── db/
│   │   ├── conn.ts              # Drizzle connection
│   │   ├── schema/              # Table definitions
│   │   └── migrations/          # Generated SQL
│   ├── middleware/auth.ts       # Session check for /api/** (except auth and MCP)
│   ├── plugins/session.ts       # Rejects sessions of deleted users
│   ├── schema/query.ts          # Query and route param schemas
│   └── utils/
│       ├── services/            # All database queries, one file per resource
│       ├── mcp.ts               # MCP tool definitions
│       ├── mappers.ts           # Rows → DTOs
│       └── user-scope.ts        # UserScope: per-user filtering helpers
├── shared/                      # Imported by both app and server
│   ├── schemas/                 # Request body schemas and reusable fields
│   ├── types/                   # Entities (rows), DTOs (JSON), API response
│   └── utils/                   # Constants, enums, limits, error codes, money/date/list helpers
└── scripts/                     # create-admin, create-mcp-token
```

### Request flow

1. A page loads its data through `usePageData` (SSR, lazy) or a Pinia store.
2. `server/middleware/auth.ts` requires a session for every `/api/**` route except `/api/auth/**` and `/api/mcp`.
3. The endpoint validates params, query and body with Zod (`getValidatedRouterParams`, `getValidatedQuery`, `readValidatedBody`).
4. It calls a service in `server/utils/services/` with `userScope(event)`. Endpoints never import `db`, the schema or `drizzle-orm`; an ESLint rule enforces this.
5. The service queries Postgres through Drizzle. Every query is scoped to the user.
6. A mapper turns rows into a DTO. Days are `YYYY-MM-DD` and moments ISO strings, so the JSON matches its TypeScript type.

### Multi-user isolation

The database can hold several users, and every service takes a `UserScope` as its first argument:

- `user.own(table, ...conditions)` adds `user_id = ?` to a filter.
- `user.one(table, id)` matches one row of the user's own.
- `user.requireOwned({ accountId, categoryId, assetId, ... }, tx)` checks that every id in a request body belongs to the user, else 404.
- Inserts set `userId: user.userId`.

PUT and DELETE run `update/delete … where(user.one(table, id)).returning()`; an empty result means 404, so another user's rows are never touched.

### Validation and errors

- Request bodies are defined once in `shared/schemas/index.ts` and used by both the form and the endpoint. PUT uses the same schema as POST.
- Schemas carry no sentences. A custom check raises a validation key, and the browser words it in Polish through Zod's error map (`app/utils/validation.ts`); the server keeps Zod's English.
- Errors are thrown as `apiError(status, ERROR_CODES.X, params?)`. The app turns a code into a Polish message with `errorMessage(e, fallback)`; `LIMIT_REACHED` names the resource and its maximum.

### Authentication

1. `POST /api/auth/login` checks the password (scrypt via `@adonisjs/hash`) and sets a sealed session cookie with `nuxt-auth-utils`.
2. `server/plugins/session.ts` rejects the session of a user who has since been deleted.
3. `app/middleware/auth.global.ts` sends a visitor without a session to `/login`.
4. `/api/mcp` uses a bearer token instead of the cookie (see [MCP Server](#mcp-server)).
5. `POST /api/auth/guest` creates a `guest` user filled with sample data (`server/utils/demo-data.ts`, dated up to today) and logs it in. Each guest has its own account; guests older than 2 hours are deleted with their data when the next guest enters, so no cron is needed. `POST /api/guest/reset` restores a guest's sample data. `/register` only says that registration is coming.

---

## Money Model

No balance is stored. An account's balance is the sum of its transactions, computed in SQL (`balanceDeltaSql` in `server/utils/index.ts`):

| Type                  | Effect on `accountId`'s balance                              |
| --------------------- | ------------------------------------------------------------ |
| `income`              | `+amount`                                                    |
| `loan_returned`       | `+amount`                                                    |
| `investment_sell`     | `+amount`                                                    |
| `expense`             | `−amount`                                                    |
| `loan_given`          | `−amount`                                                    |
| `investment_buy`      | `−amount`                                                    |
| `transfer`            | `−amount` on the outgoing leg, `+amount` on the incoming leg |
| `adjustment`          | `amount` as stored (signed)                                  |
| any, `accountId` null | nothing                                                      |

**Transfers** create two rows:

- outgoing: `accountId = from`, `toAccountId = to`;
- incoming: `accountId = to`, `toAccountId = null`.

**Loans**: a `loan_returned` points at its `loan_given` and cannot exceed what is still owed. A loan that has returns cannot be edited below their sum or changed to another type.

**Adjustments** have a signed amount and no category, and stay out of income and expense:

- **Opening balance**: the account's one adjustment with `isOpening = true` (a partial unique index allows one per account). It comes from the account's first reconcile, dated on the account's first transaction (or the reconcile's day, if earlier), with the amount that gives the entered balance; reconciling it again changes it. When a transaction is dated before it, the form offers to move the opening to that day.
- **Reconcile** takes the real balance on a day and stores the difference from the booked balance as an adjustment. A partial unique index allows one per account per day, so a new reconcile on the same day replaces the old one. The stated balance holds: a transaction added, changed or deleted before that day changes the reconcile's amount instead (it stays at 0 as a confirmed balance); one on the same day moves the balance.

**Trades from outside the app** (`investment_buy` / `investment_sell` with no account) record investments paid for elsewhere. They change the asset's cost and net invested, but no balance.

**Investment figures**:

- **Net invested** = buys − sells; for an account in a portfolio, its balance.
- **Return** = current value − net invested.
- **Return %** = gain / (start value + net invested).
- An asset's value is its latest valuation (snapshot), or what was paid while it has none. In the net-worth history it counts at cost until its first valuation, so a buy dated earlier moves cash into the asset instead of lowering net worth. A buy or sell can save a new valuation dated the same day as the trade.

**Analysis** computes each month's change in wealth from all transactions except opening balances and outside trades, which are the starting state. Reconcile adjustments are shown separately, and the invested part is wealth change − savings − adjustments.

---

## Database Schema

All tables have a UUID primary key and, except `asset_snapshots` and `portfolio_sections` / `portfolio_items` (scoped through their parent), a `user_id`. Timestamps (`created_at`, `updated_at`) are omitted below.

### `users`

| Column           | Type      | Notes                                      |
| ---------------- | --------- | ------------------------------------------ |
| `login`          | VARCHAR   | Unique                                     |
| `password`       | TEXT      | scrypt hash                                |
| `role`           | ENUM      | `admin`, `user`, `guest`                   |
| `mcp_token_hash` | TEXT      | SHA-256 of the MCP token, unique, nullable |
| `deleted_at`     | TIMESTAMP | Soft delete                                |

### `banks`

| Column | Type | Notes           |
| ------ | ---- | --------------- |
| `name` | TEXT | Unique per user |

### `accounts`

| Column        | Type      | Notes                                 |
| ------------- | --------- | ------------------------------------- |
| `bank_id`     | UUID (FK) | → banks, set null on delete           |
| `name`        | TEXT      |                                       |
| `description` | TEXT      | Nullable                              |
| `type`        | ENUM      | `bank`, `investment`, `cash`, `other` |
| `end_date`    | TIMESTAMP | A deposit's maturity, nullable        |
| `is_active`   | BOOLEAN   |                                       |

### `categories`

| Column | Type | Notes                    |
| ------ | ---- | ------------------------ |
| `name` | TEXT | Unique per user and type |
| `type` | ENUM | `income`, `expense`      |

### `transactions`

| Column           | Type          | Notes                                                                                                             |
| ---------------- | ------------- | ----------------------------------------------------------------------------------------------------------------- |
| `account_id`     | UUID (FK)     | → accounts, cascade; **null** for a trade from outside the app                                                    |
| `to_account_id`  | UUID (FK)     | → accounts; set on a transfer's outgoing leg                                                                      |
| `category_id`    | UUID (FK)     | → categories, set null on delete                                                                                  |
| `transaction_id` | UUID (FK)     | → transactions; links a `loan_returned` to its loan                                                               |
| `asset_id`       | UUID (FK)     | → assets; for investment trades                                                                                   |
| `type`           | ENUM          | `income`, `expense`, `transfer`, `loan_given`, `loan_returned`, `investment_buy`, `investment_sell`, `adjustment` |
| `name`           | TEXT          |                                                                                                                   |
| `amount`         | NUMERIC(12,2) | Positive; signed only for `adjustment`                                                                            |
| `is_opening`     | BOOLEAN       | The opening-balance adjustment; one per account                                                                   |
| `counterparty`   | TEXT          | For loans                                                                                                         |
| `description`    | TEXT          | Nullable                                                                                                          |
| `date`           | TIMESTAMP     |                                                                                                                   |

`date` holds a day as its UTC midnight; the check `transactions_date_is_day` refuses a time of day.

Partial unique indexes: `transactions_opening_idx` (one opening per account), `transactions_reconcile_day_idx` (one reconcile per account per day).

### `assets` and `asset_snapshots`

| Table             | Column     | Notes                                                                                                          |
| ----------------- | ---------- | -------------------------------------------------------------------------------------------------------------- |
| `assets`          | `name`     |                                                                                                                |
|                   | `type`     | `treasury_bonds`, `corporate_bonds`, `etf`, `funds`, `stocks`, `commodities`, `crypto`, `real_estate`, `other` |
|                   | `value`    | NUMERIC(15,2), the latest valuation; null until the first one                                                  |
|                   | `currency` | Default `PLN`                                                                                                  |
| `asset_snapshots` | `asset_id` | → assets, cascade                                                                                              |
|                   | `value`    | NUMERIC(15,2), total value held, not a unit price                                                              |
|                   | `date`     | DATE, unique per asset                                                                                         |

### `portfolios`, `portfolio_sections`, `portfolio_items`

| Table                | Column                            | Notes                                                                     |
| -------------------- | --------------------------------- | ------------------------------------------------------------------------- |
| `portfolios`         | `name`, `description`             |                                                                           |
| `portfolio_sections` | `portfolio_id`                    | → portfolios, cascade                                                     |
|                      | `name`                            | Named: a group with one target; null: a single item shown as itself       |
|                      | `position`                        | Order                                                                     |
|                      | `target_percent`, `max_deviation` | NUMERIC(5,2)                                                              |
| `portfolio_items`    | `section_id`                      | → portfolio_sections, cascade                                             |
|                      | `asset_id` / `account_id`         | Exactly one is set (check constraint)                                     |
|                      | `allocated_amount`                | Part of the holding used here; null means whatever other portfolios leave |
|                      | `allocation_mode`                 | `value` or `cost`                                                         |
|                      | `gain_weight`                     | Share of the asset's gain counted here                                    |

### `user_preferences`

| Column    | Type      | Notes              |
| --------- | --------- | ------------------ |
| `user_id` | UUID (PK) | → users, cascade   |
| `data`    | JSONB     | Preferences object |

### `user_limits`

One row with `user_id` null holds the defaults; a user's row overrides single columns. Columns (all nullable integers): `transactions`, `accounts`, `banks`, `categories`, `assets`, `snapshots_per_asset`, `portfolios`, `sections_per_portfolio`, `items_per_portfolio`. `user_id` is unique with `NULLS NOT DISTINCT`, so there is only one defaults row.

---

## API Reference

All endpoints except `/api/auth/*` and `/api/mcp` need a session. Every response is a success; failures are thrown as HTTP errors with a `code`.

```json
{ "success": true, "message": "...", "data": {} }
```

Paginated lists add:

```json
{ "pagination": { "page": 1, "limit": 20, "total": 100, "totalPages": 5 } }
```

### Auth

| Method | Path               | Description |
| ------ | ------------------ | ----------- |
| POST   | `/api/auth/login`  | Log in      |
| POST   | `/api/auth/logout` | Log out     |

### Accounts

| Method | Path                           | Description                                                                                                     |
| ------ | ------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| GET    | `/api/accounts`                | List with balance, usage count and opening balance                                                              |
| POST   | `/api/accounts`                | Create                                                                                                          |
| PUT    | `/api/accounts/[id]`           | Update                                                                                                          |
| DELETE | `/api/accounts/[id]`           | Delete (`?withTransfers=true` also deletes transfers to other accounts)                                         |
| GET    | `/api/accounts/[id]/balance`   | Booked balance on `?date=`, with that day's reconciled value; `?exclude=` leaves out the reconcile being edited |
| POST   | `/api/accounts/[id]/reconcile` | Reconcile to `{ balance, date, replaceId? }`                                                                    |
| GET    | `/api/accounts/[id]/transfers` | Transfers to other accounts (shown before a delete)                                                             |

### Banks and categories

| Method | Path                   | Description                                                                      |
| ------ | ---------------------- | -------------------------------------------------------------------------------- |
| GET    | `/api/banks`           | List                                                                             |
| POST   | `/api/banks`           | Create                                                                           |
| PUT    | `/api/banks/[id]`      | Update                                                                           |
| DELETE | `/api/banks/[id]`      | Delete                                                                           |
| GET    | `/api/categories`      | List                                                                             |
| POST   | `/api/categories`      | Create                                                                           |
| PUT    | `/api/categories/[id]` | Update                                                                           |
| DELETE | `/api/categories/[id]` | Delete; `?moveTo=` moves its transactions, `?withTransactions=true` deletes them |

### Transactions

| Method | Path                             | Description                                                         |
| ------ | -------------------------------- | ------------------------------------------------------------------- |
| GET    | `/api/transactions`              | Paginated list with filters                                         |
| GET    | `/api/transactions/summary`      | Totals for the same filters                                         |
| POST   | `/api/transactions`              | Create (`shiftOpening` moves the opening balance back to this date) |
| PUT    | `/api/transactions/[id]`         | Update (adjustments are changed through their own endpoints)        |
| DELETE | `/api/transactions/[id]`         | Delete                                                              |
| GET    | `/api/transactions/loans-unpaid` | Unpaid loans with what remains                                      |
| GET    | `/api/transactions/debtors`      | Who owes how much                                                   |

Query parameters for the list and summary:

| Parameter     | Type     | Description                                                       |
| ------------- | -------- | ----------------------------------------------------------------- |
| `page`        | number   | Page, default 1 (list only)                                       |
| `limit`       | number   | Per page, default 20, max 100 (list only)                         |
| `search`      | string   | Search in the name                                                |
| `sortBy`      | string   | A transaction column such as `date`, `amount`, `name` (list only) |
| `sortOrder`   | string   | `asc` or `desc`                                                   |
| `types`       | string[] | Transaction types                                                 |
| `accountIds`  | string[] | Accounts                                                          |
| `categoryIds` | string[] | Categories                                                        |
| `dateFrom`    | string   | `YYYY-MM-DD`                                                      |
| `dateTo`      | string   | `YYYY-MM-DD`                                                      |

Repeat a list parameter for several values: `?types=income&types=expense`.

### Investments

| Method | Path                                                    | Description                                        |
| ------ | ------------------------------------------------------- | -------------------------------------------------- |
| GET    | `/api/investments/assets`                               | Assets with value, cost and return                 |
| POST   | `/api/investments/assets`                               | Create                                             |
| PUT    | `/api/investments/assets/[id]`                          | Update                                             |
| DELETE | `/api/investments/assets/[id]`                          | Delete (`?withTrades=true` deletes its trades too) |
| GET    | `/api/investments/assets/[id]/purchases`                | Buys and sells                                     |
| GET    | `/api/investments/assets/[id]/snapshots`                | Valuation history                                  |
| POST   | `/api/investments/assets/[id]/snapshots`                | Add a valuation                                    |
| PUT    | `/api/investments/assets/[id]/snapshots/[snapshotId]`   | Update a valuation                                 |
| DELETE | `/api/investments/assets/[id]/snapshots/[snapshotId]`   | Delete a valuation                                 |
| GET    | `/api/investments/portfolios`                           | Portfolios with sections, items and figures        |
| POST   | `/api/investments/portfolios`                           | Create                                             |
| PUT    | `/api/investments/portfolios/[id]`                      | Update                                             |
| DELETE | `/api/investments/portfolios/[id]`                      | Delete                                             |
| GET    | `/api/investments/portfolios/[id]/performance`          | Return over time, by year                          |
| POST   | `/api/investments/portfolios/[id]/sections`             | Add a group                                        |
| PUT    | `/api/investments/portfolios/[id]/sections/[sectionId]` | Update a group                                     |
| DELETE | `/api/investments/portfolios/[id]/sections/[sectionId]` | Delete a group                                     |
| POST   | `/api/investments/portfolios/[id]/items`                | Add an asset or account                            |
| PUT    | `/api/investments/portfolios/[id]/items/[itemId]`       | Update an item                                     |
| DELETE | `/api/investments/portfolios/[id]/items/[itemId]`       | Remove an item                                     |

### Other

| Method | Path               | Description                                           |
| ------ | ------------------ | ----------------------------------------------------- |
| GET    | `/api/stats`       | Dashboard data: balances, totals, spending, net worth |
| GET    | `/api/analysis`    | Monthly income, expenses, savings and wealth change   |
| GET    | `/api/search`      | Global search, `?q=` (at least 2 characters)          |
| GET    | `/api/preferences` | The user's preferences                                |
| PATCH  | `/api/preferences` | Merge changes into the preferences                    |
| POST   | `/api/mcp`         | MCP endpoint (bearer token)                           |

---

## MCP Server

`/api/mcp` is a stateless Streamable HTTP MCP endpoint, so an assistant such as Claude can work with your data.

**Tools**: `get_balance`, `list_accounts`, `list_categories`, `list_transactions`, `add_transaction`, `update_transaction`.

**Setup**:

1. Generate a token for a user:

   ```bash
   pnpm script:create-mcp-token
   ```

   The token is printed once; only its SHA-256 hash is stored (`users.mcp_token_hash`). Running the script again replaces it.

2. Add a custom connector in your MCP client pointing at `https://<your-host>/api/mcp`, with the header `Authorization: Bearer <token>`.

The token acts as its user, and every tool goes through the same services and user scoping as the app.

---

## Per-user Limits

Every create runs `requireBelowLimit(user, resource)` first. When the user already has as many records as allowed, the request fails with `403 LIMIT_REACHED`, and the app shows which limit was reached.

| Resource                 | Default | Counted                          |
| ------------------------ | ------- | -------------------------------- |
| `transactions`           | 10 000  | Per user; a transfer counts once |
| `accounts`               | 30      | Per user                         |
| `banks`                  | 20      | Per user                         |
| `categories`             | 50      | Per user                         |
| `assets`                 | 50      | Per user                         |
| `snapshots_per_asset`    | 1 000   | Per asset                        |
| `portfolios`             | 10      | Per user                         |
| `sections_per_portfolio` | 20      | Named groups per portfolio       |
| `items_per_portfolio`    | 50      | Per portfolio                    |

The defaults are the `user_limits` row with `user_id` null, inserted by a migration. Both the defaults and the overrides change without a deploy (Drizzle Studio or SQL):

```sql
-- give one user more accounts; other columns keep the defaults
insert into user_limits (user_id, accounts) values ('<user-id>', 60)
on conflict (user_id) do update set accounts = excluded.accounts;
```

An empty column means "use the default"; a resource with no value at all has no limit. To limit a new resource, add a column to `server/db/schema/limits.ts`, its name to `LimitResource` in `shared/utils/const.ts` and a counter in `server/utils/services/limits.ts`.

---

## Testing

Tests run on [Vitest](https://vitest.dev) in two projects:

- **unit** (`test/unit`): helpers from `shared/utils` and the request schemas. No database.
- **api** (`test/api`): the real app on a real Postgres. Before the tests, a global setup recreates the database `mymoney_test`, runs every migration from zero, builds the app and starts it. Tests call the endpoints over HTTP, and each one creates its own user, so they don't depend on each other.

```bash
pnpm test:db   # Postgres 18 in Docker, port 54390, data in memory
pnpm test      # builds the app, then runs both projects
pnpm test:unit # unit tests only
```

| Variable            | Default                                                   | Description                                               |
| ------------------- | --------------------------------------------------------- | --------------------------------------------------------- |
| `TEST_DATABASE_URL` | `postgresql://postgres:postgres@localhost:54390/postgres` | Server the tests create databases on; must be `localhost` |
| `TEST_SKIP_BUILD`   | unset                                                     | Reuse `.output` instead of building (CI builds first)     |

The tests drop and create databases, so the setup refuses any host other than `localhost` or `127.0.0.1`. The server under test runs from `.output` with its own `DATABASE_URL`, so it never reads the project's `.env`.

The API tests cover access, balances, transfers, categories, the opening balance, reconciles that keep their day's balance, loans and debtors, assets and valuations, portfolio allocations and drift, monthly analysis, search, preferences, limits and MCP. Two of them enumerate their cases, so they need no upkeep:

- **isolation** reads every route with an id from `server/api` and checks that another user gets 404 and changes nothing;
- **migrations** reads the drizzle journal and, for every earlier migration, takes a fresh database to it and then to the latest in one run, as a deploy does.

### Browser tests

[Playwright](https://playwright.dev) (`test/e2e`) clicks through the most important flows in Chromium: logging in (a wrong password first), adding an account and its opening balance, booking an expense, reconciling the balance and putting the account into a portfolio. A global setup starts the app on its own database `mymoney_e2e` (port 3124) with one user; the `login` project logs in once and the other tests reuse its session. The flows run in order on the same data.

```bash
npx playwright install chromium  # once
pnpm test:e2e                    # headless
pnpm test:e2e --ui               # watch each step, with the page and the DOM at every action
pnpm test:e2e --headed           # a visible browser
npx playwright show-report       # last report; a failure keeps a trace and a screenshot
```

---

## Code Quality and CI

- **Pre-commit**: Husky + lint-staged run `eslint --fix` and `prettier --write` on staged files.
- **CI** (`.github/workflows/ci.yml`, on pushes to `master` and on pull requests): `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm build`, then `pnpm test` and `pnpm test:e2e` against a Postgres service container (a failed e2e run uploads its report).
- **Schema changes**: edit `server/db/schema/*.ts`, run `pnpm db:generate`, review the generated SQL, then `pnpm db:migrate`. Generated migrations are not formatted.

---

## Troubleshooting

### Database connection error

```
Error: Connection refused
Error: SSL required
```

- Check `DATABASE_URL`.
- For Neon, add `?sslmode=require`.
- Make sure the database server is running.

### Session errors or constant redirects to /login

- `NUXT_SESSION_PASSWORD` must be at least 32 characters.
- Changing it invalidates every session; log in again.
- A deleted user's session is rejected on purpose.

### Limit reached when creating a record

The user reached a limit from `user_limits`. Raise it for that user (see [Per-user Limits](#per-user-limits)). If no defaults row exists, the server logs a warning and only the user's own row applies.

### Pending migrations or types out of date

```bash
pnpm db:generate   # after editing server/db/schema/
pnpm db:migrate
```

Restart `pnpm dev` after a schema change so the generated types refresh.

### `vue-tsc` / typecheck fails after upgrading TypeScript

`vue-tsc` does not support TypeScript 7; keep TypeScript 6.

### Browse the database

```bash
pnpm db:studio
```

Opens Drizzle Studio at `https://local.drizzle.studio`.
