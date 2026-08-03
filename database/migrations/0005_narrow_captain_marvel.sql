CREATE TYPE "public"."academic_session_status" AS ENUM('inactive', 'active', 'closed');--> statement-breakpoint
CREATE TABLE "academic_session" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"name" text NOT NULL,
	"code" text NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"status" "academic_session_status" DEFAULT 'inactive' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	"is_deleted" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "academic_session" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "academic_session" ADD CONSTRAINT "academic_session_school_id_school_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."school"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "academic_session_school_id_idx" ON "academic_session" USING btree ("school_id");--> statement-breakpoint
CREATE INDEX "academic_session_school_id_code_idx" ON "academic_session" USING btree ("school_id","code");--> statement-breakpoint
CREATE INDEX "academic_session_status_idx" ON "academic_session" USING btree ("status");