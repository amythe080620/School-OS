CREATE TYPE "public"."subject_status" AS ENUM('active', 'inactive');--> statement-breakpoint
CREATE TYPE "public"."subject_type" AS ENUM('core', 'elective');--> statement-breakpoint
CREATE TABLE "subject" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"name" text NOT NULL,
	"code" text NOT NULL,
	"type" "subject_type" DEFAULT 'core' NOT NULL,
	"display_order" integer DEFAULT 0 NOT NULL,
	"status" "subject_status" DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	"is_deleted" boolean DEFAULT false NOT NULL,
	CONSTRAINT "subject_school_code_unique" UNIQUE("school_id","code")
);
--> statement-breakpoint
ALTER TABLE "subject" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "subject_availability" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"subject_id" uuid NOT NULL,
	"branch_id" uuid NOT NULL,
	"academic_session_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	CONSTRAINT "subject_availability_unique" UNIQUE("subject_id","branch_id","academic_session_id")
);
--> statement-breakpoint
ALTER TABLE "subject_availability" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "subject" ADD CONSTRAINT "subject_school_id_school_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."school"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subject_availability" ADD CONSTRAINT "subject_availability_subject_id_subject_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."subject"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subject_availability" ADD CONSTRAINT "subject_availability_branch_id_branch_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branch"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subject_availability" ADD CONSTRAINT "subject_availability_academic_session_id_academic_session_id_fk" FOREIGN KEY ("academic_session_id") REFERENCES "public"."academic_session"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "subject_school_id_idx" ON "subject" USING btree ("school_id");--> statement-breakpoint
CREATE INDEX "subject_availability_subject_id_idx" ON "subject_availability" USING btree ("subject_id");--> statement-breakpoint
CREATE INDEX "subject_availability_branch_id_idx" ON "subject_availability" USING btree ("branch_id");