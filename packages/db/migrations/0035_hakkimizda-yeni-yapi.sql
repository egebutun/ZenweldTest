-- Hakkimizda yeni yapiya gecer (KARARLAR K-160): bolumler sabit, butun icerik
-- tek "content" kolonunda. Eski kayit yeni sekle cevrilemez; silinir.
-- Sonra "npm run db:yukle <canli|deneme>" yeni icerigi ekler (kayit yoksa
-- sitede Hakkimizda bolumleri gizli kalir).
DELETE FROM "about_page";--> statement-breakpoint
ALTER TABLE "about_page" ADD COLUMN "content" jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "about_page" DROP COLUMN "hero_title";--> statement-breakpoint
ALTER TABLE "about_page" DROP COLUMN "hero_subtitle";--> statement-breakpoint
ALTER TABLE "about_page" DROP COLUMN "hero_image";--> statement-breakpoint
ALTER TABLE "about_page" DROP COLUMN "stats";--> statement-breakpoint
ALTER TABLE "about_page" DROP COLUMN "sections";