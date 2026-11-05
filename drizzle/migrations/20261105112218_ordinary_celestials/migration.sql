UPDATE "report_event_settings" SET "division_name" = "location_name" WHERE "id" = 'current' AND "location_name" IS NOT NULL AND "location_name" <> '';--> statement-breakpoint
ALTER TABLE "report_runs" DROP COLUMN "location_name";--> statement-breakpoint
ALTER TABLE "report_event_settings" DROP COLUMN "location_name";