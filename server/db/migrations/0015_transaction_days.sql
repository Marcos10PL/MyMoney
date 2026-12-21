UPDATE "transactions" SET "date" = date_trunc('day', "date", 'UTC') WHERE "date" <> date_trunc('day', "date", 'UTC');--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_date_is_day" CHECK ("transactions"."date" = date_trunc('day', "transactions"."date", 'UTC'));
