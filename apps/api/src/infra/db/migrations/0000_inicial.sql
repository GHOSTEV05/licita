CREATE TABLE "companies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"nit" text,
	"is_sample" boolean DEFAULT false NOT NULL,
	"profile" jsonb NOT NULL,
	"profile_version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "process_documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"process_id" uuid NOT NULL,
	"secop_document_id" text NOT NULL,
	"file_name" text NOT NULL,
	"extension" text,
	"size_bytes" bigint,
	"kind" text DEFAULT 'otro' NOT NULL,
	"uploaded_at" timestamp with time zone,
	"download_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "processes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"portfolio_id" text NOT NULL,
	"secop_process_id" text NOT NULL,
	"reference" text,
	"entity_name" text NOT NULL,
	"entity_nit" text,
	"department" text,
	"city" text,
	"title" text NOT NULL,
	"description" text,
	"modality" text NOT NULL,
	"is_special_regime" boolean NOT NULL,
	"is_analyzable" boolean NOT NULL,
	"unspsc_main" text,
	"unspsc_additional" text[],
	"is_it_sector" boolean NOT NULL,
	"base_price_cop" numeric(18, 2),
	"phase" text,
	"status" text,
	"opening_status" text,
	"published_at" timestamp with time zone,
	"last_published_at" timestamp with time zone,
	"closing_at" timestamp with time zone,
	"secop_url" text,
	"raw" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "process_documents" ADD CONSTRAINT "process_documents_process_id_processes_id_fk" FOREIGN KEY ("process_id") REFERENCES "public"."processes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "process_documents_secop_id_uq" ON "process_documents" USING btree ("secop_document_id");--> statement-breakpoint
CREATE INDEX "process_documents_process_idx" ON "process_documents" USING btree ("process_id");--> statement-breakpoint
CREATE UNIQUE INDEX "processes_portfolio_id_uq" ON "processes" USING btree ("portfolio_id");--> statement-breakpoint
CREATE INDEX "processes_closing_at_idx" ON "processes" USING btree ("closing_at");--> statement-breakpoint
CREATE INDEX "processes_unspsc_main_idx" ON "processes" USING btree ("unspsc_main");--> statement-breakpoint
CREATE INDEX "processes_search_idx" ON "processes" USING gin (to_tsvector('spanish', coalesce("title", '') || ' ' || coalesce("description", '')));