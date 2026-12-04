ALTER TABLE "orders" ADD COLUMN "request_id" text;--> statement-breakpoint
CREATE UNIQUE INDEX "orders_user_request" ON "orders" USING btree ("user_id","request_id");