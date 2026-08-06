CREATE TYPE "public"."teacher_gender" AS ENUM('male', 'female', 'other');--> statement-breakpoint
CREATE TYPE "public"."teacher_status" AS ENUM('active', 'inactive');--> statement-breakpoint
CREATE TABLE "teacher" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"branch_id" uuid NOT NULL,
	"teacher_code" text NOT NULL,
	"employee_id" text NOT NULL,
	"full_name" text NOT NULL,
	"gender" "teacher_gender",
	"date_of_birth" date,
	"mobile_number" text,
	"email" text,
	"address_line1" text,
	"address_line2" text,
	"city" text,
	"state" text,
	"postal_code" text,
	"country" text,
	"qualification" text,
	"experience_years" integer,
	"joining_date" date,
	"designation" text,
	"department" text,
	"photo_file_id" uuid,
	"status" "teacher_status" DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	"is_deleted" boolean DEFAULT false NOT NULL,
	CONSTRAINT "teacher_school_code_unique" UNIQUE("school_id","teacher_code"),
	CONSTRAINT "teacher_school_employee_id_unique" UNIQUE("school_id","employee_id")
);
--> statement-breakpoint
ALTER TABLE "teacher" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "teacher_subject" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"teacher_id" uuid NOT NULL,
	"subject_id" uuid NOT NULL,
	"academic_session_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	CONSTRAINT "teacher_subject_unique" UNIQUE("teacher_id","subject_id","academic_session_id")
);
--> statement-breakpoint
ALTER TABLE "teacher_subject" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "teacher" ADD CONSTRAINT "teacher_school_id_school_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."school"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "teacher" ADD CONSTRAINT "teacher_branch_id_branch_id_fk" FOREIGN KEY ("branch_id") REFERENCES "public"."branch"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "teacher_subject" ADD CONSTRAINT "teacher_subject_teacher_id_teacher_id_fk" FOREIGN KEY ("teacher_id") REFERENCES "public"."teacher"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "teacher_subject" ADD CONSTRAINT "teacher_subject_subject_id_subject_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."subject"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "teacher_subject" ADD CONSTRAINT "teacher_subject_academic_session_id_academic_session_id_fk" FOREIGN KEY ("academic_session_id") REFERENCES "public"."academic_session"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "teacher_school_id_idx" ON "teacher" USING btree ("school_id");--> statement-breakpoint
CREATE INDEX "teacher_branch_id_idx" ON "teacher" USING btree ("branch_id");--> statement-breakpoint
CREATE INDEX "teacher_subject_teacher_id_idx" ON "teacher_subject" USING btree ("teacher_id");--> statement-breakpoint
CREATE INDEX "teacher_subject_subject_id_idx" ON "teacher_subject" USING btree ("subject_id");