CREATE TABLE "permission_group" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid,
	"key" text NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"is_system_default" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	CONSTRAINT "permission_group_key_school_unique" UNIQUE("key","school_id")
);
--> statement-breakpoint
ALTER TABLE "permission_group" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "permission_group_permission" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"permission_group_id" uuid NOT NULL,
	"permission_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "permission_group_permission_unique" UNIQUE("permission_group_id","permission_id")
);
--> statement-breakpoint
ALTER TABLE "permission_group_permission" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "user_permission_group" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"permission_group_id" uuid NOT NULL,
	"school_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	CONSTRAINT "user_permission_group_unique" UNIQUE("user_id","permission_group_id")
);
--> statement-breakpoint
ALTER TABLE "user_permission_group" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "permission_group" ADD CONSTRAINT "permission_group_school_id_school_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."school"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "permission_group_permission" ADD CONSTRAINT "permission_group_permission_permission_group_id_permission_group_id_fk" FOREIGN KEY ("permission_group_id") REFERENCES "public"."permission_group"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "permission_group_permission" ADD CONSTRAINT "permission_group_permission_permission_id_permission_id_fk" FOREIGN KEY ("permission_id") REFERENCES "public"."permission"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_permission_group" ADD CONSTRAINT "user_permission_group_user_id_user_account_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user_account"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_permission_group" ADD CONSTRAINT "user_permission_group_permission_group_id_permission_group_id_fk" FOREIGN KEY ("permission_group_id") REFERENCES "public"."permission_group"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_permission_group" ADD CONSTRAINT "user_permission_group_school_id_school_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."school"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "permission_group_school_id_idx" ON "permission_group" USING btree ("school_id");--> statement-breakpoint
CREATE INDEX "permission_group_permission_permission_id_idx" ON "permission_group_permission" USING btree ("permission_id");--> statement-breakpoint
CREATE INDEX "user_permission_group_school_id_idx" ON "user_permission_group" USING btree ("school_id");--> statement-breakpoint
CREATE INDEX "user_permission_group_user_id_idx" ON "user_permission_group" USING btree ("user_id");