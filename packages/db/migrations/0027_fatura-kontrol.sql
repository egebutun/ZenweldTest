ALTER TABLE "warranties" DROP CONSTRAINT "warranties_check_status";--> statement-breakpoint
ALTER TABLE "warranties" ADD COLUMN "check_note" text;--> statement-breakpoint
ALTER TABLE "warranties" ADD COLUMN "checked_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "warranties" ADD COLUMN "checked_by" text;--> statement-breakpoint
ALTER TABLE "warranties" ADD CONSTRAINT "warranties_check_status" CHECK ("warranties"."check_status" IN ('approved', 'pending', 'rejected', 'invoice-requested'));