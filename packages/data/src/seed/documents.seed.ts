import type { DocumentPage, DocumentSection } from "../types";

/** Belge sayfalari: adresleri ve panelde/menude gorunen adlari. */
export const DOCUMENT_SECTIONS: { id: DocumentSection; label: string; href: string }[] = [
  { id: "msds", label: "MSDS", href: "/msds" },
  { id: "kaynak-rehberi", label: "Ultimate Kaynak Rehberi", href: "/kaynak-rehberi" },
  { id: "parti-sertifikalari", label: "Parti Sertifikaları", href: "/parti-sertifikalari" },
];

/** Sayfa basliklari; belgeler panelden yuklenir (baslangicta bos). */
export const documentPages: DocumentPage[] = [
  {
    section: "msds",
    title: "MSDS — Malzeme Güvenlik Bilgi Formları",
    subtitle: "Ürünlerimize ait malzeme güvenlik bilgi formları (MSDS) bu sayfada yer alır.",
  },
  {
    section: "kaynak-rehberi",
    title: "Ultimate Kaynak Rehberi",
    subtitle: "Kaynak rehberimizin dijital kopyası bu sayfada yer alır.",
  },
  {
    section: "parti-sertifikalari",
    title: "Parti Sertifikaları",
    subtitle: "Ürün uygunluk ve parti sertifikaları bu sayfada yer alır.",
  },
];
