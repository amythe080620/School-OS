CREATE TABLE "dashboard_configuration" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"widget_config" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"is_deleted" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "dashboard_configuration" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "saved_report_definition" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"report_type" text NOT NULL,
	"name" text NOT NULL,
	"filters" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"is_deleted" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "saved_report_definition" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "dashboard_configuration" ADD CONSTRAINT "dashboard_configuration_school_id_school_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."school"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saved_report_definition" ADD CONSTRAINT "saved_report_definition_school_id_school_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."school"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "dashboard_configuration_school_id_idx" ON "dashboard_configuration" USING btree ("school_id");--> statement-breakpoint
CREATE INDEX "dashboard_configuration_user_id_idx" ON "dashboard_configuration" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "saved_report_definition_school_id_idx" ON "saved_report_definition" USING btree ("school_id");--> statement-breakpoint
CREATE INDEX "saved_report_definition_user_id_idx" ON "saved_report_definition" USING btree ("user_id");