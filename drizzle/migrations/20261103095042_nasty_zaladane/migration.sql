ALTER TABLE "groups" ADD COLUMN "sort_order" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
CREATE INDEX "groups_sort_order_idx" ON "groups" ("sort_order");