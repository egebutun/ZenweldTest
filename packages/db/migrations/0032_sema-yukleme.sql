ALTER TABLE "schematic_parts" DROP CONSTRAINT "schematic_parts_number";--> statement-breakpoint
ALTER TABLE "schematic_parts" DROP CONSTRAINT "schematic_parts_place";--> statement-breakpoint
ALTER TABLE "schematic_parts" ALTER COLUMN "x" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "schematic_parts" ALTER COLUMN "y" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "schematics" ALTER COLUMN "image_url" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "schematic_parts" ADD CONSTRAINT "schematic_parts_number" CHECK ("schematic_parts"."number" BETWEEN 1 AND 999);--> statement-breakpoint
ALTER TABLE "schematic_parts" ADD CONSTRAINT "schematic_parts_place" CHECK (("schematic_parts"."x" IS NULL) = ("schematic_parts"."y" IS NULL) AND ("schematic_parts"."x" IS NULL OR ("schematic_parts"."x" BETWEEN 0 AND 100 AND "schematic_parts"."y" BETWEEN 0 AND 100)));