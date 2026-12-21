CREATE TABLE "user_limits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"transactions" integer,
	"accounts" integer,
	"banks" integer,
	"categories" integer,
	"assets" integer,
	"snapshots_per_asset" integer,
	"portfolios" integer,
	"sections_per_portfolio" integer,
	"items_per_portfolio" integer,
	CONSTRAINT "user_limits_user_id_unique" UNIQUE NULLS NOT DISTINCT("user_id")
);
--> statement-breakpoint
ALTER TABLE "user_limits" ADD CONSTRAINT "user_limits_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "transactions_reconcile_day_idx" ON "transactions" USING btree ("account_id","date") WHERE "transactions"."type" = 'adjustment' and not "transactions"."is_opening";--> statement-breakpoint
INSERT INTO "user_limits" ("user_id", "transactions", "accounts", "banks", "categories", "assets", "snapshots_per_asset", "portfolios", "sections_per_portfolio", "items_per_portfolio") VALUES (NULL, 10000, 30, 20, 50, 50, 1000, 10, 20, 50);
