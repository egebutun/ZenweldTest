import { pageMetadataFor } from "@/lib/server/page-metadata";

/** Durum sorgusu kisisel bir sayfadir: arama motorlarina kapali, site haritasinda yok. */
export const generateMetadata = pageMetadataFor("/servis-talebi/durum");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
