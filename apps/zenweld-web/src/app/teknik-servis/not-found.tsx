import { tr } from "@zenweld/i18n";
import Link from "@/components/common/Link";

export default function ServiceNotFound() {
  const t = tr.servicePanel;
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-sv-sheet px-4 text-center text-sv-ink">
      <h1 className="font-display text-3xl font-semibold">{t.notFoundTitle}</h1>
      <p className="text-sv-steel">{t.notFoundText}</p>
      <Link href="/teknik-servis" className="font-semibold text-sv-tint-blue underline-offset-4 hover:underline">
        {t.nav.overview}
      </Link>
    </div>
  );
}
