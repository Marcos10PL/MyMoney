ALTER TYPE "public"."transaction_type" ADD VALUE 'adjustment';--> statement-breakpoint
ALTER TABLE "transactions" ALTER COLUMN "account_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "transactions" ADD COLUMN "is_opening" boolean DEFAULT false NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "transactions_opening_idx" ON "transactions" USING btree ("account_id") WHERE "transactions"."is_opening";