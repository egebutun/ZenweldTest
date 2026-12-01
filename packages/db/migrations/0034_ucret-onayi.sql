CREATE TABLE "service_request_approvals" (
	"id" text PRIMARY KEY NOT NULL,
	"request_id" text NOT NULL,
	"sent_at" timestamp with time zone NOT NULL,
	"sent_by" text NOT NULL,
	"lines" jsonb NOT NULL,
	"total" numeric(12, 2) NOT NULL,
	"decision" text,
	"decided_at" timestamp with time zone,
	"decided_by" text,
	"channel" text,
	CONSTRAINT "service_request_approvals_decision" CHECK ("service_request_approvals"."decision" IN ('approved', 'rejected')),
	CONSTRAINT "service_request_approvals_channel" CHECK ("service_request_approvals"."channel" IN ('site', 'phone', 'in-person')),
	CONSTRAINT "service_request_approvals_decided" CHECK (("service_request_approvals"."decision" IS NULL) = ("service_request_approvals"."decided_at" IS NULL) AND ("service_request_approvals"."decision" IS NULL) = ("service_request_approvals"."decided_by" IS NULL) AND ("service_request_approvals"."decision" IS NULL) = ("service_request_approvals"."channel" IS NULL)),
	CONSTRAINT "service_request_approvals_total" CHECK ("service_request_approvals"."total" >= 0)
);
--> statement-breakpoint
ALTER TABLE "service_request_events" DROP CONSTRAINT "service_request_events_action";--> statement-breakpoint
ALTER TABLE "service_request_events" DROP CONSTRAINT "service_request_events_status";--> statement-breakpoint
ALTER TABLE "service_requests" DROP CONSTRAINT "service_requests_status";--> statement-breakpoint
ALTER TABLE "service_request_approvals" ADD CONSTRAINT "service_request_approvals_request_id_service_requests_id_fk" FOREIGN KEY ("request_id") REFERENCES "public"."service_requests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "service_request_approvals_request" ON "service_request_approvals" USING btree ("request_id","sent_at");--> statement-breakpoint
ALTER TABLE "service_request_events" ADD CONSTRAINT "service_request_events_action" CHECK ("service_request_events"."action" IN ('created', 'assigned', 'accepted', 'rejected', 'status', 'transferred', 'cancelled', 'price-sent', 'price-approved', 'price-rejected', 'closed-unrepaired'));--> statement-breakpoint
ALTER TABLE "service_request_events" ADD CONSTRAINT "service_request_events_status" CHECK ("service_request_events"."status" IN ('received', 'assigned', 'accepted', 'inspecting', 'price-pending', 'in-progress', 'done', 'cancelled'));--> statement-breakpoint
ALTER TABLE "service_requests" ADD CONSTRAINT "service_requests_status" CHECK ("service_requests"."status" IN ('received', 'assigned', 'accepted', 'inspecting', 'price-pending', 'in-progress', 'done', 'cancelled'));