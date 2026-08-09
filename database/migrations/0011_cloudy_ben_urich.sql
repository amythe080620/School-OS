CREATE TYPE "public"."parent_status" AS ENUM('active', 'inactive');--> statement-breakpoint
CREATE TABLE "parent" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"user_id" uuid,
	"full_name" text NOT NULL,
	"mobile_number" text,
	"alternate_mobile_number" text,
	"email" text,
	"address_line1" text,
	"address_line2" text,
	"city" text,
	"state" text,
	"postal_code" text,
	"country" text,
	"occupation" text,
	"photo_file_id" uuid,
	"status" "parent_status" DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	"is_deleted" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "parent" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "student_guardian_relationship" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"parent_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"relationship" text,
	"is_emergency_contact" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	CONSTRAINT "student_guardian_relationship_unique" UNIQUE("parent_id","student_id")
);
--> statement-breakpoint
ALTER TABLE "student_guardian_relationship" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "parent" ADD CONSTRAINT "parent_school_id_school_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."school"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_guardian_relationship" ADD CONSTRAINT "student_guardian_relationship_parent_id_parent_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."parent"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_guardian_relationship" ADD CONSTRAINT "student_guardian_relationship_student_id_student_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."student"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "parent_school_id_idx" ON "parent" USING btree ("school_id");--> statement-breakpoint
CREATE INDEX "student_guardian_relationship_parent_id_idx" ON "student_guardian_relationship" USING btree ("parent_id");--> statement-breakpoint
CREATE INDEX "student_guardian_relationship_student_id_idx" ON "student_guardian_relationship" USING btree ("student_id");