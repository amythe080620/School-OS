CREATE TYPE "public"."branch_status" AS ENUM('active', 'inactive');--> statement-breakpoint
ALTER TABLE "branch" ADD COLUMN "status" "branch_status" DEFAULT 'active' NOT NULL;--> statement-breakpoint
ALTER TABLE "branch" ADD COLUMN "contact_email" text;--> statement-breakpoint
ALTER TABLE "branch" ADD COLUMN "contact_phone" text;--> statement-breakpoint
ALTER TABLE "branch" ADD COLUMN "address_line1" text;--> statement-breakpoint
ALTER TABLE "branch" ADD COLUMN "address_line2" text;--> statement-breakpoint
ALTER TABLE "branch" ADD COLUMN "city" text;--> statement-breakpoint
ALTER TABLE "branch" ADD COLUMN "state" text;--> statement-breakpoint
ALTER TABLE "branch" ADD COLUMN "postal_code" text;--> statement-breakpoint
ALTER TABLE "branch" ADD COLUMN "country" text;--> statement-breakpoint
ALTER TABLE "branch" ADD COLUMN "timezone" text;--> statement-breakpoint
ALTER TABLE "branch" ADD COLUMN "working_hours_start" text;--> statement-breakpoint
ALTER TABLE "branch" ADD COLUMN "working_hours_end" text;--> statement-breakpoint
ALTER TABLE "branch" ADD COLUMN "logo_file_id" uuid;