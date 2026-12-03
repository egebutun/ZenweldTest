import { ArrowLeft } from "lucide-react";
import { tr } from "@zenweld/i18n";
import Link from "@/components/common/Link";

/** B2B girisi (KARARLAR K-165): bembeyaz sayfa, yalnizca siteye donus dugmesi. */
export default function B2bPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <h1 className="sr-only">{tr.b2b.title}</h1>
      <Link
        href="/"
        className="inline-flex h-11 items-center justify-center gap-2 rounded-[4px] bg-zw-ink px-5 text-sm font-semibold text-white hover:bg-zw-grey-800"
      >
        <ArrowLeft size={16} aria-hidden />
        {tr.b2b.backToSite}
      </Link>
    </main>
  );
}
