import { ArrowRight } from "lucide-react";
import Link from "@/components/common/Link";

/**
 * Çıkmaz sayfalarda "sonraki adım" bağlantıları (Ürün Seçici'nin boş sonucuyla
 * aynı düzen): ok işaretli, kenarlıklı, en az 56 px yüksek kutular.
 */
export function LinkTiles({
  links,
  className = "",
}: {
  links: { href: string; label: string }[];
  className?: string;
}) {
  return (
    <ul className={`grid gap-3 sm:grid-cols-2 ${className}`}>
      {links.map((l) => (
        <li key={l.href + l.label}>
          <Link
            href={l.href}
            className="flex min-h-14 items-center justify-between gap-3 rounded-[4px] border-2 border-zw-grey-200 px-5 py-3 font-semibold transition-colors hover:border-zw-red-600"
          >
            {l.label}
            <ArrowRight size={18} className="shrink-0 text-zw-red-600" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
