"use client";

import { useMemo, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import { Building2, Clock, LocateFixed, MapPin, Wrench } from "lucide-react";
import type { Dealer, Product } from "@zenweld/data";
import { dealersWithProduct, listDealers, useDatabase, useNow } from "@zenweld/store";
import { Badge, Button, Checkbox, FormRow, Modal, Select, Skeleton } from "@zenweld/ui";
import { useT } from "@/lib/i18n-client";
import { CITY_CENTERS, haversineKm } from "@/lib/geo";
import { DealerActions, ForceContacts } from "./DealerActions";
import { fill } from "@zenweld/utils";

const DealerMap = dynamic(() => import("./DealerMap").then((m) => m.DealerMap), {
  ssr: false,
  loading: () => <Skeleton className="h-full w-full" />,
});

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

  const badgeLabel = (b: Dealer["badges"][number]) =>
    b === "yetkili-servis" ? t.dealers.badgeService : t.dealers.badgeSeller;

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
            {"Aranan ürün:"}{" "}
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
            {fill(t.dealers.resultCount, { count: dealers.length })}
          </div>
          <div className="overflow-hidden rounded-[4px] border border-zw-grey-200">
            <DealerMap
              dealers={dealers}
              selectedId={selectedId}
              onSelect={setSelectedId}
              userPosition={position}
              className="h-[380px] w-full lg:h-[440px]"
            />
          </div>

          {/* Haritada bir isaretciye tiklanildiginda noktanin bilgileri ve
              Ara / WhatsApp / Yol Tarifi baglantilari burada acilir.
              Onceden anasayfada yalnizca harita vardi, secilen noktaya
              ulasmanin bir yolu yoktu. */}
          {selected ? (
            <div className="mt-4 rounded-[4px] border border-zw-red-600 bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-semibold leading-tight">
                    {selected.name}
                  </h3>
                  <p className="mt-1 flex items-start gap-1.5 text-sm text-zw-grey-600">
                    <MapPin size={15} className="mt-0.5 shrink-0" />
                    {selected.address}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-zw-grey-600">
                    <Clock size={15} className="shrink-0" />
                    {selected.workingHours}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selected.forceDealer && <Badge tone="red">{t.dealers.badgeForce}</Badge>}
                  {selected.badges.map((b) => (
                    <Badge key={b} tone={b === "yetkili-servis" ? "dark" : "grey"}>
                      {b === "yetkili-servis" ? <Wrench size={11} /> : <Building2 size={11} />}
                      {badgeLabel(b)}
                    </Badge>
                  ))}
                </div>
              </div>
              <DealerActions dealer={selected} />
              <ForceContacts dealer={selected} />
            </div>
          ) : (
            <p className="mt-4 rounded-[4px] border border-dashed border-zw-grey-300 px-4 py-5 text-center text-sm text-zw-grey-500">
              {t.dealers.selectHint}
            </p>
          )}
        </>
      ) : (
      <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_1fr]">
        <div>
          <div className="mb-3 text-sm font-semibold text-zw-grey-600">
            {fill(t.dealers.resultCount, { count: dealers.length })}
          </div>
          {/* Ekranda gorunmez: bayi kartlarinin basliklari (h3) sirali olsun. */}
          <h2 className="sr-only">{t.dealers.listHeading}</h2>
          <div className="max-h-[560px] space-y-3 overflow-y-auto pr-1">
            {dealers.map((dealer) => (
              <button
                key={dealer.id}
                onClick={() => setSelectedId(dealer.id)}
                className={`block w-full rounded-[4px] border p-4 text-left transition-colors ${
                  selectedId === dealer.id
                    ? "border-zw-red-600 bg-zw-red-50"
                    : "border-zw-grey-200 bg-white hover:border-zw-grey-400"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-display text-lg font-semibold leading-tight">
                    {dealer.name}
                  </h3>
                  {dealer.distanceKm != null && (
                    <span className="shrink-0 rounded-[3px] bg-zw-ink px-2 py-0.5 text-xs font-bold text-white">
                      {dealer.distanceKm.toFixed(0)} {t.common.km}
                    </span>
                  )}
                </div>

                <p className="mt-1 flex items-start gap-1.5 text-sm text-zw-grey-600">
                  <MapPin size={15} className="mt-0.5 shrink-0" />
                  {dealer.address}
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-zw-grey-600">
                  <Clock size={15} className="shrink-0" />
                  {dealer.workingHours}
                </p>

                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {dealer.forceDealer && <Badge tone="red">{t.dealers.badgeForce}</Badge>}
                  {dealer.badges.map((b) => (
                    <Badge key={b} tone={b === "yetkili-servis" ? "dark" : "grey"}>
                      {b === "yetkili-servis" ? <Wrench size={11} /> : <Building2 size={11} />}
                      {badgeLabel(b)}
                    </Badge>
                  ))}
                  {dealer.retailerId && (
                    <Badge tone="outline">{t.dealers.hasOnlineStore}</Badge>
                  )}
                </div>

                <DealerActions dealer={dealer} />
                <ForceContacts dealer={dealer} />
              </button>
            ))}

            {dealers.length === 0 && (
              <p className="rounded-[4px] border border-dashed border-zw-grey-300 px-4 py-10 text-center text-sm text-zw-grey-500">
                {t.common.noResults}
              </p>
            )}
          </div>
        </div>

        <div className="min-h-[420px] overflow-hidden rounded-[4px] border border-zw-grey-200 lg:min-h-[560px]">
          <DealerMap
            dealers={dealers}
            selectedId={selectedId}
            onSelect={setSelectedId}
            userPosition={position}
            className="h-[420px] w-full lg:h-[560px]"
          />
        </div>
      </div>

      )}

      <p className="mt-3 text-xs text-zw-grey-500">{t.dealers.mapHint}</p>
    </div>
  );
}

/**
 * STOKTAKI BAYILER DUGMESI (urun sayfasi; Force sayfasinin Bayi Bul'u)
 *
 * Bayi bulucuyu pencerede acar: urunu (secenegi verilirse o secenegi)
 * guncel stokta tutan butun aktif bayiler. Dugme varsayilan olarak "Stoktaki
 * Bayileri Gor"dur; trigger verilirse onun cizdigi dugme kullanilir (Force
 * sayfasi). Pencere sayfanin en ustune tasinir: koyu ve kendi katmaninda
 * bir bolumde (Force) icinde kalsa ust menunun altinda kalir, yazilari o
 * bolumun rengini alirdi.
 */
export function WhereToBuyButton({
  product,
  /** Secili varyant; bayi listesi buna gore filtrelenir. */
  variantId,
  /** Secili varyantin kisa adi (orn. "Su Soğutmalı · 8 m"); listenin basliginda urun adinin yaninda */
  variantLabel,
  trigger,
}: {
  product: Product;
  variantId?: string;
  variantLabel?: string;
  trigger?: (open: () => void) => ReactNode;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);

  return (
    <>
      {trigger ? (
        trigger(() => setOpen(true))
      ) : (
        <Button variant="outline" size="lg" fullWidth onClick={() => setOpen(true)} leftIcon={<MapPin size={20} />}>
          {t.product.whereToBuy}
        </Button>
      )}
      {open &&
        createPortal(
          <div className="text-zw-ink">
            <Modal open onClose={() => setOpen(false)} title={t.dealers.title} size="full">
              <DealerFinder
                productId={product.id}
                productName={variantLabel ? `${product.name} (${variantLabel})` : product.name}
                variantId={variantId}
                compact
              />
            </Modal>
          </div>,
          document.body,
        )}
    </>
  );
}
