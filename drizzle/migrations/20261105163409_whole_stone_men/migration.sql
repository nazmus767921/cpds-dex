CREATE INDEX "people_code_no_idx" ON "people" ("code_no");--> statement-breakpoint
CREATE INDEX "people_status_badge_sort_key_idx" ON "people" ("status","badge_sort_key");--> statement-breakpoint
CREATE INDEX "people_status_designation_id_idx" ON "people" ("status","designation_id");--> statement-breakpoint
CREATE INDEX "group_memberships_group_status_sort_idx" ON "group_memberships" ("group_id","status","sort_order");--> statement-breakpoint
CREATE INDEX "groups_status_sort_order_idx" ON "groups" ("status","sort_order","created_at");