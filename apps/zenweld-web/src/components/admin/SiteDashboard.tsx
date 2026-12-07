"use client";

import { useState } from "react";
import Link from "@/components/common/Link";
import { Badge } from "@zenweld/ui";
import { formatDate, formatPrice } from "@zenweld/utils";
import type { SiteSummary } from "@/lib/admin-stats";
import { QUOTE_STATUS_LABEL } from "@/lib/admin-csv";
import { AdminOrderStatus } from "./order-status";
import {
  ActionList,
  BarList,
  CardLink,
  ChartCard,
  DataTable,
  Kpi,
  KpiStrip,
  Legend,
  MiniStat,
  ShareBar,
  TimeChart,
  TimeTable,
  VIZ,
  formatMoneyCompact,
  formatNumber,
  formatPercent,
} from "./charts";

/**
 * PANEL ANA SAYFASI — ANA SITE SEKMESI (e-ticaret ve kurumsal site)
 *
 * Hesap lib/admin-stats.ts › siteDashboard'da (veritabani modunda
 * sunucuda); bu bilesen yalnizca sonucu cizer. Sira: ozet seridi → ciro
 * ve islem bekleyenler → satis kirilimlari → musteri → son kayitlar.
 */

const QUOTE_TONE = { new: "amber", reviewing: "grey", sent: "green", won: "green", lost: "outline" } as const;
const money = (n: number) => formatPrice(Math.round(n));
const pct = (n: number | null) => (n === null ? "—" : formatPercent(n));

export function SiteDashboard({ s }: { s: SiteSummary }) {
  // Hunide ilk asamanin sayisi: oranlar ona gore.
  const funnelTop = s.funnel.stages[0]?.count ?? 0;
  const { range, kpis } = s;
  const [productsBy, setProductsBy] = useState<"revenue" | "qty">("revenue");
  const products = productsBy === "revenue" ? s.topByRevenue : s.topByQty;
  const groupTotal = s.groups.reduce((a, g) => a + g.value, 0);
  const newIndividual = s.members.individual.reduce((a, b) => a + b, 0);
  const newBusiness = s.members.business.reduce((a, b) => a + b, 0);
  const p = s.pending;

  return (
    <div className="space-y-6">
      <KpiStrip columns={6}>
        <Kpi
          id="ciro"
          label="Ciro"
          value={formatMoneyCompact(kpis.revenue.value)}
          hint={`${money(kpis.revenue.value)}; iptaller hariç, KDV ve vade farkı dahil`}
          delta={{ value: kpis.revenue.value, prev: kpis.revenue.prev, format: formatMoneyCompact }}
          spark={kpis.revenue.spark}
        />
        <Kpi
          id="siparis"
          label="Sipariş"
          value={String(kpis.orders.value)}
          hint="İptal edilenler hariç"
          delta={{ value: kpis.orders.value, prev: kpis.orders.prev, format: String }}
          spark={kpis.orders.spark}
          href="/yonetim/siparisler"
        />
        <Kpi
          id="sepet"
          label="Ortalama sepet"
          value={kpis.basket.value === null ? "—" : formatMoneyCompact(kpis.basket.value)}
          hint="Ciro ÷ sipariş"
          delta={{ value: kpis.basket.value, prev: kpis.basket.prev, format: formatMoneyCompact }}
        />
        <Kpi
          id="iade"
          label="İade oranı"
          value={pct(kpis.returnRate.value)}
          hint={`Dönemde açılan iade talebi (${kpis.returnRate.count}) ÷ sipariş`}
          delta={{ value: kpis.returnRate.value, prev: kpis.returnRate.prev, mode: "points", better: "down", format: formatPercent }}
          href="/yonetim/iade-talepleri"
        />
        <Kpi
          id="uye"
          label="Yeni üye"
          value={String(kpis.members.value)}
          hint="Bireysel ve kurumsal; yöneticiler sayılmaz"
          delta={{ value: kpis.members.value, prev: kpis.members.prev, format: String }}
          spark={kpis.members.spark}
          href="/yonetim/uyeler"
        />
        <Kpi
          id="kazanma"
          label="Teklif kazanma oranı"
          value={pct(kpis.winRate.value)}
          hint={`Dönemde gelen ve sonuçlanan teklifler: ${kpis.winRate.won} kazanılan, ${kpis.winRate.lost} kapanan`}
          delta={{ value: kpis.winRate.value, prev: kpis.winRate.prev, mode: "points", format: formatPercent }}
          href="/yonetim/teklifler"
        />
      </KpiStrip>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <ChartCard id="ciro" className="lg:col-span-2" title="Ciro" subtitle={`${range.binName}, KDV dahil, iptaller hariç; gri çizgi önceki dönem`}>
          <Legend
            items={[
              { label: "Bu dönem", color: VIZ.s1, value: formatMoneyCompact(kpis.revenue.value) },
              { label: "Önceki dönem", color: VIZ.prev, value: formatMoneyCompact(kpis.revenue.prev), mark: "line" },
            ]}
          />
          <TimeChart
            label="Ciro, bu dönem ve önceki dönem"
            kind="columns"
            bins={range.bins}
            series={[{ key: "revenue", label: "bu dönem", color: VIZ.s1, values: s.revenue.cur }]}
            compare={{ label: "önceki dönem", values: s.revenue.prev }}
            format={money}
            axisFormat={formatMoneyCompact}
            extraTip={(i) => [{ value: String(s.revenue.orders[i]), label: "sipariş" }]}
          />
          <TimeTable
            bins={range.bins}
            columns={[
              { label: "Ciro", values: s.revenue.cur.map(money) },
              { label: "Sipariş", values: s.revenue.orders.map(String) },
              { label: "Önceki dönem", values: s.revenue.prev.map(money) },
            ]}
          />
        </ChartCard>

        <ChartCard id="bekleyenler" title="İşlem bekleyenler" subtitle="Şu anki durum; dönemden bağımsız">
          <ActionList
            items={[
              { key: "odeme", label: "Ödeme bekleyen sipariş", count: p.awaitingPayment, href: "/yonetim/siparisler?durum=awaiting_payment" },
              { key: "hazirlanacak", label: "Hazırlanacak sipariş", count: p.preparing, href: "/yonetim/siparisler?durum=preparing" },
              { key: "teklif", label: "Yeni teklif talebi", count: p.newQuotes, href: "/yonetim/teklifler?durum=new" },
              { key: "iade", label: "İade talebi", count: p.returns, href: "/yonetim/iade-talepleri" },
              { key: "yorum", label: "Onay bekleyen yorum", count: p.reviews, href: "/yonetim/yorumlar?bekleyen=1" },
              { key: "mesaj", label: "Yeni mesaj", count: p.messages, href: "/yonetim/mesajlar" },
              { key: "bayilik", label: "Yeni bayilik başvurusu", count: p.applications, href: "/yonetim/bayilik-basvurulari" },
              { key: "stok", label: "Online stoğu olmayan ürün", count: p.noOnlineStock, href: "/yonetim/stok?sekme=urun" },
            ]}
          />
          {s.noOnlineStock.length > 0 && (
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer text-xs font-semibold text-zw-grey-600 hover:text-zw-ink">Online stoğu olmayan ürünler</summary>
              <p className="mt-2 text-xs text-zw-grey-500">Bu ürünlerin sayfasında &quot;online satıcı&quot; bölümü boş görünür.</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {s.noOnlineStock.map((x) => (
                  <Link
                    key={x.id}
                    href={`/yonetim/stok?sekme=urun&urun=${x.id}`}
                    className="rounded-[3px] border border-zw-grey-300 px-2 py-0.5 text-xs font-semibold hover:border-zw-ink"
                  >
                    {x.name}
                  </Link>
                ))}
              </div>
            </details>
          )}
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <ChartCard
          id="en-cok-satan"
          className="lg:col-span-2"
          title="En çok satan ürünler"
          subtitle={productsBy === "revenue" ? "Ciroya göre ilk 8" : "Adede göre ilk 8"}
          action={
            <div role="radiogroup" aria-label="Sıralama" className="inline-flex rounded-[4px] border border-zw-grey-300 p-0.5 text-xs">
              {(["revenue", "qty"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  aria-checked={productsBy === k}
                  onClick={() => setProductsBy(k)}
                  className={`rounded-[3px] px-2.5 py-1 font-semibold ${productsBy === k ? "bg-zw-ink text-white" : "text-zw-grey-600 hover:text-zw-ink"}`}
                >
                  {k === "revenue" ? "Ciro" : "Adet"}
                </button>
              ))}
            </div>
          }
        >
          <BarList
            rows={products.map((x) => ({
              key: x.id,
              label: x.name,
              value: productsBy === "revenue" ? x.revenue : x.qty,
              display: productsBy === "revenue" ? formatMoneyCompact(x.revenue) : `${x.qty} adet`,
              detail: productsBy === "revenue" ? `${x.qty} adet` : formatMoneyCompact(x.revenue),
            }))}
          />
        </ChartCard>
        <ChartCard id="urun-grubu" title="Ürün grubuna göre ciro" subtitle="Satılan ürünlerin tutarı (KDV dahil, kargo ve vade farkı hariç)">
          <BarList
            rows={s.groups.map((g) => ({
              key: g.name,
              label: g.name,
              value: g.value,
              display: formatMoneyCompact(g.value),
              detail: groupTotal ? formatPercent(g.value / groupTotal) : undefined,
            }))}
          />
        </ChartCard>

      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <ChartCard id="odeme" title="Ödeme yöntemi" subtitle="Siparişlerin ödeme şekli">
          <ShareBar
            parts={s.payment.parts.map((x, i) => ({
              key: x.key,
              label: x.label,
              value: x.count,
              // Odeme parcasi uc tane (tek cekim, taksitli, havale; admin-stats).
              color: [VIZ.s1, VIZ.s2, VIZ.s3][i] ?? VIZ.s3,
              detail: `${x.count} sipariş, ${formatMoneyCompact(x.revenue)}`,
            }))}
          />
          {s.payment.installments.length > 0 && (
            <div className="mt-5 border-t border-zw-grey-100 pt-4">
              <div className="mb-2 text-xs text-zw-grey-500">Taksit sayısı</div>
              <div className="flex flex-wrap gap-2">
                {s.payment.installments.map((x) => (
                  <span key={x.n} className="rounded-[4px] border border-zw-grey-200 px-2.5 py-1 text-xs text-zw-grey-600">
                    {x.n} taksit: <strong className="text-zw-ink">{x.count}</strong>
                  </span>
                ))}
              </div>
            </div>
          )}
        </ChartCard>

        <ChartCard id="kupon" title="Kupon kullanımı" action={<CardLink href="/yonetim/kuponlar">Kuponlar</CardLink>}>
          <div className="grid grid-cols-3 gap-3">
            <MiniStat id="kuponlu" label="Kuponlu sipariş" value={String(s.coupons.orders)} />
            <MiniStat id="kupon-payi" label="Payı" hint="Kuponlu siparişlerin dönemdeki siparişlere oranı" value={pct(s.coupons.share)} />
            <MiniStat id="indirim" label="Toplam indirim" value={formatMoneyCompact(s.coupons.discount)} hint={money(s.coupons.discount)} />
          </div>
          <div className="mt-5 border-t border-zw-grey-100 pt-4">
            <BarList
              empty="Bu dönemde kuponla sipariş verilmedi."
              rows={s.coupons.top.map((c) => ({
                key: c.code,
                label: c.code,
                value: c.count,
                display: `${c.count} sipariş`,
                detail: formatMoneyCompact(c.discount),
              }))}
            />
          </div>
        </ChartCard>

        <ChartCard id="teklif-hunisi" title="Teklif hunisi" subtitle="Dönemde gelen tekliflerin bugünkü aşaması">
          <BarList
            rows={s.funnel.stages.map((st) => ({
              key: st.label,
              label: st.label,
              value: st.count,
              display: String(st.count),
              detail: funnelTop ? formatPercent(st.count / funnelTop) : undefined,
            }))}
          />
          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-zw-grey-100 pt-4">
            <MiniStat id="kazanma" label="Kazanma oranı" value={pct(s.funnel.winRate)} hint="Kazanılan ÷ (kazanılan + kapanan)" />
            <MiniStat id="acik-teklif" label="Yanıt bekleyen teklif" value={String(s.funnel.open)} hint="Teklif gönderildi, sonuçlanmadı" />
          </div>
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <ChartCard id="yeni-uyeler" className="lg:col-span-2" title="Yeni üyeler" subtitle={`${range.binName} yeni üye kaydı`}>
          <Legend
            items={[
              { label: "Bireysel", color: VIZ.s1, value: String(newIndividual) },
              { label: "Kurumsal", color: VIZ.s2, value: String(newBusiness) },
            ]}
          />
          <TimeChart
            label="Yeni üyeler, bireysel ve kurumsal"
            kind="columns"
            bins={range.bins}
            height={200}
            integer
            series={[
              { key: "individual", label: "bireysel", color: VIZ.s1, values: s.members.individual },
              { key: "business", label: "kurumsal", color: VIZ.s2, values: s.members.business },
            ]}
            format={String}
          />
          <TimeTable
            bins={range.bins}
            columns={[
              { label: "Bireysel", values: s.members.individual.map(String) },
              { label: "Kurumsal", values: s.members.business.map(String) },
            ]}
          />
        </ChartCard>

        <ChartCard id="musteriler" title="Müşteriler" action={<CardLink href="/yonetim/uyeler">Üyeler</CardLink>}>
          <div className="grid grid-cols-3 gap-3">
            <MiniStat id="toplam-uye" label="Toplam üye" value={formatNumber(s.members.total)} />
            <MiniStat id="alici" label="Sipariş veren" value={String(s.repeat.buyers)} hint="Dönemde sipariş veren üye" />
            <MiniStat id="tekrar" label="Tekrar alan" value={pct(s.repeat.rate)} hint="Sipariş verenlerden toplamda birden çok siparişi olanlar" />
          </div>
          <div className="mt-5 border-t border-zw-grey-100 pt-4">
            <div className="mb-3 text-xs text-zw-grey-500">İllere göre sipariş (teslimat adresi)</div>
            <BarList
              id="iller"
              rows={s.cities.map((c) => ({
                key: c.name,
                label: c.name,
                value: c.orders,
                display: String(c.orders),
                detail: formatMoneyCompact(c.revenue),
              }))}
            />
          </div>
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard id="son-siparisler" title="Son siparişler" action={<CardLink href="/yonetim/siparisler">Tümü ({s.totals.orders})</CardLink>}>
          <DataTable
            id="son-siparisler"
            rows={s.recentOrders}
            rowKey={(o) => o.code}
            empty="Henüz sipariş yok."
            columns={[
              {
                key: "code",
                label: "Sipariş",
                render: (o) => (
                  <Link href={`/yonetim/siparisler/${o.id}`} className="whitespace-nowrap font-semibold hover:text-zw-red-600">
                    {o.code}
                  </Link>
                ),
              },
              { key: "customer", label: "Müşteri", render: (o) => <span className="block max-w-44 truncate text-zw-grey-600">{o.customerName}</span>, wide: true },
              { key: "status", label: "Durum", render: (o) => <AdminOrderStatus status={o.status} /> },
              { key: "total", label: "Tutar", align: "right", render: (o) => <span className="whitespace-nowrap font-semibold">{money(o.total)}</span> },
            ]}
          />
        </ChartCard>

        <ChartCard id="son-teklifler" title="Son teklif talepleri" action={<CardLink href="/yonetim/teklifler">Tümü ({s.totals.quotes})</CardLink>}>
          <DataTable
            id="son-teklifler"
            rows={s.recentQuotes}
            rowKey={(q) => q.code}
            empty="Henüz teklif yok."
            columns={[
              { key: "code", label: "Teklif", render: (q) => <span className="whitespace-nowrap font-semibold">{q.code}</span> },
              { key: "name", label: "Firma / kişi", render: (q) => <span className="block max-w-44 truncate text-zw-grey-600">{q.name}</span>, wide: true },
              { key: "status", label: "Durum", render: (q) => <Badge tone={QUOTE_TONE[q.status]}>{QUOTE_STATUS_LABEL[q.status]}</Badge> },
              { key: "date", label: "Tarih", align: "right", render: (q) => <span className="whitespace-nowrap text-zw-grey-500">{formatDate(q.createdAt)}</span> },
            ]}
          />
        </ChartCard>
      </div>

      <section data-pano-karti="katalog" aria-label="Katalog ve içerik" className="rounded-[4px] border border-zw-grey-200 bg-white">
        <h2 className="border-b border-zw-grey-100 px-5 py-3 font-display text-lg font-semibold">Katalog ve içerik</h2>
        <div className="grid grid-cols-2 divide-zw-grey-100 sm:grid-cols-4 sm:divide-x">
          {[
            { href: "/yonetim/urunler", label: "Aktif ürün", value: s.catalog.products },
            { href: "/yonetim/saticilar", label: "Online satıcı", value: s.catalog.retailers },
            { href: "/yonetim/etkinlikler", label: "Etkinlik", value: s.catalog.events, note: s.catalog.upcomingEvents ? `${s.catalog.upcomingEvents} yaklaşan` : "yaklaşan yok" },
            { href: "/yonetim/haberler", label: "Yayındaki haber", value: s.catalog.news },
          ].map((c) => (
            <Link key={c.href} href={c.href} data-katalog={c.href} className="block px-5 py-3 hover:bg-zw-grey-50">
              <div className="text-xs text-zw-grey-500">{c.label}</div>
              <div className="flex items-baseline gap-2">
                <span className="font-display text-2xl font-bold" data-deger>
                  {c.value}
                </span>
                {c.note && <span className="text-xs text-zw-grey-500">{c.note}</span>}
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
