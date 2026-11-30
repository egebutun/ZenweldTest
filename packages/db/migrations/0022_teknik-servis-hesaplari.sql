CREATE TABLE "service_accounts" (
	"id" text PRIMARY KEY NOT NULL,
	"username" text NOT NULL,
	"password_hash" text NOT NULL,
	"kind" text NOT NULL,
	"dealer_id" text,
	"contact_name" text NOT NULL,
	"email" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_login_at" timestamp with time zone,
	"password_changed_at" timestamp with time zone,
	"failed_login_count" integer DEFAULT 0 NOT NULL,
	"failed_login_since" timestamp with time zone,
	"login_locked_until" timestamp with time zone,
	CONSTRAINT "service_accounts_kind" CHECK ("service_accounts"."kind" IN ('center', 'authorized')),
	CONSTRAINT "service_accounts_status" CHECK ("service_accounts"."status" IN ('active', 'suspended')),
	CONSTRAINT "service_accounts_dealer_kind" CHECK (("service_accounts"."kind" = 'authorized') = ("service_accounts"."dealer_id" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "service_password_reset_tokens" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "service_sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"ip" "inet",
	"user_agent" text
);
--> statement-breakpoint
CREATE TABLE "service_technicians" (
	"id" text PRIMARY KEY NOT NULL,
	"dealer_id" text,
	"name" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "service_accounts" ADD CONSTRAINT "service_accounts_dealer_id_dealers_id_fk" FOREIGN KEY ("dealer_id") REFERENCES "public"."dealers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_password_reset_tokens" ADD CONSTRAINT "service_password_reset_tokens_account_id_service_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."service_accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_sessions" ADD CONSTRAINT "service_sessions_account_id_service_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."service_accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_technicians" ADD CONSTRAINT "service_technicians_dealer_id_dealers_id_fk" FOREIGN KEY ("dealer_id") REFERENCES "public"."dealers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "service_accounts_username" ON "service_accounts" USING btree (lower("username"));--> statement-breakpoint
CREATE INDEX "service_accounts_dealer" ON "service_accounts" USING btree ("dealer_id");--> statement-breakpoint
CREATE INDEX "service_sessions_account" ON "service_sessions" USING btree ("account_id");--> statement-breakpoint
CREATE UNIQUE INDEX "service_technicians_name" ON "service_technicians" USING btree (coalesce("dealer_id", ''),lower("name" COLLATE "tr-x-icu"));