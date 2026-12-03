-- Force yetkilileri (KARARLAR K-164): bayinin kaydinda sirali liste. Var olan
-- bayilerde bos gelir; panelden ya da "npm run db:yukle <canli|deneme> guncelle" ile dolar.
ALTER TABLE "dealers" ADD COLUMN "force_contacts" jsonb DEFAULT '[]'::jsonb NOT NULL;
