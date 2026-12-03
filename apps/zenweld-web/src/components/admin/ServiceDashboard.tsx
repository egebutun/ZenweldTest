"use client";

import { REASON_WARRANTY_LABELS, type ReasonWarrantyEffect } from "@zenweld/data";
import { Badge } from "@zenweld/ui";
import { formatPrice } from "@zenweld/utils";
import type { ServiceSummary } from "@/lib/service-stats";
import {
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
  formatDuration,
  formatMoneyCompact,
  formatNumber,
  formatPercent,
} from "./charts";

/**
 * PANEL ANA SAYFASI — TEKNIK SERVIS SEKMESI (7. asama; KARARLAR K-135, K-157)
 *
 * Hesap lib/service-stats.ts › serviceDashboard'da (veritabani modunda
 * sunucuda); bu bilesen yalnizca sonucu cizer. Sira: ozet seridi → gelen
 * ve tamamlanan, acik isler → servis noktalari → parca degisimleri →
 * teknisyenler, modeller → ucret onayi, garanti, talep nedenleri.
 */

const EFFECT_TONE: Record<ReasonWarrantyEffect, "green" | "amber" | "red"> = { covered: "green", "not-covered": "amber", voids: "red" };
const money = (n: number) => formatPrice(Math.round(n));
const pct = (n: number | null) => (n === null ? "—" : formatPercent(n));
const duration = (n: number | null) => (n === null ? "—" : formatDuration(n));
const LIST = "/yonetim/servis-talepleri";

function Effect({ effect }: { effect: ReasonWarrantyEffect }) {
  return <Badge tone={EFFECT_TONE[effect]}>{REASON_WARRANTY_LABELS[effect]}</Badge>;
}

export function ServiceDashboard({ s }: { s: ServiceSummary }) {
  const { range, kpis } = s;
  const incomingTotal = s.flow.incoming.reduce((a, b) => a + b, 0);
  const doneTotal = s.flow.done.reduce((a, b) => a + b, 0);
  const openTotal = s.pipeline.reduce((a, b) => a + b.count, 0);

  return (
    <div className="space-y-6">
      <KpiStrip columns={4}>
        <Kpi
          id="gelen-talep"
          label="Gelen talep"
          value={String(kpis.incoming.value)}
          hint="Dönemde açılan servis talepleri (site formu ve servisin açtığı kayıtlar)"
          delta={{ value: kpis.incoming.value, prev: kpis.incoming.prev, better: "none", format: String }}
          spark={kpis.incoming.spark}
          href={LIST}
        />
        <Kpi id="acik-is" label="Açık iş" value={String(kpis.open)} hint="Tamamlanmamış ve iptal edilmemiş talepler" now="Şu an" href={LIST} />
        <Kpi
          id="yanitsiz"
          label="24 saattir yanıtsız"
          value={String(kpis.unanswered)}
          hint="Servise atanalı 24 saati geçen, servisin üstlenmediği ya da reddetmediği talepler"
          now={kpis.unanswered ? "Şu an; servisin yanıtı bekleniyor" : "Şu an"}
          alert={kpis.unanswered > 0}
          href={LIST}
        />
        <Kpi
          id="ustlenme"
          label="Ortalama üstlenme süresi"
          value={duration(kpis.toAccept.value)}
          hint="Talepten servisin üstlenmesine; dönemde üstlenilen talepler (servisin kendi açtığı kayıtlar hariç)"
          delta={{ value: kpis.toAccept.value, prev: kpis.toAccept.prev, better: "down", format: formatDuration }}
        />
        <Kpi
          id="tamir"
          label="Ortalama tamir süresi"
          value={duration(kpis.toFinish.value)}
          hint="Üstlenmeden tamamlanmaya; dönemde tamamlanan işler"
          delta={{ value: kpis.toFinish.value, prev: kpis.toFinish.prev, better: "down", format: formatDuration }}
        />
        <Kpi
          id="garantili"
          label="Garantili iş oranı"
          value={pct(kpis.warrantyShare.value)}
          hint="Dönemde tamamlanan, garanti kararı verilmiş işlerde garantili olanların payı"
          delta={{ value: kpis.warrantyShare.value, prev: kpis.warrantyShare.prev, mode: "points", better: "none", format: formatPercent }}
        />
        <Kpi
          id="hakedis"
          label="Zenweld hakediş"
          value={formatMoneyCompact(kpis.zenweldPays.value)}
          hint={`${money(kpis.zenweldPays.value)}; garantili işlerde servise ödenecek (parça bedeli + işçilik, kurulum, yol hakedişi), dönemde tamamlanan işler`}
          delta={{ value: kpis.zenweldPays.value, prev: kpis.zenweldPays.prev, better: "none", format: formatMoneyCompact }}
          spark={kpis.zenweldPays.spark}
        />
        <Kpi
          id="musteri-tutari"
          label="Müşteriden alınacak"
          value={formatMoneyCompact(kpis.customerPays.value)}
          hint={`${money(kpis.customerPays.value)}; garanti dışı işlerde müşterinin onayladığı tutar, dönemde tamamlanan işler`}
          delta={{ value: kpis.customerPays.value, prev: kpis.customerPays.prev, better: "none", format: formatMoneyCompact }}
          spark={kpis.customerPays.spark}
        />
      </KpiStrip>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <ChartCard id="gelen-tamamlanan" className="lg:col-span-2" title="Gelen ve tamamlanan talepler" subtitle={`${range.binName} talep sayısı`}>
          <Legend
            items={[
              { label: "Gelen", color: VIZ.s1, value: String(incomingTotal), mark: "line" },
              { label: "Tamamlanan", color: VIZ.s2, value: String(doneTotal), mark: "line" },
            ]}
          />
          <TimeChart
            label="Gelen ve tamamlanan servis talepleri"
            kind="lines"
            bins={range.bins}
            height={220}
            integer
            series={[
              { key: "incoming", label: "gelen", color: VIZ.s1, values: s.flow.incoming },
              { key: "done", label: "tamamlanan", color: VIZ.s2, values: s.flow.done },
            ]}
            format={String}
          />
          <TimeTable
            bins={range.bins}
            columns={[
              { label: "Gelen", values: s.flow.incoming.map(String) },
              { label: "Tamamlanan", values: s.flow.done.map(String) },
            ]}
          />
          <div className="mt-5 grid grid-cols-3 gap-3 border-t border-zw-grey-100 pt-4">
            <MiniStat id="kapanan-tamamlandi" label="Tamamlandı" value={String(s.flow.closed.done)} hint="Dönemde kapanan işler" />
            <MiniStat
              id="kapanan-onarilmadan"
              label="Onarılmadan kapandı"
              value={String(s.flow.closed.unrepaired)}
              hint="Müşteri ücreti reddetti, makine onarılmadan iade edildi (iptal sayılır, ayrı gösterilir)"
            />
            <MiniStat id="kapanan-iptal" label="İptal" value={String(s.flow.closed.cancelled)} hint="Diğer iptaller" />
          </div>
        </ChartCard>

        <ChartCard id="acik-isler" title="Açık işler" subtitle={`Şu an ${openTotal} iş; akış sırasıyla`} action={<CardLink href={LIST}>Servis Kayıtları</CardLink>}>
          <BarList
            id="acik-isler"
            empty="Açık iş yok."
            rows={s.pipeline.map((st) => ({
              key: st.status,
              label: st.label,
              value: st.count,
              display: String(st.count),
              emphasis: st.count > 0,
            }))}
          />
          {kpis.unanswered > 0 && (
            <p className="mt-4 rounded-zw bg-zw-warning-50 px-3 py-2 text-xs text-zw-warning-800">
              {kpis.unanswered} talep 24 saattir servisin yanıtını bekliyor.
            </p>
          )}
        </ChartCard>
      </div>

      <ChartCard
        id="servis-noktalari"
        title="Servis noktaları"
        subtitle="Atama ve yanıtlar dönemde; tamamlanan iş, tamir süresi ve hakediş dönemde tamamlanan işlerden; açık iş şu an"
      >
        <DataTable
          id="servis-noktalari"
          rows={s.points}
          rowKey={(p) => p.id}
          empty="Bu dönemde servis noktalarına iş düşmedi."
          columns={[
            {
              key: "name",
              label: "Servis noktası",
              render: (p) => (
                <span className="block max-w-56 truncate font-semibold" title={p.name}>
                  {p.name}
                </span>
              ),
            },
            { key: "assigned", label: "Atanan", align: "right", render: (p) => p.assigned },
            {
              key: "accept",
              label: "Üstlenme oranı",
              align: "right",
              render: (p) => (
                <span title={`${p.accepted} üstlendi, ${p.rejected} reddetti`}>
                  {pct(p.acceptRate)}
                  {p.rejected > 0 && <span className="ml-1 text-xs text-zw-grey-500">({p.rejected} ret)</span>}
                </span>
              ),
            },
            { key: "response", label: "Ort. yanıt", align: "right", render: (p) => duration(p.avgResponse), wide: true },
            { key: "done", label: "Tamamlanan", align: "right", render: (p) => p.done },
            { key: "finish", label: "Ort. tamir", align: "right", render: (p) => duration(p.avgFinish), wide: true },
            {
              key: "open",
              label: "Açık",
              align: "right",
              render: (p) => (
                <span>
                  {p.open}
                  {p.unanswered > 0 && <span className="ml-1 text-xs font-semibold text-zw-warning-700">({p.unanswered} yanıtsız)</span>}
                </span>
              ),
            },
            { key: "pay", label: "Hakediş", align: "right", render: (p) => <span className="font-semibold">{formatMoneyCompact(p.zenweldPays)}</span> },
          ]}
        />
      </ChartCard>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <ChartCard
          id="parca-degisimleri"
          className="lg:col-span-2"
          title="Parça değişimleri"
          subtitle={`Dönemde tamamlanan ${s.parts.jobs} işte; aynı işte aynı parça bir kez sayılır, iptal ve onarılmadan kapanan işler sayılmaz`}
          action={<CardLink href="/yonetim/yedek-parcalar">Yedek Parçalar</CardLink>}
        >
          <DataTable
            id="parca-degisimleri"
            rows={s.parts.rows}
            rowKey={(r) => `${r.productId}|${r.code}|${r.reason}`}
            limit={10}
            empty="Bu dönemde tamamlanan işlerde parça değişmedi."
            columns={[
              {
                key: "model",
                label: "Model",
                render: (r) => (
                  <span className="block max-w-48 truncate" title={r.model}>
                    {r.model}
                  </span>
                ),
              },
              {
                key: "part",
                label: "Parça",
                render: (r) => (
                  <span className="block max-w-40 truncate" title={`${r.code} ${r.name}`}>
                    <span className="text-xs text-zw-grey-500">{r.code}</span> {r.name}
                  </span>
                ),
              },
              {
                key: "reason",
                label: "Neden",
                render: (r) => (
                  <span className="block max-w-52 truncate text-zw-grey-600" title={r.reasonLabel}>
                    {r.reasonLabel}
                  </span>
                ),
                wide: true,
              },
              { key: "effect", label: "Garantiye etkisi", render: (r) => <span className="whitespace-nowrap"><Effect effect={r.effect} /></span>, wide: true },
              { key: "jobs", label: "İş", align: "right", render: (r) => <span className="font-semibold">{r.jobs}</span> },
            ]}
          />
        </ChartCard>

        <div className="space-y-6">
          <ChartCard id="en-cok-degisen" title="En çok değişen parçalar" subtitle="Bütün modellerde, iş sayısı">
            <BarList
              id="en-cok-degisen"
              empty="Bu dönemde parça değişmedi."
              rows={s.parts.top.map((p) => ({
                key: p.code,
                label: `${p.code} ${p.name}`,
                value: p.jobs,
                display: `${p.jobs} iş`,
                detail: `${p.models} model`,
              }))}
            />
          </ChartCard>
          <ChartCard id="degisim-nedenleri" title="Değişim nedenleri" subtitle="İş sayısı">
            <BarList
              id="degisim-nedenleri"
              empty="Bu dönemde parça değişmedi."
              rows={s.parts.reasons.map((r) => ({
                key: r.reason,
                label: r.label,
                value: r.jobs,
                display: String(r.jobs),
                badge: r.effect === "covered" ? undefined : <Effect effect={r.effect} />,
              }))}
            />
          </ChartCard>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ChartCard id="teknisyenler" title="Teknisyenler" subtitle="Dönemde tamamlanan işler ve girilen işçilik süresi">
          <DataTable
            id="teknisyenler"
            rows={s.technicians}
            rowKey={(t) => `${t.point}|${t.name}`}
            limit={8}
            empty="Bu dönemde teknisyeni seçilmiş tamamlanan iş yok."
            columns={[
              {
                key: "name",
                label: "Teknisyen",
                render: (t) => (
                  <span className="block max-w-52">
                    <span className="block truncate font-semibold">{t.name}</span>
                    <span className="block truncate text-xs text-zw-grey-500">{t.point}</span>
                  </span>
                ),
              },
              { key: "jobs", label: "İş", align: "right", render: (t) => t.jobs },
              { key: "total", label: "Toplam işçilik", align: "right", render: (t) => formatDuration(t.minutes) },
              { key: "avg", label: "İş başına", align: "right", render: (t) => duration(t.avgMinutes) },
            ]}
          />
        </ChartCard>

        <ChartCard id="modeller" title="Modele göre arıza" subtitle="Dönemde açılan onarım talepleri; satılan makine sayısı seri numarası kayıtlarından">
          <DataTable
            id="modeller"
            rows={s.models}
            rowKey={(m) => m.productId}
            empty="Bu dönemde servis talebi yok."
            columns={[
              {
                key: "name",
                label: "Model",
                render: (m) => (
                  <span className="block max-w-52 truncate" title={m.name}>
                    {m.name}
                  </span>
                ),
              },
              { key: "repairs", label: "Onarım", align: "right", render: (m) => <span className="font-semibold">{m.repairs}</span> },
              { key: "requests", label: "Tüm talepler", align: "right", render: (m) => m.requests, wide: true },
              { key: "sold", label: "Satılan", align: "right", render: (m) => formatNumber(m.sold) },
              {
                key: "per100",
                label: "100 makinede",
                align: "right",
                render: (m) => (m.per100 === null ? <span className="text-zw-grey-400" title="Seri numarası kaydı yok">—</span> : formatNumber(m.per100)),
              },
            ]}
          />
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <ChartCard id="ucret-onayi" title="Ücret onayı" subtitle="Garanti dışı işlerde müşteriye dönemde gönderilen listeler">
          <ShareBar
            empty="Bu dönemde müşteriye liste gönderilmedi."
            parts={[
              { key: "approved", label: "Onaylandı", value: s.approval.approved, color: VIZ.s1, detail: `${s.approval.approved} liste` },
              { key: "rejected", label: "Reddedildi", value: s.approval.rejected, color: VIZ.s2, detail: `${s.approval.rejected} liste` },
              { key: "waiting", label: "Bekliyor", value: s.approval.waiting, color: VIZ.muted, detail: `${s.approval.waiting} liste` },
            ]}
          />
          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-zw-grey-100 pt-4">
            <MiniStat id="gonderilen" label="Gönderilen liste" value={String(s.approval.sent)} />
            <MiniStat id="onay-suresi" label="Ortalama karar süresi" value={duration(s.approval.avgDecision)} hint="Listenin gönderilmesinden müşterinin kararına" />
            <MiniStat id="onaylanan-tutar" label="Onaylanan tutar" value={formatMoneyCompact(s.approval.approvedTotal)} hint={money(s.approval.approvedTotal)} />
            <MiniStat id="onarilmadan" label="Onarılmadan kapanan" value={String(s.approval.unrepaired)} />
          </div>
        </ChartCard>

        <ChartCard id="garanti" title="Garanti kayıtları" action={<CardLink href="/yonetim/fatura-kontrol">Fatura Kontrol</CardLink>}>
          <div className="grid grid-cols-2 gap-x-3 gap-y-4">
            <MiniStat id="garanti-yeni" label="Yeni kayıt" value={String(s.warranty.registered.value)} hint="Dönemde yapılan garanti kayıtları" />
            <MiniStat id="garanti-bekleyen" label="Fatura Kontrol bekleyen" value={String(s.warranty.pending)} hint="Şu an; incelenmemiş kayıtlar" />
            <MiniStat id="garanti-onay" label="Onaylanan" value={String(s.warranty.approved)} hint="Dönemde Fatura Kontrol'de onaylanan" />
            <MiniStat id="garanti-ret" label="Reddedilen" value={String(s.warranty.rejected)} hint="Dönemde Fatura Kontrol'de reddedilen" />
          </div>
          {s.warranty.invoiceRequested > 0 && (
            <p className="mt-4 text-xs text-zw-grey-500">Müşteriden yeni fatura beklenen: {s.warranty.invoiceRequested}</p>
          )}
          <div className="mt-5 border-t border-zw-grey-100 pt-4">
            <TimeChart
              label="Yeni garanti kayıtları"
              kind="columns"
              bins={range.bins}
              height={120}
              integer
              series={[{ key: "registered", label: "yeni kayıt", color: VIZ.s1, values: s.warranty.registered.spark }]}
              format={String}
            />
          </div>
        </ChartCard>

        <ChartCard id="talep-nedenleri" title="Talep nedenleri ve iller" subtitle="Dönemde açılan talepler; bir talepte birden çok neden olabilir">
          <BarList
            id="talep-nedenleri"
            rows={s.reasons.map((r) => ({ key: r.reason, label: r.label, value: r.count, display: String(r.count) }))}
          />
          <div className="mt-5 border-t border-zw-grey-100 pt-4">
            <div className="mb-3 text-xs text-zw-grey-500">İllere göre talep</div>
            <BarList id="talep-illeri" rows={s.cities.map((c) => ({ key: c.name, label: c.name, value: c.count, display: String(c.count) }))} />
          </div>
        </ChartCard>
      </div>
    </div>
  );
}
