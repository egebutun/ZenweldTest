"use client";

import { useMemo, useRef, useState } from "react";
import { Pencil, Plus, RefreshCw, Trash2, Upload } from "lucide-react";
import {
  SERIAL_BUYER_LABELS,
  SERIAL_SOURCE_LABELS,
  serialProductLock,
  type MachineSerial,
  type SerialBuyerKind,
  type SerialForm,
} from "@zenweld/data";
import type { SerialListPage } from "@zenweld/db";
import { useDatabase } from "@zenweld/store";
import { Alert, Badge, Button, FormRow, Input, Modal, Select } from "@zenweld/ui";
import { formatDate, formatDateTime } from "@zenweld/utils";
import { AdminPageHeader } from "@/components/admin/AdminShell";
import { ListPager, ListSearch, useListQuery } from "@/components/admin/ListControls";
import { serialListFilter, serialListPage } from "@/lib/admin-lists";
import { useServiceAdminActions, type PanelAnswer } from "@/lib/admin-service";

const EMPTY: SerialForm = { serialNumber: "", buyerKind: "dealer" };

const KIND_TONE: Record<SerialBuyerKind, "grey" | "green" | "amber"> = { dealer: "grey", customer: "green", unknown: "amber" };

const formOf = (m: MachineSerial): SerialForm => ({
  serialNumber: m.serialNumber,
  productId: m.productId,
  soldAt: m.soldAt,
  sapDocNo: m.sapDocNo,
  buyerName: m.buyerName,
  buyerTaxNumber: m.buyerTaxNumber,
  buyerKind: m.buyerKind,
  dealerId: m.dealerId,
  orderCode: m.orderCode,
});

/**
 * TEKNIK SERVIS › SERI NUMARALARI (KARARLAR K-132)
 *
 * Satilmis makinelerin seri numarasi, Zenweld'den cikis tarihi ve alicisi.
 * Kayitlar SAP satis kayitlarindan okunur (veritabani modunda zamanlanmis
 * is; SAP baglanana kadar deneme dosyasi); panelden dosyayla ya da elle de
 * eklenir. Urunu ya da alicisi belli olmayan kayit "Eşleşmeyen"dir: yonetici
 * urunu ve alici turunu burada belirler.
 *
 * SAP'tan gelen kayitta yalnizca urun eslesmesi ve alici turu degisir
 * (kodu sitede bir urunle eslesen kayitta urun de koddan gelir, degismez);
 * panelden eklenen kayit tamamen duzenlenir ve silinir. Sayfa basina 50
 * kayit; arama, durum ve sayfa adreste durur.
 */
export function SerialsClient({ page }: { page?: SerialListPage }) {
  const db = useDatabase();
  const actions = useServiceAdminActions();
  const list = useListQuery();
  const filter = serialListFilter(list.get);
  const data = page ?? serialListPage(db.machineSerials, filter);
  const products = useMemo(() => new Map(db.products.map((p) => [p.id, p])), [db.products]);
  const dealers = useMemo(() => new Map(db.dealers.map((d) => [d.id, d])), [db.dealers]);
  // Seri numarasi Ekipmanlar bolumundeki urunler icindir.
  const machines = useMemo(
    () => db.products.filter((p) => p.section === "ekipmanlar").sort((a, b) => a.name.localeCompare(b.name, "tr")),
    [db.products],
  );
  const dealerOptions = useMemo(() => [...db.dealers].sort((a, b) => a.name.localeCompare(b.name, "tr")), [db.dealers]);

  const [editing, setEditing] = useState<{ stored?: MachineSerial; form: SerialForm } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "success" | "danger"; text: string } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const run = async (work: Promise<PanelAnswer>) => {
    const answer = await work;
    setNotice(answer.ok ? null : { tone: "danger", text: answer.error });
  };

  const upload = async (file: File) => {
    setNotice(null);
    const answer = await actions.importSerials(await file.text(), file.name);
    setNotice(
      answer.ok
        ? { tone: "success", text: `Dosya okundu: ${answer.added ?? 0} yeni, ${answer.updated ?? 0} güncellendi, ${answer.unchanged ?? 0} değişmedi.` }
        : { tone: "danger", text: answer.error },
    );
  };

  const rematch = async () => {
    setNotice(null);
    const answer = await actions.rematchSerials();
    setNotice(
      answer.ok
        ? { tone: "success", text: answer.updated ? `${answer.updated} kaydın eşleşmesi tamamlandı.` : "Tamamlanacak yeni eşleşme yok." }
        : { tone: "danger", text: answer.error },
    );
  };

  const save = async () => {
    if (!editing) return;
    setError(null);
    const answer = await actions.saveSerial(editing.form, editing.stored);
    if (!answer.ok) return setError(answer.error);
    setEditing(null);
  };

  const form = editing?.form;
  const fromSap = editing?.stored?.source === "sap";
  // Kodu sitede bir urunle eslesen SAP kaydinda urun koddan gelir.
  const productLocked = Boolean(serialProductLock(editing?.stored, db.products));
  const setForm = (patch: Partial<SerialForm>) => editing && setEditing({ ...editing, form: { ...editing.form, ...patch } });
  const lastRead = data.lastRead;

  return (
    <>
      <AdminPageHeader
        title="Seri Numaraları"
        description={`${data.all} seri numarası · ${data.unmatched} eşleşmeyen`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInput}
              type="file"
              accept=".csv,.txt,text/csv"
              className="hidden"
              aria-label="Seri numarası dosyası"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void upload(file);
              }}
            />
            <Button variant="outline" size="sm" leftIcon={<RefreshCw size={15} />} disabled={actions.pending} onClick={() => void rematch()}>
              Eşleşmeleri yenile
            </Button>
            <Button variant="outline" size="sm" leftIcon={<Upload size={15} />} disabled={actions.pending} onClick={() => fileInput.current?.click()}>
              Dosya yükle
            </Button>
            <Button
              leftIcon={<Plus size={16} />}
              onClick={() => {
                setError(null);
                setEditing({ form: { ...EMPTY } });
              }}
            >
              Seri no ekle
            </Button>
          </div>
        }
      />

      <p className="mb-4 text-sm text-zw-grey-600">
        Kayıtlar SAP satış kayıtlarından okunur. Dosya (CSV) başlığı:{" "}
        <code className="rounded bg-zw-grey-100 px-1.5 py-0.5 text-xs">seri;kod;ad;tarih;belge;alici;vkn;siparis;tur</code>; yalnızca seri ve kod
        zorunludur. Dosya kayıt silmez: yeni seri numarası eklenir, var olan güncellenir.
        {lastRead && (
          <span data-son-okuma>
            {" "}
            Son SAP okuması: {formatDateTime(lastRead.at)},{" "}
            {lastRead.status === "success" ? `${lastRead.rowsRead ?? 0} satır` : `başarısız (${lastRead.error ?? "bilinmeyen hata"})`}.
          </span>
        )}
      </p>

      {notice && (
        <div className="mb-4">
          <Alert tone={notice.tone}>{notice.text}</Alert>
        </div>
      )}

      <div className="mb-4 flex flex-wrap gap-3">
        <ListSearch
          className="min-w-60 flex-1"
          value={filter.q}
          onSearch={(q) => list.go({ ara: q }, true)}
          placeholder="Seri no, ürün kodu, alıcı veya VKN ara…"
          label="Seri numaralarında ara"
        />
        <div className="w-56">
          <Select aria-label="Durum" value={filter.state ?? ""} onChange={(e) => list.go({ durum: e.target.value || undefined })}>
            <option value="">Tüm kayıtlar</option>
            <option value="unmatched">Eşleşmeyen</option>
            <option value="dealer">Bayiye satılan</option>
            <option value="customer">Son kullanıcıya satılan</option>
          </Select>
        </div>
      </div>

      <div
        className={`overflow-x-auto rounded-[4px] border border-zw-grey-200 bg-white transition-opacity ${list.pending ? "opacity-60" : ""}`}
        aria-busy={list.pending}
      >
        <table className="w-full min-w-[980px] text-sm">
          <thead className="bg-zw-grey-50 text-left text-xs uppercase tracking-wide text-zw-grey-600">
            <tr>
              <th className="px-4 py-3">Seri No</th>
              <th className="px-4 py-3">Ürün</th>
              <th className="px-4 py-3">Çıkış</th>
              <th className="px-4 py-3">Alıcı</th>
              <th className="px-4 py-3">Belge / Kaynak</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-zw-grey-100">
            {data.rows.map((m) => {
              const product = m.productId ? products.get(m.productId) : undefined;
              const dealer = m.dealerId ? dealers.get(m.dealerId) : undefined;
              return (
                <tr key={m.id} data-seri-no={m.serialNumber}>
                  <td className="px-4 py-2.5 font-mono text-xs font-semibold">{m.serialNumber}</td>
                  <td className="px-4 py-2.5">
                    {product ? <div className="font-semibold">{product.name}</div> : <Badge tone="amber">Ürün eşleşmedi</Badge>}
                    <div className="text-xs text-zw-grey-500">
                      {m.sapItemCode}
                      {!product && m.itemName && ` · ${m.itemName}`}
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-xs">{m.soldAt ? formatDate(m.soldAt) : "—"}</td>
                  <td className="px-4 py-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={KIND_TONE[m.buyerKind]}>{SERIAL_BUYER_LABELS[m.buyerKind]}</Badge>
                      <span>{dealer?.name ?? m.buyerName ?? "—"}</span>
                    </div>
                    <div className="text-xs text-zw-grey-500">
                      {m.buyerTaxNumber && `VKN ${m.buyerTaxNumber}`}
                      {m.orderCode && ` · ${m.orderCode}`}
                      {m.buyerKindManual && " · elle belirlendi"}
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-xs">
                    <div>{m.sapDocNo ?? "—"}</div>
                    <div className="text-zw-grey-500">{SERIAL_SOURCE_LABELS[m.source]}</div>
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setError(null);
                          setEditing({ stored: m, form: formOf(m) });
                        }}
                        className="rounded-[3px] p-1.5 text-zw-grey-600 hover:bg-zw-grey-100 hover:text-zw-ink"
                        aria-label={`${m.serialNumber} düzenle`}
                      >
                        <Pencil size={16} />
                      </button>
                      {m.source === "panel" && (
                        <button
                          type="button"
                          disabled={actions.pending}
                          onClick={() => {
                            if (window.confirm(`${m.serialNumber} seri numarası silinsin mi?`)) void run(actions.deleteSerial(m));
                          }}
                          className="rounded-[3px] p-1.5 text-zw-grey-600 hover:bg-zw-grey-100 hover:text-zw-red-600"
                          aria-label={`${m.serialNumber} sil`}
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {data.rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-zw-grey-500">
                  {data.all === 0 ? "Henüz seri numarası yok." : "Aramanıza uygun kayıt yok."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <ListPager page={data.page} total={data.total} hrefFor={(p) => list.hrefWith({ sayfa: p > 1 ? String(p) : undefined })} />

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?.stored ? "Seri Numarasını Düzenle" : "Yeni Seri Numarası"}
        size="md"
      >
        {form && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void save();
            }}
            className="space-y-4"
          >
            {error && <Alert tone="danger">{error}</Alert>}
            {fromSap && (
              <p className="text-sm text-zw-grey-600">
                Bu kayıt SAP'tan geldi: tarih, belge ve alıcı bilgileri SAP'ta değişir. Burada yalnızca ürün eşleşmesi ve alıcı türü
                belirlenir.
              </p>
            )}
            <FormRow label="Seri numarası" required>
              <Input value={form.serialNumber} disabled={fromSap} onChange={(e) => setForm({ serialNumber: e.target.value })} />
            </FormRow>
            <FormRow
              label="Ürün"
              required
              hint={productLocked ? "SAP kalem kodundan bulundu; değiştirilemez" : "Ekipmanlar bölümündeki ürünler"}
            >
              <Select value={form.productId ?? ""} disabled={productLocked} onChange={(e) => setForm({ productId: e.target.value || undefined })}>
                <option value="">Seçin</option>
                {machines.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </FormRow>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormRow label="Çıkış tarihi" hint="Zenweld'den çıkış (belge tarihi)">
                <Input type="date" value={form.soldAt ?? ""} disabled={fromSap} onChange={(e) => setForm({ soldAt: e.target.value || undefined })} />
              </FormRow>
              <FormRow label="Belge no">
                <Input value={form.sapDocNo ?? ""} disabled={fromSap} onChange={(e) => setForm({ sapDocNo: e.target.value || undefined })} />
              </FormRow>
            </div>
            <FormRow label="Alıcı türü" required hint="Son kullanıcı: Zenweld'in doğrudan sattığı makine">
              <Select
                value={form.buyerKind}
                onChange={(e) => setForm({ buyerKind: e.target.value as SerialBuyerKind, dealerId: e.target.value === "dealer" ? form.dealerId : undefined })}
              >
                <option value="dealer">{SERIAL_BUYER_LABELS.dealer}</option>
                <option value="customer">{SERIAL_BUYER_LABELS.customer}</option>
                <option value="unknown">{SERIAL_BUYER_LABELS.unknown}</option>
              </Select>
            </FormRow>
            {form.buyerKind === "dealer" && (
              <FormRow label="Bayi" hint="Bayiler'de kayıtlı değilse boş bırakın">
                <Select value={form.dealerId ?? ""} onChange={(e) => setForm({ dealerId: e.target.value || undefined })}>
                  <option value="">Seçilmedi</option>
                  {dealerOptions.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} — {d.district} / {d.city}
                    </option>
                  ))}
                </Select>
              </FormRow>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <FormRow label="Alıcı adı">
                <Input value={form.buyerName ?? ""} disabled={fromSap} onChange={(e) => setForm({ buyerName: e.target.value || undefined })} />
              </FormRow>
              <FormRow label="Alıcı VKN / T.C.">
                <Input
                  inputMode="numeric"
                  maxLength={11}
                  value={form.buyerTaxNumber ?? ""}
                  disabled={fromSap}
                  onChange={(e) => setForm({ buyerTaxNumber: e.target.value || undefined })}
                />
              </FormRow>
            </div>
            <FormRow label="Site sipariş no" hint="Sitede satıldıysa (SIP-…)">
              <Input value={form.orderCode ?? ""} disabled={fromSap} onChange={(e) => setForm({ orderCode: e.target.value || undefined })} />
            </FormRow>
            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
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
