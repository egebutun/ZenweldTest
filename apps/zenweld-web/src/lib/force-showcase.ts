/**
 * FORCE SAYFASINDA TANITILAN DORT MAKINE (/force; KARARLAR K-114)
 *
 * Yalnizca veri: hem tarayicidaki sayfa (lib/force.ts, components/force)
 * hem sunucu (lib/server/catalog.ts › getForcePageData: dort makinenin bayi
 * stogu) kullanir. Turu, slogani, one cikan ozellikleri, ozellik simgeleri
 * ve teknik tablosu sahibinin Force katalogundan gelir (yazilar
 * packages/i18n › forcePage); urun kayitlarindaki teknik ozellikleri
 * degistirmez. Urun kaydi slug ile bulunur.
 */

/** Katalogdaki ozellik simgeleri (adlari i18n › forcePage.featureLabels). */
type ForceFeature =
  | "thermal"
  | "emc"
  | "arcForce"
  | "hotStart"
  | "antiStick"
  | "lcd"
  | "generator"
  | "ipTest"
  | "igbt"
  | "synergic";

/**
 * Tanitilan dort makine, sayfadaki sirayla. Sayfa gorseli zemini kaldirilmis
 * fotograftir; features katalogda o makinenin altindaki simgelerdir.
 */
export const FORCE_SHOWCASE: readonly {
  key: "mig" | "tig" | "arc" | "cut";
  slug: string;
  name: string;
  ghost: string;
  image: string;
  features: readonly ForceFeature[];
}[] = [
  {
    key: "mig",
    slug: "forcemig-200",
    name: "ForceMIG 200",
    ghost: "MIG",
    image: "/images/force/forcemig-200.webp",
    features: ["thermal", "emc", "generator", "lcd", "igbt", "ipTest", "synergic"],
  },
  {
    key: "tig",
    slug: "forcetig-200",
    name: "ForceTIG 200",
    ghost: "TIG",
    image: "/images/force/forcetig-200.webp",
    features: ["thermal", "emc", "arcForce", "hotStart", "antiStick", "lcd", "generator", "ipTest", "igbt", "synergic"],
  },
  {
    key: "arc",
    slug: "forcearc-200-mma",
    name: "ForceArc 200",
    ghost: "ARC",
    image: "/images/force/forcearc-200-mma.webp",
    features: ["thermal", "emc", "arcForce", "hotStart", "antiStick", "lcd", "generator", "ipTest", "igbt", "synergic"],
  },
  {
    key: "cut",
    slug: "forcecut-45",
    name: "ForceCut 45",
    ghost: "CUT",
    image: "/images/force/forcecut-45.webp",
    features: ["thermal", "emc", "generator", "lcd", "igbt", "ipTest"],
  },
];

export type ForceMachine = (typeof FORCE_SHOWCASE)[number];
export type ForceMachineKey = ForceMachine["key"];

/** Teknik tablonun satirlari, katalogdaki sirayla (adlari i18n › forcePage.specLabels). */
export const FORCE_SPEC_ROWS = [
  "code",
  "voltage",
  "power",
  "current",
  "duty",
  "openVoltage",
  "efficiency",
  "protection",
  "insulation",
  "size",
  "weight",
] as const;
