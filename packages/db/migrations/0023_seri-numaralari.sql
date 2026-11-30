CREATE TABLE "machine_serials" (
	"id" text PRIMARY KEY NOT NULL,
	"serial_number" text NOT NULL,
	"sap_item_code" text NOT NULL,
	"item_name" text,
	"product_id" text,
	"variant_id" text,
	"sold_at" date,
	"sap_doc_no" text,
	"buyer_name" text,
	"buyer_tax_number" text,
	"buyer_kind" text DEFAULT 'unknown' NOT NULL,
	"buyer_kind_manual" boolean DEFAULT false NOT NULL,
	"dealer_id" text,
	"order_code" text,
	"source" text NOT NULL,
	"sync_run_id" bigint,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "machine_serials_buyer_kind" CHECK ("machine_serials"."buyer_kind" IN ('dealer', 'customer', 'unknown')),
	CONSTRAINT "machine_serials_source" CHECK ("machine_serials"."source" IN ('sap', 'panel'))
);
--> statement-breakpoint
ALTER TABLE "sap_sync_runs" DROP CONSTRAINT "sap_sync_runs_kind";--> statement-breakpoint
ALTER TABLE "dealers" ADD COLUMN "tax_number" text;--> statement-breakpoint
ALTER TABLE "machine_serials" ADD CONSTRAINT "machine_serials_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "machine_serials" ADD CONSTRAINT "machine_serials_dealer_id_dealers_id_fk" FOREIGN KEY ("dealer_id") REFERENCES "public"."dealers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "machine_serials" ADD CONSTRAINT "machine_serials_sync_run_id_sap_sync_runs_id_fk" FOREIGN KEY ("sync_run_id") REFERENCES "public"."sap_sync_runs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "machine_serials_serial" ON "machine_serials" USING btree (upper("serial_number"));--> statement-breakpoint
CREATE INDEX "machine_serials_product" ON "machine_serials" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "machine_serials_created" ON "machine_serials" USING btree ("created_at" DESC NULLS LAST);--> statement-breakpoint
ALTER TABLE "sap_sync_runs" ADD CONSTRAINT "sap_sync_runs_kind" CHECK ("sap_sync_runs"."kind" IN ('stock', 'serials'));