CREATE TABLE "service_request_events" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "service_request_events_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"request_id" text NOT NULL,
	"at" timestamp with time zone NOT NULL,
	"actor" text NOT NULL,
	"action" text NOT NULL,
	"status" text NOT NULL,
	"point" text,
	"note" text,
	CONSTRAINT "service_request_events_action" CHECK ("service_request_events"."action" IN ('created', 'assigned', 'accepted', 'rejected', 'status', 'transferred', 'cancelled')),
	CONSTRAINT "service_request_events_status" CHECK ("service_request_events"."status" IN ('received', 'assigned', 'accepted', 'inspecting', 'in-progress', 'done', 'cancelled'))
);
--> statement-breakpoint
ALTER TABLE "service_requests" DROP CONSTRAINT "service_requests_status";--> statement-breakpoint
ALTER TABLE "service_requests" ALTER COLUMN "status" SET DEFAULT 'received';--> statement-breakpoint
ALTER TABLE "service_requests" ADD COLUMN "serial_number" text;--> statement-breakpoint
ALTER TABLE "service_requests" ADD COLUMN "service_center" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "service_requests" ADD COLUMN "assigned_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "service_requests" ADD COLUMN "origin" text DEFAULT 'site' NOT NULL;--> statement-breakpoint
ALTER TABLE "service_accounts" ADD COLUMN "address" text;--> statement-breakpoint
ALTER TABLE "service_accounts" ADD COLUMN "city" text;--> statement-breakpoint
ALTER TABLE "service_accounts" ADD COLUMN "district" text;--> statement-breakpoint
ALTER TABLE "service_accounts" ADD COLUMN "phone" text;--> statement-breakpoint
ALTER TABLE "service_accounts" ADD COLUMN "lat" numeric(9, 6);--> statement-breakpoint
ALTER TABLE "service_accounts" ADD COLUMN "lng" numeric(9, 6);--> statement-breakpoint
ALTER TABLE "service_request_events" ADD CONSTRAINT "service_request_events_request_id_service_requests_id_fk" FOREIGN KEY ("request_id") REFERENCES "public"."service_requests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "service_request_events_request" ON "service_request_events" USING btree ("request_id","at","id");--> statement-breakpoint
CREATE INDEX "service_requests_dealer" ON "service_requests" USING btree ("service_dealer_id");--> statement-breakpoint
CREATE INDEX "service_requests_serial" ON "service_requests" USING btree (upper("serial_number"));--> statement-breakpoint
ALTER TABLE "service_requests" ADD CONSTRAINT "service_requests_origin" CHECK ("service_requests"."origin" IN ('site', 'service'));--> statement-breakpoint
ALTER TABLE "service_requests" ADD CONSTRAINT "service_requests_point" CHECK (NOT ("service_requests"."service_center" AND "service_requests"."service_dealer_id" IS NOT NULL));--> statement-breakpoint
-- Eski durumlar (K-117) yeni akisa (K-134): servisi secilmis "new" servise atanmis, secilmemis "new" talep alindi;
-- "assigned" (servis talebi ustlenmisti) servis ustlendi; "done" ayni. Her talebe baslangic ve donusum kaydi.
UPDATE "service_requests" SET "status" = CASE
  WHEN "status" = 'new' AND "service_dealer_id" IS NOT NULL THEN 'assigned'
  WHEN "status" = 'new' THEN 'received'
  WHEN "status" = 'assigned' THEN 'accepted'
  ELSE "status" END,
  "assigned_at" = CASE WHEN "service_dealer_id" IS NOT NULL THEN "updated_at" END;--> statement-breakpoint
INSERT INTO "service_request_events" ("request_id", "at", "actor", "action", "status")
  SELECT "id", "created_at", 'Müşteri', 'created', 'received' FROM "service_requests";--> statement-breakpoint
INSERT INTO "service_request_events" ("request_id", "at", "actor", "action", "status", "point")
  SELECT "id", "updated_at", 'Sistem', 'status', "status", "service_dealer_id" FROM "service_requests" WHERE "status" <> 'received';--> statement-breakpoint
-- Merkez servis noktasi: sirketin Istanbul adresi (sahibinin karari, K-143); panelden degisir.
UPDATE "service_accounts" SET "address" = 'İkitelli O.S.B. Demirciler Sitesi A1 Blok No.7', "city" = 'İstanbul', "district" = 'Başakşehir',
  "phone" = '+90 212 549 61 86', "lat" = 41.0703, "lng" = 28.7966 WHERE "kind" = 'center' AND "city" IS NULL;--> statement-breakpoint
ALTER TABLE "service_requests" ADD CONSTRAINT "service_requests_status" CHECK ("service_requests"."status" IN ('received', 'assigned', 'accepted', 'inspecting', 'in-progress', 'done', 'cancelled'));