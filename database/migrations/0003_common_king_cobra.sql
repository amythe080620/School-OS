ALTER TABLE "school" ADD COLUMN "contact_email" text;--> statement-breakpoint
ALTER TABLE "school" ADD COLUMN "contact_phone" text;--> statement-breakpoint
ALTER TABLE "school" ADD COLUMN "address_line1" text;--> statement-breakpoint
ALTER TABLE "school" ADD COLUMN "address_line2" text;--> statement-breakpoint
ALTER TABLE "school" ADD COLUMN "city" text;--> statement-breakpoint
ALTER TABLE "school" ADD COLUMN "state" text;--> statement-breakpoint
ALTER TABLE "school" ADD COLUMN "postal_code" text;--> statement-breakpoint
ALTER TABLE "school" ADD COLUMN "country" text;--> statement-breakpoint
ALTER TABLE "school" ADD COLUMN "logo_file_id" uuid;--> statement-breakpoint
ALTER TABLE "school_settings" ADD COLUMN "academic_year_end_month" integer DEFAULT 3 NOT NULL;--> statement-breakpoint
ALTER TABLE "school_settings" ADD COLUMN "currency" text DEFAULT 'INR' NOT NULL;--> statement-breakpoint
ALTER TABLE "school_settings" ADD COLUMN "date_format" text DEFAULT 'DD/MM/YYYY' NOT NULL;