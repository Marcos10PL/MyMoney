-- ===== link_transfer_sides =====
-- links each old transfer pair; anything ambiguous stays unlinked
WITH candidates AS (
  SELECT o.id AS outgoing_id, i.id AS incoming_id
  FROM transactions o
  JOIN transactions i
    ON i.user_id = o.user_id
   AND i.type = 'transfer'
   AND i.to_account_id IS NULL
   AND i.transaction_id IS NULL
   AND i.account_id = o.to_account_id
   AND i.amount = o.amount
   AND i.date = o.date
   AND i.name = 'Transfer: ' || o.name
  WHERE o.type = 'transfer'
    AND o.to_account_id IS NOT NULL
),
unique_pairs AS (
  SELECT outgoing_id, incoming_id
  FROM candidates c
  WHERE (SELECT count(*) FROM candidates x WHERE x.incoming_id = c.incoming_id) = 1
    AND (SELECT count(*) FROM candidates x WHERE x.outgoing_id = c.outgoing_id) = 1
)
UPDATE transactions t
SET transaction_id = p.outgoing_id
FROM unique_pairs p
WHERE t.id = p.incoming_id;--> statement-breakpoint

-- ===== simplify_accounts =====
-- interest rate and conditions go into the description, so nothing is lost
UPDATE "accounts" SET "description" = nullif(concat_ws(E'\n',
  nullif(trim("description"), ''),
  CASE WHEN "percentage" IS NOT NULL
    THEN 'Oprocentowanie: ' || replace(trim(to_char("percentage", 'FM990D00')), '.', ',') || '%' END,
  CASE WHEN nullif(trim("conditions"), '') IS NOT NULL
    THEN 'Warunki: ' || trim("conditions") END
), '');--> statement-breakpoint
UPDATE "accounts" SET "duration_end_date" = NULL WHERE "duration" = 'indefinite';--> statement-breakpoint
ALTER TABLE "accounts" RENAME COLUMN "duration_end_date" TO "end_date";--> statement-breakpoint
ALTER TABLE "accounts" ALTER COLUMN "type" SET DATA TYPE text;--> statement-breakpoint
UPDATE "accounts" SET "type" = CASE "type"
  WHEN 'checking' THEN 'bank'
  WHEN 'savings' THEN 'bank'
  WHEN 'deposit' THEN 'bank'
  WHEN 'investment' THEN 'investment'
  WHEN 'wallet' THEN 'cash'
  WHEN 'home' THEN 'cash'
  ELSE 'other'
END;--> statement-breakpoint
DROP TYPE "public"."account_types";--> statement-breakpoint
CREATE TYPE "public"."account_types" AS ENUM('bank', 'investment', 'cash', 'other');--> statement-breakpoint
ALTER TABLE "accounts" ALTER COLUMN "type" SET DATA TYPE "public"."account_types" USING "type"::"public"."account_types";--> statement-breakpoint
ALTER TABLE "accounts" DROP COLUMN "percentage";--> statement-breakpoint
ALTER TABLE "accounts" DROP COLUMN "is_free";--> statement-breakpoint
ALTER TABLE "accounts" DROP COLUMN "conditions";--> statement-breakpoint
ALTER TABLE "accounts" DROP COLUMN "start_date";--> statement-breakpoint
ALTER TABLE "accounts" DROP COLUMN "duration";--> statement-breakpoint
DROP TYPE "public"."duration";--> statement-breakpoint

-- ===== user_preferences =====
CREATE TABLE "user_preferences" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"data" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint

-- ===== drop_category_parent =====
ALTER TABLE "categories" DROP CONSTRAINT "categories_parent_id_categories_id_fk";
--> statement-breakpoint
DROP INDEX "categories_parent_id_idx";--> statement-breakpoint
ALTER TABLE "categories" DROP COLUMN "parent_id";--> statement-breakpoint

-- ===== portfolio_sections =====
CREATE TABLE "portfolio_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"section_id" uuid NOT NULL,
	"asset_id" uuid,
	"account_id" uuid,
	"allocated_amount" numeric(15, 2),
	"allocation_mode" "allocation_mode" DEFAULT 'value' NOT NULL,
	"gain_weight" numeric(5, 2),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "portfolio_items_one_holding" CHECK (("portfolio_items"."asset_id" is null) <> ("portfolio_items"."account_id" is null))
);
--> statement-breakpoint
CREATE TABLE "portfolio_sections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"portfolio_id" uuid NOT NULL,
	"name" text NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"target_percent" numeric(5, 2),
	"max_deviation" numeric(5, 2),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "assets" ALTER COLUMN "type" SET DATA TYPE text;--> statement-breakpoint
-- bonds were all treasury, gold is a commodity, cash goes to other
UPDATE "assets" SET "type" = CASE "type"
  WHEN 'bonds' THEN 'treasury_bonds'
  WHEN 'gold' THEN 'commodities'
  WHEN 'cash' THEN 'other'
  ELSE "type" END;--> statement-breakpoint
DROP TYPE "public"."asset_types";--> statement-breakpoint
CREATE TYPE "public"."asset_types" AS ENUM('treasury_bonds', 'corporate_bonds', 'etf', 'funds', 'stocks', 'commodities', 'crypto', 'real_estate', 'other');--> statement-breakpoint
ALTER TABLE "assets" ALTER COLUMN "type" SET DATA TYPE "public"."asset_types" USING "type"::"public"."asset_types";--> statement-breakpoint
ALTER TABLE "portfolio_items" ADD CONSTRAINT "portfolio_items_section_id_portfolio_sections_id_fk" FOREIGN KEY ("section_id") REFERENCES "public"."portfolio_sections"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "portfolio_items" ADD CONSTRAINT "portfolio_items_asset_id_assets_id_fk" FOREIGN KEY ("asset_id") REFERENCES "public"."assets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "portfolio_items" ADD CONSTRAINT "portfolio_items_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "portfolio_sections" ADD CONSTRAINT "portfolio_sections_portfolio_id_portfolios_id_fk" FOREIGN KEY ("portfolio_id") REFERENCES "public"."portfolios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "portfolio_items_section_id_idx" ON "portfolio_items" USING btree ("section_id");--> statement-breakpoint
CREATE INDEX "portfolio_items_asset_id_idx" ON "portfolio_items" USING btree ("asset_id");--> statement-breakpoint
CREATE INDEX "portfolio_items_account_id_idx" ON "portfolio_items" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "portfolio_sections_portfolio_id_idx" ON "portfolio_sections" USING btree ("portfolio_id");--> statement-breakpoint
-- each portfolio asset becomes a section, keeping its id so items find it
INSERT INTO "portfolio_sections" ("id", "portfolio_id", "name", "position", "target_percent", "max_deviation", "created_at")
SELECT pa."id", pa."portfolio_id", a."name",
  (row_number() OVER (PARTITION BY pa."portfolio_id" ORDER BY pa."created_at"))::int - 1,
  pa."target_percent", pa."max_deviation", pa."created_at"
FROM "portfolio_assets" pa JOIN "assets" a ON a."id" = pa."asset_id";--> statement-breakpoint
-- a real asset: one item, the same split
INSERT INTO "portfolio_items" ("section_id", "asset_id", "allocated_amount", "allocation_mode", "gain_weight", "created_at")
SELECT pa."id", pa."asset_id", pa."allocated_amount", pa."allocation_mode", pa."gain_weight", pa."created_at"
FROM "portfolio_assets" pa JOIN "assets" a ON a."id" = pa."asset_id"
WHERE NOT (a."value" = 0 AND EXISTS (SELECT 1 FROM "asset_accounts" aa WHERE aa."asset_id" = a."id"));--> statement-breakpoint
-- an asset standing for accounts: its accounts instead, each once per portfolio
INSERT INTO "portfolio_items" ("section_id", "account_id", "allocated_amount", "allocation_mode", "created_at")
SELECT DISTINCT ON (pa."portfolio_id", aa."account_id") pa."id", aa."account_id",
  CASE WHEN (SELECT count(*) FROM "asset_accounts" x WHERE x."asset_id" = a."id") = 1
    THEN pa."allocated_amount" END,
  'value', pa."created_at"
FROM "portfolio_assets" pa
JOIN "assets" a ON a."id" = pa."asset_id"
JOIN "asset_accounts" aa ON aa."asset_id" = a."id"
WHERE a."value" = 0
ORDER BY pa."portfolio_id", aa."account_id", pa."created_at";--> statement-breakpoint
DELETE FROM "portfolio_sections" s
WHERE NOT EXISTS (SELECT 1 FROM "portfolio_items" i WHERE i."section_id" = s."id");--> statement-breakpoint
-- and those stand-in assets go, unless something else hangs on them
DELETE FROM "assets" a
WHERE a."value" = 0
  AND EXISTS (SELECT 1 FROM "asset_accounts" aa WHERE aa."asset_id" = a."id")
  AND NOT EXISTS (SELECT 1 FROM "transactions" t WHERE t."asset_id" = a."id");--> statement-breakpoint

-- ===== drop_portfolio_assets =====
DROP TABLE "asset_accounts" CASCADE;--> statement-breakpoint
DROP TABLE "portfolio_assets" CASCADE;--> statement-breakpoint

-- ===== loose_sections =====
ALTER TABLE "portfolio_sections" ALTER COLUMN "name" DROP NOT NULL;--> statement-breakpoint
-- a section wrapping one thing under its name becomes that thing alone
UPDATE "portfolio_sections" s SET "name" = NULL
WHERE (SELECT count(*) FROM "portfolio_items" i WHERE i."section_id" = s."id") = 1
  AND s."name" = (
    SELECT coalesce(a."name", ac."name")
    FROM "portfolio_items" i
    LEFT JOIN "assets" a ON a."id" = i."asset_id"
    LEFT JOIN "accounts" ac ON ac."id" = i."account_id"
    WHERE i."section_id" = s."id"
  );--> statement-breakpoint

-- ===== drop_transaction_quantity =====
ALTER TABLE "transactions" DROP COLUMN "quantity";--> statement-breakpoint

-- ===== asset_value_nullable =====
ALTER TABLE "assets" ALTER COLUMN "value" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "assets" ALTER COLUMN "value" DROP NOT NULL;--> statement-breakpoint
-- a valuation could not be 0 so far: 0 meant "none yet"
UPDATE "assets" SET "value" = NULL WHERE "value" = 0;
