ALTER TABLE "analyses" ADD COLUMN "company_id" uuid;--> statement-breakpoint
ALTER TABLE "analyses" ADD COLUMN "requested_model" text;--> statement-breakpoint
ALTER TABLE "ingestion_runs" ADD COLUMN "inserted" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "ingestion_runs" ADD COLUMN "updated" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "ingestion_runs" ADD COLUMN "followed_failed" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "processes" ADD COLUMN "possibly_out_of_sector" boolean DEFAULT false NOT NULL;--> statement-breakpoint
-- SEC-117: los análisis anteriores se reutilizan por el modelo que guardaron, como hasta ahora.
UPDATE "analyses" SET "requested_model" = "model" WHERE "model" IS NOT NULL;