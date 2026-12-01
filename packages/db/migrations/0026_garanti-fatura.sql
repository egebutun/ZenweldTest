ALTER TABLE "warranties" ADD COLUMN "proof" text;--> statement-breakpoint
ALTER TABLE "warranties" ADD COLUMN "check_status" text;--> statement-breakpoint
ALTER TABLE "warranties" ADD COLUMN "purchase_date" date;--> statement-breakpoint
ALTER TABLE "warranties" ADD COLUMN "starts_at" date;--> statement-breakpoint
ALTER TABLE "warranties" ADD COLUMN "invoice_no" text;--> statement-breakpoint
ALTER TABLE "warranties" ADD COLUMN "invoice_file_key" text;--> statement-breakpoint
ALTER TABLE "warranties" ADD COLUMN "invoice_file_name" text;--> statement-breakpoint
ALTER TABLE "warranties" ADD COLUMN "invoice_file_size" integer;--> statement-breakpoint
ALTER TABLE "warranties" ADD CONSTRAINT "warranties_proof" CHECK ("warranties"."proof" IN ('sap', 'invoice'));--> statement-breakpoint
ALTER TABLE "warranties" ADD CONSTRAINT "warranties_check_status" CHECK ("warranties"."check_status" IN ('approved', 'pending'));