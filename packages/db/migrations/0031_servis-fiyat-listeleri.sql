CREATE TABLE "installation_prices" (
	"product_id" text PRIMARY KEY NOT NULL,
	"customer_price" numeric(12, 2) NOT NULL,
	"service_pay" numeric(12, 2) NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "installation_prices_prices" CHECK ("installation_prices"."customer_price" >= 0 AND "installation_prices"."service_pay" >= 0)
);
--> statement-breakpoint
CREATE TABLE "service_operations" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"customer_price" numeric(12, 2) NOT NULL,
	"service_pay" numeric(12, 2) NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "service_operations_prices" CHECK ("service_operations"."customer_price" >= 0 AND "service_operations"."service_pay" >= 0)
);
--> statement-breakpoint
CREATE TABLE "service_rates" (
	"key" text PRIMARY KEY NOT NULL,
	"price" numeric(12, 2) NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "service_rates_key" CHECK ("service_rates"."key" IN ('km')),
	CONSTRAINT "service_rates_price" CHECK ("service_rates"."price" >= 0)
);
--> statement-breakpoint
ALTER TABLE "installation_prices" ADD CONSTRAINT "installation_prices_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "service_operations_name" ON "service_operations" USING btree (lower("name" COLLATE "tr-x-icu"));