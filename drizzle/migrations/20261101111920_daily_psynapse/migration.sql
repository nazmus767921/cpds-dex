CREATE TABLE "report_event_settings" (
	"id" text PRIMARY KEY DEFAULT 'current',
	"event_name" text NOT NULL,
	"division_name" text NOT NULL,
	"location_name" text NOT NULL,
	"report_date" text NOT NULL,
	"notes" text,
	"updated_by_id" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "report_event_settings" ADD CONSTRAINT "report_event_settings_updated_by_id_user_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "user"("id") ON DELETE SET NULL;