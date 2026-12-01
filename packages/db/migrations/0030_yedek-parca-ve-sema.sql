CREATE TABLE "service_request_parts" (
	"id" text PRIMARY KEY NOT NULL,
	"request_id" text NOT NULL,
	"part_id" text,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"unit_price" numeric(12, 2) NOT NULL,
	"quantity" integer NOT NULL,
	"reason" text NOT NULL,
	"note" text,
	"at" timestamp with time zone NOT NULL,
	"actor" text NOT NULL,
	CONSTRAINT "service_request_parts_quantity" CHECK ("service_request_parts"."quantity" BETWEEN 1 AND 99),
	CONSTRAINT "service_request_parts_reason" CHECK ("service_request_parts"."reason" IN ('uretim-hatasi', 'asinma', 'asiri-yuk', 'sebeke', 'hatali-kullanim', 'darbe', 'nem', 'toz', 'yetkisiz-mudahale', 'baska-parca', 'onleyici', 'diger'))
);
--> statement-breakpoint
CREATE TABLE "schematic_parts" (
	"schematic_id" text NOT NULL,
	"number" integer NOT NULL,
	"part_id" text NOT NULL,
	"x" numeric(5, 2) NOT NULL,
	"y" numeric(5, 2) NOT NULL,
	CONSTRAINT "schematic_parts_schematic_id_number_pk" PRIMARY KEY("schematic_id","number"),
	CONSTRAINT "schematic_parts_number" CHECK ("schematic_parts"."number" >= 1),
	CONSTRAINT "schematic_parts_place" CHECK ("schematic_parts"."x" BETWEEN 0 AND 100 AND "schematic_parts"."y" BETWEEN 0 AND 100)
);
--> statement-breakpoint
CREATE TABLE "schematics" (
	"id" text PRIMARY KEY NOT NULL,
	"product_id" text NOT NULL,
	"title" text NOT NULL,
	"image_url" text NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "spare_part_models" (
	"part_id" text NOT NULL,
	"product_id" text NOT NULL,
	CONSTRAINT "spare_part_models_part_id_product_id_pk" PRIMARY KEY("part_id","product_id")
);
--> statement-breakpoint
CREATE TABLE "spare_parts" (
	"id" text PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"price" numeric(12, 2) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "spare_parts_price" CHECK ("spare_parts"."price" >= 0)
);
--> statement-breakpoint
ALTER TABLE "service_request_parts" ADD CONSTRAINT "service_request_parts_request_id_service_requests_id_fk" FOREIGN KEY ("request_id") REFERENCES "public"."service_requests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_request_parts" ADD CONSTRAINT "service_request_parts_part_id_spare_parts_id_fk" FOREIGN KEY ("part_id") REFERENCES "public"."spare_parts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "schematic_parts" ADD CONSTRAINT "schematic_parts_schematic_id_schematics_id_fk" FOREIGN KEY ("schematic_id") REFERENCES "public"."schematics"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "schematic_parts" ADD CONSTRAINT "schematic_parts_part_id_spare_parts_id_fk" FOREIGN KEY ("part_id") REFERENCES "public"."spare_parts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "schematics" ADD CONSTRAINT "schematics_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "spare_part_models" ADD CONSTRAINT "spare_part_models_part_id_spare_parts_id_fk" FOREIGN KEY ("part_id") REFERENCES "public"."spare_parts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "spare_part_models" ADD CONSTRAINT "spare_part_models_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "service_request_parts_request" ON "service_request_parts" USING btree ("request_id","at");--> statement-breakpoint
CREATE INDEX "schematics_product" ON "schematics" USING btree ("product_id","position");--> statement-breakpoint
CREATE INDEX "spare_part_models_product" ON "spare_part_models" USING btree ("product_id");--> statement-breakpoint
CREATE UNIQUE INDEX "spare_parts_code" ON "spare_parts" USING btree (upper("code"));