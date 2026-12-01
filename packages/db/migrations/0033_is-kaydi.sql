CREATE TABLE "service_request_charges" (
	"id" text PRIMARY KEY NOT NULL,
	"request_id" text NOT NULL,
	"kind" text NOT NULL,
	"operation_id" text,
	"name" text NOT NULL,
	"customer_unit" numeric(12, 2) NOT NULL,
	"service_unit" numeric(12, 2) NOT NULL,
	"quantity" numeric(8, 1) NOT NULL,
	"at" timestamp with time zone NOT NULL,
	"actor" text NOT NULL,
	CONSTRAINT "service_request_charges_kind" CHECK ("service_request_charges"."kind" IN ('operation', 'installation', 'travel')),
	CONSTRAINT "service_request_charges_quantity" CHECK ("service_request_charges"."quantity" > 0 AND "service_request_charges"."quantity" <= 4000),
	CONSTRAINT "service_request_charges_amounts" CHECK ("service_request_charges"."customer_unit" >= 0 AND "service_request_charges"."service_unit" >= 0)
);
--> statement-breakpoint
ALTER TABLE "service_requests" ADD COLUMN "work_technician" text;--> statement-breakpoint
ALTER TABLE "service_requests" ADD COLUMN "work_finding" text;--> statement-breakpoint
ALTER TABLE "service_requests" ADD COLUMN "work_labor_minutes" integer;--> statement-breakpoint
ALTER TABLE "service_requests" ADD COLUMN "work_coverage" text;--> statement-breakpoint
ALTER TABLE "service_request_charges" ADD CONSTRAINT "service_request_charges_request_id_service_requests_id_fk" FOREIGN KEY ("request_id") REFERENCES "public"."service_requests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "service_request_charges_request" ON "service_request_charges" USING btree ("request_id","at");--> statement-breakpoint
ALTER TABLE "service_requests" ADD CONSTRAINT "service_requests_work_minutes" CHECK ("service_requests"."work_labor_minutes" BETWEEN 0 AND 6000);--> statement-breakpoint
ALTER TABLE "service_requests" ADD CONSTRAINT "service_requests_work_coverage" CHECK ("service_requests"."work_coverage" IN ('warranty', 'paid'));