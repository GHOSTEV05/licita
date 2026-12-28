CREATE TABLE "analyses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"process_id" uuid NOT NULL,
	"status" text NOT NULL,
	"failure_reason" text,
	"pdf_sha256s" text[] NOT NULL,
	"prompt_version" text,
	"model" text,
	"schema_version" integer,
	"extraction" jsonb,
	"elements" jsonb,
	"warnings" jsonb,
	"usage" jsonb,
	"from_cache" boolean,
	"started_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pliego_files" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"process_id" uuid NOT NULL,
	"process_document_id" uuid,
	"document_key" text NOT NULL,
	"sha256" text NOT NULL,
	"size_bytes" bigint NOT NULL,
	"page_count" integer NOT NULL,
	"needs_ocr" boolean NOT NULL,
	"pages" jsonb NOT NULL,
	"sections" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "analyses" ADD CONSTRAINT "analyses_process_id_processes_id_fk" FOREIGN KEY ("process_id") REFERENCES "public"."processes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pliego_files" ADD CONSTRAINT "pliego_files_process_id_processes_id_fk" FOREIGN KEY ("process_id") REFERENCES "public"."processes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pliego_files" ADD CONSTRAINT "pliego_files_process_document_id_process_documents_id_fk" FOREIGN KEY ("process_document_id") REFERENCES "public"."process_documents"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "analyses_process_idx" ON "analyses" USING btree ("process_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "pliego_files_process_sha_uq" ON "pliego_files" USING btree ("process_id","sha256");--> statement-breakpoint
CREATE UNIQUE INDEX "pliego_files_process_key_uq" ON "pliego_files" USING btree ("process_id","document_key");