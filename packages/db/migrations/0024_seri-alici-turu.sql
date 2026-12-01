ALTER TABLE "machine_serials" DROP CONSTRAINT "machine_serials_buyer_kind";--> statement-breakpoint
ALTER TABLE "machine_serials" ALTER COLUMN "buyer_kind" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "machine_serials" DROP COLUMN "buyer_kind_manual";--> statement-breakpoint
-- Alicinin turu artik SAP kaydindan gelir, "belirsiz" yoktur (K-132). Turu
-- belirsiz kalmis kayit bayi sayilir (garanti kaydinda fatura isteyen taraf);
-- SAP kaydiysa bir sonraki okuma SAP'taki turu yazar.
UPDATE "machine_serials" SET "buyer_kind" = 'dealer' WHERE "buyer_kind" = 'unknown';--> statement-breakpoint
ALTER TABLE "machine_serials" ADD CONSTRAINT "machine_serials_buyer_kind" CHECK ("machine_serials"."buyer_kind" IN ('dealer', 'customer'));