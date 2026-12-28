CREATE TABLE "ingestion_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	"since" timestamp with time zone NOT NULL,
	"status" text NOT NULL,
	"received" integer DEFAULT 0 NOT NULL,
	"saved" integer DEFAULT 0 NOT NULL,
	"discarded" integer DEFAULT 0 NOT NULL,
	"failed" integer DEFAULT 0 NOT NULL,
	"followed_synced" integer DEFAULT 0 NOT NULL,
	"new_documents" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE INDEX "ingestion_runs_started_idx" ON "ingestion_runs" USING btree ("status","started_at");--> statement-breakpoint
CREATE UNIQUE INDEX "ingestion_runs_one_running_uq" ON "ingestion_runs" USING btree ("status") WHERE status = 'en-curso';