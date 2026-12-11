CREATE TABLE "login_attempts" (
	"scope" text NOT NULL,
	"login" text NOT NULL,
	"ip" text NOT NULL,
	"failed_count" integer DEFAULT 0 NOT NULL,
	"failed_since" timestamp with time zone,
	"locked_until" timestamp with time zone,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "login_attempts_pk" PRIMARY KEY("scope","login","ip"),
	CONSTRAINT "login_attempts_scope" CHECK ("login_attempts"."scope" IN ('site', 'admin', 'service'))
);
--> statement-breakpoint
CREATE INDEX "login_attempts_updated" ON "login_attempts" USING btree ("updated_at");--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN "failed_login_count";--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN "failed_login_since";--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN "login_locked_until";--> statement-breakpoint
ALTER TABLE "service_accounts" DROP COLUMN "failed_login_count";--> statement-breakpoint
ALTER TABLE "service_accounts" DROP COLUMN "failed_login_since";--> statement-breakpoint
ALTER TABLE "service_accounts" DROP COLUMN "login_locked_until";