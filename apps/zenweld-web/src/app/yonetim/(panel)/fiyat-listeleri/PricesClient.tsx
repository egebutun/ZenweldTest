"use client";

import { useMemo, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { parsePrice, type InstallationPrice, type ServiceOperation } from "@zenweld/data";
import { useDatabase } from "@zenweld/store";
import { Alert, Badge, Button, Checkbox, FormRow, Input, Modal } from "@zenweld/ui";
import { AdminCard, AdminPageHeader } from "@/components/admin/AdminShell";
import { usePriceActions } from "@/lib/admin-prices";

/** Tutar: "₺750" ya da kurus varsa "₺1.250,50". */
const tl = (n: number) => {
  const digits = Number.isInteger(n) ? 0 : 2;
  return new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
};
/** Kutuya yazilan tutar: "1250,5". */
const field = (n: number | undefined) => (n === undefined ? "" : String(n).replace(".", ","));

/** Baslikli kutu. */
function Section({ title, actions, children }: { title: string; actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold">{title}</h2>
        {actions}
      </div>
      <AdminCard>{children}</AdminCard>
    </section>
  );
}

type OperationDraft = { stored?: ServiceOperation; name: string; customerPrice: string; servicePay: string; active: boolean };

/**
 * FIYAT LISTELERI (Panel › Teknik Servis; KARARLAR K-135, K-146, K-150)
 *
 * Iscilik islem basina (musteri fiyati ve servis hakedisi), kurulum modele
 * gore, yol ucreti tek bir km fiyati. Tutarlar TL, KDV dahil. Bugunku
 * degerler ornektir; fiyatlar servis is kaydinda (5. asama) kullanilir.
 */
export function PricesClient() {
  const db = useDatabase();
  const actions = usePriceActions();
  const prices = db.servicePrices;
  const machines = useMemo(() => db.products.filter((p) => p.section === "ekipmanlar").sort((a, b) => a.name.localeCompare(b.name, "tr")), [db.products]);

  const [draft, setDraft] = useState<OperationDraft | null>(null);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ place: string; tone: "success" | "danger"; text: string } | null>(null);
  const [install, setInstall] = useState<Record<string, { customerPrice: string; servicePay: string }>>({});
  const [km, setKm] = useState<string | null>(null);

  const say = (place: string, answer: { ok: boolean; error?: string }, text: string) =>
    setNotice(answer.ok ? { place, tone: "success", text } : { place, tone: "danger", text: answer.error ?? "Kaydedilemedi." });
  const noticeAt = (place: string) => notice?.place === place && <Alert tone={notice.tone}>{notice.text}</Alert>;

  const saveOperation = async () => {
    if (!draft) return;
    setDraftError(null);
    const answer = await actions.saveOperation(
      { name: draft.name, customerPrice: parsePrice(draft.customerPrice), servicePay: parsePrice(draft.servicePay), active: draft.active },
      draft.stored,
    );
    if (!answer.ok) return setDraftError(answer.error);
    say("islem", answer, `${draft.name.trim()} kaydedildi.`);
    setDraft(null);
  };
  const removeOperation = async (o: ServiceOperation) => {
    if (!window.confirm(`“${o.name}” işlemi fiyat listesinden silinsin mi?`)) return;
    say("islem", await actions.deleteOperation(o), `${o.name} silindi.`);
  };
  const saveInstall = async (productId: string, name: string, stored?: InstallationPrice) => {
    const typed = install[productId];
    if (!typed) return;
    const answer = await actions.saveInstallation({ productId, customerPrice: parsePrice(typed.customerPrice), servicePay: parsePrice(typed.servicePay) }, stored);
    say(`kurulum-${productId}`, answer, `${name} kurulum fiyatı kaydedildi.`);
    if (answer.ok)
      setInstall((all) => {
        const rest = { ...all };
        delete rest[productId];
        return rest;
      });
  };
  const saveKm = async () => {
    if (km === null) return;
    const answer = await actions.saveKm(parsePrice(km), prices.kmUpdatedAt);
    say("km", answer, "Km ücreti kaydedildi.");
    if (answer.ok) setKm(null);
  };

  return (
    <>
      <AdminPageHeader title="Fiyat Listeleri" description="İşçilik, kurulum ve yol ücreti · tutarlar TL, KDV dahil" />
      <div className="mb-6" data-ornek-uyarisi>
        <Alert tone="info">
          Bugünkü fiyatlar sistemi denemek için örnektir; Zenweld'in fiyatlarıyla değiştirin. Fiyatlar servisin iş kaydında ve hakedişinde kullanılacak.
        </Alert>
      </div>

      <Section
        title="İşçilik (işlem başına)"
        actions={
          <Button size="sm" onClick={() => setDraft({ name: "", customerPrice: "", servicePay: "", active: true })}>
            <Plus size={14} /> İşlem ekle
          </Button>
        }
      >
        <p className="mb-3 text-sm text-zw-grey-600">
          Her işlemin müşteriye yansıyan fiyatı (garanti dışı işte) ve servisin hakedişi. Pasif işlem yeni işte seçilemez.
        </p>
        <div className="mb-3">{noticeAt("islem")}</div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-zw-grey-600">
              <tr>
                <th className="py-2 pr-3">İşlem</th>
                <th className="py-2 pr-3 text-right">Müşteri fiyatı</th>
                <th className="py-2 pr-3 text-right">Servis hakedişi</th>
                <th className="py-2 pr-3">Durum</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-zw-grey-100">
              {prices.operations.map((o) => (
                <tr key={o.id} data-islem={o.name}>
                  <td className="py-2 pr-3 font-semibold">{o.name}</td>
                  <td className="py-2 pr-3 text-right">{tl(o.customerPrice)}</td>
                  <td className="py-2 pr-3 text-right">{tl(o.servicePay)}</td>
                  <td className="py-2 pr-3">{o.active ? <Badge tone="green">Aktif</Badge> : <Badge tone="grey">Pasif</Badge>}</td>
                  <td className="py-2 text-right">
                    <div className="inline-flex gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`${o.name} düzenle`}
                        onClick={() => setDraft({ stored: o, name: o.name, customerPrice: field(o.customerPrice), servicePay: field(o.servicePay), active: o.active })}
                      >
                        <Pencil size={14} /> Düzenle
                      </Button>
                      <Button size="sm" variant="ghost" aria-label={`${o.name} sil`} disabled={actions.pending} onClick={() => void removeOperation(o)}>
                        <Trash2 size={14} /> Sil
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {prices.operations.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-zw-grey-500">
                    Henüz işlem yok.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Section>

      <div className="mt-6">
        <Section title="Kurulum (modele göre)">
          <p className="mb-3 text-sm text-zw-grey-600">Makinenin kurulumunda müşteriye yansıyan fiyat ve servisin hakedişi. Fiyatı girilmemiş modelde “—” yazar.</p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-zw-grey-600">
                <tr>
                  <th className="py-2 pr-3">Model</th>
                  <th className="py-2 pr-3">Müşteri fiyatı (₺)</th>
                  <th className="py-2 pr-3">Servis hakedişi (₺)</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-zw-grey-100">
                {machines.map((p) => {
                  const stored = prices.installations.find((i) => i.productId === p.id);
                  const typed = install[p.id] ?? { customerPrice: field(stored?.customerPrice), servicePay: field(stored?.servicePay) };
                  const edit = (key: "customerPrice" | "servicePay", value: string) => setInstall((all) => ({ ...all, [p.id]: { ...typed, [key]: value } }));
                  return (
                    <tr key={p.id} data-kurulum={p.id}>
                      <td className="py-2 pr-3">
                        <div className="font-semibold">{p.name}</div>
                        {!stored && <div className="text-xs text-zw-grey-500">—</div>}
                        <div className="mt-1">{noticeAt(`kurulum-${p.id}`)}</div>
                      </td>
                      <td className="py-2 pr-3">
                        <Input aria-label={`${p.name} müşteri fiyatı`} inputMode="decimal" value={typed.customerPrice} onChange={(e) => edit("customerPrice", e.target.value)} />
                      </td>
                      <td className="py-2 pr-3">
                        <Input aria-label={`${p.name} servis hakedişi`} inputMode="decimal" value={typed.servicePay} onChange={(e) => edit("servicePay", e.target.value)} />
                      </td>
                      <td className="py-2 text-right">
                        <Button size="sm" variant="outline" disabled={actions.pending || !install[p.id]} onClick={() => void saveInstall(p.id, p.name, stored)}>
                          Kaydet
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Section>
      </div>

      <div className="mt-6">
        <Section title="Yol ücreti">
          <div className="max-w-md space-y-3" data-km-ucreti>
            <FormRow label="Km ücreti (₺/km)" hint="Km gidiş-dönüş sayılır; bütün servislerde aynıdır.">
              <Input inputMode="decimal" value={km ?? field(prices.kmPrice)} onChange={(e) => setKm(e.target.value)} />
            </FormRow>
            <p className="text-sm text-zw-grey-600">
              Yalnızca servis müşterinin adresine gittiğinde çıkar; müşteri makineyi servise getirirse çıkmaz. Garantili işte Zenweld öder. Km'yi sistem Google
              Haritalar ile hesaplayacak.
            </p>
            <Button size="sm" disabled={actions.pending || km === null} onClick={() => void saveKm()}>
              Kaydet
            </Button>
            {noticeAt("km")}
          </div>
        </Section>
      </div>

      <Modal open={Boolean(draft)} onClose={() => setDraft(null)} title={draft?.stored ? "İşlemi Düzenle" : "Yeni İşlem"} size="md">
        {draft && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void saveOperation();
            }}
            className="space-y-4"
          >
            {draftError && <Alert tone="danger">{draftError}</Alert>}
            <FormRow label="İşlem adı" required>
              <Input value={draft.name} maxLength={120} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            </FormRow>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormRow label="Müşteri fiyatı (₺)" required>
                <Input inputMode="decimal" value={draft.customerPrice} onChange={(e) => setDraft({ ...draft, customerPrice: e.target.value })} />
              </FormRow>
              <FormRow label="Servis hakedişi (₺)" required>
                <Input inputMode="decimal" value={draft.servicePay} onChange={(e) => setDraft({ ...draft, servicePay: e.target.value })} />
              </FormRow>
            </div>
            <Checkbox label="Aktif (yeni işte seçilebilir)" checked={draft.active} onChange={(e) => setDraft({ ...draft, active: e.target.checked })} />
            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="ghost" onClick={() => setDraft(null)}>
                Vazgeç
              </Button>
              <Button type="submit" disabled={actions.pending}>
                Kaydet
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
