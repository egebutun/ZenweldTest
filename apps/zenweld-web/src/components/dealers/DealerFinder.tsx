"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { Building2, Clock, LocateFixed, MapPin, Wrench } from "lucide-react";
import type { Dealer } from "@zenweld/data";
import { dealersWithProduct, listDealers, useDatabase, useNow } from "@zenweld/store";
import { Badge, Button, Checkbox, FormRow, Select, Skeleton } from "@zenweld/ui";
import { useT } from "@/lib/i18n-client";
import { CITY_CENTERS, haversineKm } from "@/lib/geo";
import { DealerActions } from "./DealerActions";

const DealerMapLoaded = dynamic(() => import("./DealerMap").then((m) => m.DealerMap), {
  ssr: false,
  loading: () => <Skeleton className="h-full w-full" />,
});

type DealerMapProps = React.ComponentProps<typeof DealerMapLoaded>;

/**
 * Harita kodu (Leaflet) ve harita parcalari yalnizca bolum ekrana
 * yaklasinca (yaklasik 400 px kala) yuklenir (SEO.md > 18, madde 2).
 * Yer bastan className ile ayrilir; harita gelince sayfa kaymaz. IntersectionObserver
 * yoksa harita hemen yuklenir. Bir kez yuklenince kalir.
 */
function DealerMap(props: DealerMapProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setNear(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: "400px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Dis kutu yuksekligi ayirir; bekleyen yer tutucu ve kod inerken
  // gosterilen iskelet ayni yuksekliktedir (sayfa kaymaz). Bekleyen yer
  // tutucu oynamaz: ekran disinda sonsuz animasyon olmaz (madde 7).
  return (
    <div ref={ref} className={props.className}>
      {near ? <DealerMapLoaded {...props} className="h-full w-full" /> : <div className="h-full w-full rounded-[4px] bg-zw-grey-200" />}
    </div>
  );
}

interface DealerWithDistance extends Dealer {
  distanceKm?: number;
}

export function DealerFinder({
  productId,
  productName,
  /** Secili urun secenegi; stok bu secenege gore bakilir. */
  variantId,
  compact = false,
  /** "home": anasayfada baslik ve liste olmadan yalnizca filtreler + harita. */
  variant = "full",
}: {
  productId?: string;
  productName?: string;
  variantId?: string;
  compact?: boolean;
  variant?: "full" | "home";
}) {
  const t = useT();
  const db = useDatabase();

  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState(false);
  const [city, setCity] = useState("");
  const [onlyService, setOnlyService] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const now = useNow();
  // Stok tazeligi saate bagli (useNow dakikada bir ilerler). Liste ancak
  // icerigi degisince yeni sayilir; yoksa harita her dakika yeniden
  // cizilip ziyaretcinin yakinlastirdigi gorunum sifirlanirdi.
  const stockedKey = useMemo(
    () => (productId ? [...dealersWithProduct(productId, db, variantId, now.getTime())].sort().join(",") : ""),
    [productId, db, variantId, now],
  );
  const stockedDealerIds = useMemo(() => new Set(stockedKey ? stockedKey.split(",") : []), [stockedKey]);

  const cities = useMemo(
    () => Array.from(new Set(listDealers(db).map((d) => d.city))).sort((a, b) => a.localeCompare(b, "tr")),
    [db],
  );

  const dealers = useMemo<DealerWithDistance[]>(() => {
    let list: DealerWithDistance[] = listDealers(db);

    // Urun sayfasinda yalnizca urunu stokta tutan bayiler gosterilir.
    if (productId) list = list.filter((d) => stockedDealerIds.has(d.id));
    if (city) list = list.filter((d) => d.city === city);
    // Butun noktalar zaten yetkili satici; ayirt edici tek ozellik
    // yetkili servis olup olmadigi. Bu yuzden tek onay kutusu var.
    if (onlyService) list = list.filter((d) => d.badges.includes("yetkili-servis"));

    const origin = position ?? (city ? CITY_CENTERS[city] : undefined);
    if (origin) {
      list = list
        .map((d) => ({ ...d, distanceKm: haversineKm(origin, { lat: d.lat, lng: d.lng }) }))
        .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
    } else {
      list = list.sort((a, b) => a.city.localeCompare(b.city, "tr"));
    }

    return list;
  }, [db, productId, city, onlyService, position, stockedDealerIds]);

  const selected = dealers.find((d) => d.id === selectedId) ?? null;

  const locate = () => {
    if (!navigator.geolocation) {
      setGeoError(true);
      return;
    }
    setLocating(true);
    setGeoError(false);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setCity("");
        setLocating(false);
      },
      () => {
        setGeoError(true);
        setLocating(false);
      },
      { timeout: 8000 },
    );
  };

  // Urun sayfasindaki pencerede sitenin yapiskan basligi yoktur.
  const inDialog = compact && variant === "full";
  const scrollMargin = inDialog ? "scroll-mt-4" : "scroll-mt-[89px]";
  /** Harita ve altindaki secili nokta karti (telefonda birlikte gorunur alana gelir). */
  const stageRef = useRef<HTMLDivElement>(null);
  const cardIdPrefix = useId();
  const cardId = (id: string) => `${cardIdPrefix}-${id}`;
  const smooth = (): ScrollBehavior =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  const wide = () => window.matchMedia("(min-width: 1024px)").matches;

  // Haritada isaretciye dokununca: genis ekranda listedeki kart, telefonda
  // harita ve hemen altindaki secili nokta karti gorunur alana gelir.
  const pickOnMap = (id: string) => {
    setSelectedId(id);
    requestAnimationFrame(() => {
      const target = variant === "full" && wide() ? document.getElementById(cardId(id)) : stageRef.current;
      target?.scrollIntoView({ block: "nearest", behavior: smooth() });
    });
  };

  // Listeden secince: telefonda harita ve secili nokta (listenin ustunde)
  // gorunur alana gelir.
  const pickInList = (id: string) => {
    setSelectedId(id);
    if (!wide()) requestAnimationFrame(() => stageRef.current?.scrollIntoView({ block: "start", behavior: smooth() }));
  };

  const selectedCard = selected ? (
    <div className="mt-4 rounded-[4px] border border-zw-red-600 bg-white p-4">
      <DealerDetails
        dealer={selected}
        title={<h3 className="font-display text-lg font-semibold leading-tight">{selected.name}</h3>}
      />
    </div>
  ) : (
    <p className="mt-4 rounded-[4px] border border-dashed border-zw-grey-300 px-4 py-5 text-center text-sm text-zw-grey-600">
      {t.dealers.selectHint}
    </p>
  );

  return (
    <div className={compact ? "" : "zw-container zw-section"}>
      {!compact && (
        <div className="mb-8 max-w-3xl">
          <h1 className="font-display text-4xl font-bold uppercase sm:text-5xl">
            {t.dealers.title}
          </h1>
          <p className="mt-3 text-zw-grey-600">{t.dealers.subtitle}</p>
        </div>
      )}

      {productId && productName && (
        <div className="mb-5 rounded-[4px] border border-zw-grey-200 bg-zw-grey-50 px-4 py-3 text-sm">
          <span className="text-zw-grey-600">
            {t.dealers.searchedProduct}{" "}
          </span>
          <strong>{productName}</strong>
        </div>
      )}

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <FormRow label={t.dealers.selectCity}>
            <Select
              value={city}
              onChange={(e) => {
                setCity(e.target.value);
                setPosition(null);
              }}
            >
              <option value="">{t.dealers.allCities}</option>
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </FormRow>
        </div>
        <div className="flex items-center sm:h-11">
          <Checkbox
            label={t.dealers.onlyServices}
            checked={onlyService}
            onChange={(e) => setOnlyService(e.target.checked)}
          />
        </div>
        <Button
          variant="dark"
          onClick={locate}
          disabled={locating}
          leftIcon={<LocateFixed size={18} />}
        >
          {locating ? t.dealers.locating : t.dealers.useLocation}
        </Button>
      </div>

      {geoError && (
        <p className="mb-4 rounded-[4px] border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
          {t.dealers.locationDenied}
        </p>
      )}

      {variant === "home" ? (
        <>
          <div className="mb-3 text-sm font-semibold text-zw-grey-600">
            {(productId ? t.dealers.stockedCount : t.dealers.resultCount).replace("{count}", String(dealers.length))}
          </div>
          <div ref={stageRef} className="scroll-mb-4 scroll-mt-[89px]">
            <div className="overflow-hidden rounded-[4px] border border-zw-grey-200">
              <DealerMap
                dealers={dealers}
                selectedId={selectedId}
                onSelect={pickOnMap}
                userPosition={position}
                className="h-[380px] w-full lg:h-[440px]"
              />
            </div>

            {/* Haritada bir isaretciye dokununca noktanin bilgileri ve
                Ara / WhatsApp / Yol Tarifi baglantilari burada acilir. */}
            <div aria-live="polite">{selectedCard}</div>
          </div>
        </>
      ) : (
        <>
          <div className="mb-3 text-sm font-semibold text-zw-grey-600">
            {(productId ? t.dealers.stockedCount : t.dealers.resultCount).replace("{count}", String(dealers.length))}
          </div>
          {/* Ekranda gorunmez: bayi kartlarinin basliklari (h3) sirali olsun. */}
          <h2 className="sr-only">{t.dealers.listHeading}</h2>
          {/* Telefonda once harita (sabit yukseklikte), altinda secili nokta,
              sonra liste sayfayla birlikte akar: icinde ayrica kayan kutu yok.
              Genis ekranda liste solda sayfayla akar, harita sagda yapiskan. */}
          <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_1fr] lg:items-start">
            <div
              ref={stageRef}
              className={`scroll-mb-4 ${scrollMargin} lg:sticky lg:order-2 ${inDialog ? "lg:top-4" : "lg:top-[89px]"}`}
            >
              <div className="overflow-hidden rounded-[4px] border border-zw-grey-200">
                <DealerMap
                  dealers={dealers}
                  selectedId={selectedId}
                  onSelect={pickOnMap}
                  userPosition={position}
                  className="h-[340px] w-full sm:h-[420px] lg:h-[560px]"
                />
              </div>
              <div aria-live="polite" className="lg:hidden">
                {selectedCard}
              </div>
            </div>

            <ul className="space-y-3 lg:order-1">
              {dealers.map((dealer) => {
                const on = selectedId === dealer.id;
                return (
                  <li
                    key={dealer.id}
                    id={cardId(dealer.id)}
                    // Fareyle kartin bos yerine tiklamak da secer; klavye ve
                    // ekran okuyucu icin secim dugmesi bayinin adidir.
                    onClick={(e) => {
                      if (!(e.target as HTMLElement).closest("a, button")) pickInList(dealer.id);
                    }}
                    className={`${scrollMargin} scroll-mb-4 cursor-pointer rounded-[4px] border p-4 transition-colors ${
                      on ? "border-zw-red-600 bg-zw-red-50" : "border-zw-grey-200 bg-white hover:border-zw-grey-400"
                    }`}
                  >
                    <DealerDetails
                      dealer={dealer}
                      title={
                        <h3 className="font-display text-lg font-semibold leading-tight">
                          <button
                            type="button"
                            aria-pressed={on}
                            onClick={() => pickInList(dealer.id)}
                            className="rounded-[2px] text-left transition-colors hover:text-zw-red-600 zw-focus"
                          >
                            {dealer.name}
                          </button>
                        </h3>
                      }
                    />
                  </li>
                );
              })}

              {dealers.length === 0 && (
                <li className="rounded-[4px] border border-dashed border-zw-grey-300 px-4 py-10 text-center text-sm text-zw-grey-500">
                  {t.common.noResults}
                </li>
              )}
            </ul>
          </div>
        </>
      )}

      <p className="mt-3 text-xs text-zw-grey-600">{t.dealers.mapHint}</p>
    </div>
  );
}

/**
 * Bir noktanin bilgileri: ad (baslik olarak verilir), uzaklik, adres,
 * calisma saatleri, turu, online magazasi ve Ara / WhatsApp / Yol Tarifi.
 * Listedeki kartta ve haritanin altindaki secili nokta kartinda ayni.
 */
function DealerDetails({ dealer, title }: { dealer: DealerWithDistance; title: ReactNode }) {
  const t = useT();
  const badgeLabel = (b: Dealer["badges"][number]) =>
    b === "yetkili-servis" ? t.dealers.badgeService : t.dealers.badgeSeller;
  return (
    <>
      <div className="flex items-start justify-between gap-3">
        {title}
        {dealer.distanceKm != null && (
          <span className="shrink-0 rounded-[3px] bg-zw-ink px-2 py-0.5 text-xs font-bold text-white">
            {dealer.distanceKm.toFixed(0)} {t.common.km}
          </span>
        )}
      </div>

      <p className="mt-1 flex items-start gap-1.5 text-sm text-zw-grey-600">
        <MapPin size={15} aria-hidden className="mt-0.5 shrink-0" />
        {dealer.address}
      </p>
      <p className="mt-1 flex items-center gap-1.5 text-sm text-zw-grey-600">
        <Clock size={15} aria-hidden className="shrink-0" />
        {dealer.workingHours}
      </p>

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {dealer.badges.map((b) => (
          <Badge key={b} tone={b === "yetkili-servis" ? "dark" : "grey"}>
            {b === "yetkili-servis" ? <Wrench size={11} /> : <Building2 size={11} />}
            {badgeLabel(b)}
          </Badge>
        ))}
        {dealer.retailerId && <Badge tone="outline">{t.dealers.hasOnlineStore}</Badge>}
      </div>

      <DealerActions dealer={dealer} />
    </>
  );
}
