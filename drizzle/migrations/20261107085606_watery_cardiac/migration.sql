ALTER TABLE "report_event_settings" ADD COLUMN "footer_on_all_pages" boolean DEFAULT true NOT NULL;--> statement-breakpoint
CREATE INDEX "report_runs_created_at_idx" ON "report_runs" ("created_at");