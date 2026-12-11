import { pageMetadataFor } from "@/lib/server/page-metadata";

export const generateMetadata = pageMetadataFor("/eposta-dogrula");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
