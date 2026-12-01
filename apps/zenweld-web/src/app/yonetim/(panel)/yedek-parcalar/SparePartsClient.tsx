"use client";

import { useMemo, useState } from "react";
import { partsForProduct, readSparePartTable, schematicsForProduct, sparePartTemplateCsv, type SparePartImportResult } from "@zenweld/data";
import { useDatabase } from "@zenweld/store";
import { Alert, Button, Select } from "@zenweld/ui";
import { formatAmount } from "@zenweld/utils";
import { AdminPageHeader } from "@/components/admin/AdminShell";
import { SchematicView } from "@/components/service/Schematic";
import { usePriceActions } from "@/lib/admin-prices";
import { readStockFile, StockFileError } from "@/lib/stock-file";

/**
 * YEDEK PARCA VE SEMALAR (Panel › Teknik Servis; KARARLAR K-140, K-147)
 *
 * Parcalar (kod, ad, KDV dahil fiyat, kullanildigi modeller) ve modele gore
 * parcalar ile patlak semalar. Bugun salt okunur: parca ve sema sembolik
 * ornektir; gercek liste, fiyatlar ve semalar sahibinin Excel dosyasiyla
 * panelden yuklenecek.
 */
export function SparePartsClient() {
  const db = useDatabase();
  const products = useMemo(() => [...db.products].sort((a, b) => a.name.localeCompare(b.name, "tr")), [db.products]);
  const nameOf = (id: string) => products.find((p) => p.id === id)?.name ?? id;
  const [open, setOpen] = useState<string | null>(null);
  const [model, setModel] = useState("");
  const modelParts = partsForProduct(model, db.spareParts);
  const modelSchematics = schematicsForProduct(model, db.schematics);
  const actions = usePriceActions();
  const [preview, setPreview] = useState<(SparePartImportResult & { fileName: string }) | null>(null);
  const [importNotice, setImportNotice] = useState<{ tone: "success" | "danger"; text: string } | null>(null);
  const pick = async (file: File | undefined) => {
    setImportNotice(null);
    setPreview(null);
    if (!file) return;
    try {
      const table = await readStockFile(file);
      setPreview({ ...readSparePartTable(table, db.products, db.spareParts), fileName: file.name });
    } catch (e) {
      setImportNotice({ tone: "danger", text: e instanceof StockFileError ? e.message : "Dosya okunamadı." });
    }
  };
  const upload = async () => {
    if (!preview) return;
    const answer = await actions.importParts(preview.rows);
    if (!answer.ok) return setImportNotice({ tone: "danger", text: answer.error });
    setImportNotice({ tone: "success", text: `Yüklendi: ${preview.added.length} yeni parça, ${preview.updated.length} güncellendi, ${preview.unchanged.length} değişmedi.` });
    setPreview(null);
  };
  const template = () => {
    const sample = db.spareParts[0];
    const csv = sparePartTemplateCsv(
      sample && { code: sample.code, name: sample.name, price: sample.price, models: sample.productIds.slice(0, 2).map((id) => products.find((p) => p.id === id)?.sku ?? id) },
    );
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "yedek-parca-sablonu.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };
  const withParts = products.filter((p) => db.spareParts.some((part) => part.productIds.includes(p.id)) || db.schematics.some((s) => s.productId === p.id));

  return (
    <>
      <AdminPageHeader title="Yedek Parça ve Şemalar" description={`${db.spareParts.length} parça · ${db.schematics.length} patlak şema`} />
      <div className="mb-4" data-ornek-uyarisi>
        <Alert tone="info">
          Bugünkü parça ve şema sistemi denemek için sembolik örnektir. Gerçek yedek parça listesi, fiyatlar ve modeller aşağıdan Excel dosyasıyla
          yüklenir; yüklenince değerler hemen veritabanına yazılır.
        </Alert>
      </div>

      <section className="mb-8 space-y-3 rounded-[4px] border border-zw-grey-200 bg-white p-4" data-excel-yukle>
        <h2 className="font-display text-lg font-bold">Excel'le yükle</h2>
        <p className="text-sm text-zw-grey-700">
          Sütunlar: <b>Parça Kodu</b>, <b>Parça Adı</b>, <b>Fiyat (KDV dahil)</b>, <b>Modeller</b> (sitedeki ürün kodu ya da ürün adı; birden çoksa virgülle).
          .xlsx ya da .csv. Parça koduyla eşleşir: yeni kod eklenir, var olanın adı, fiyatı ve modelleri güncellenir; dosyada olmayan parça silinmez.
          Hatalı satır varsa hiçbir satır yazılmaz.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm" variant="outline" onClick={template}>
            Şablonu indir (CSV)
          </Button>
          <label className="text-sm font-semibold">
            <span className="sr-only">Yedek parça dosyası</span>
            <input type="file" accept=".xlsx,.csv,.txt" aria-label="Yedek parça dosyası" onChange={(e) => void pick(e.target.files?.[0])} className="text-sm" />
          </label>
        </div>
        {preview && (
          <div className="space-y-2 text-sm" data-yukleme-onizleme>
            <p>
              <b>{preview.fileName}</b>: {preview.added.length} yeni parça, {preview.updated.length} güncellenecek, {preview.unchanged.length} değişmeyecek
              {preview.errors.length > 0 && <>, {preview.errors.length} hatalı satır</>}.
            </p>
            {preview.errors.length > 0 ? (
              <>
                <ul className="list-disc space-y-0.5 pl-5 text-zw-red-700" data-yukleme-hatalari>
                  {preview.errors.slice(0, 20).map((e) => (
                    <li key={`${e.line}-${e.message}`}>
                      {e.line}. satır: {e.message}
                    </li>
                  ))}
                  {preview.errors.length > 20 && <li>… ve {preview.errors.length - 20} satır daha</li>}
                </ul>
                <p className="text-zw-grey-600">Hataları düzeltip dosyayı yeniden seçin; hatalı dosya yüklenmez.</p>
              </>
            ) : (
              <Button size="sm" disabled={actions.pending || preview.added.length + preview.updated.length === 0} onClick={() => void upload()}>
                Yükle
              </Button>
            )}
          </div>
        )}
        {importNotice && <Alert tone={importNotice.tone}>{importNotice.text}</Alert>}
      </section>

      <section className="mb-8">
        <h2 className="mb-2 font-display text-lg font-bold">Parçalar</h2>
        <div className="overflow-x-auto rounded-[4px] border border-zw-grey-200 bg-white">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-zw-grey-50 text-left text-xs uppercase tracking-wide text-zw-grey-600">
              <tr>
                <th className="px-4 py-3">Kod</th>
                <th className="px-4 py-3">Ad</th>
                <th className="px-4 py-3 text-right">Fiyat (KDV dahil)</th>
                <th className="px-4 py-3">Kullanıldığı modeller</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zw-grey-100">
              {db.spareParts.map((p) => (
                <tr key={p.id} data-yedek-parca={p.code}>
                  <td className="px-4 py-2.5 font-mono">{p.code}</td>
                  <td className="px-4 py-2.5 font-semibold">{p.name}</td>
                  <td className="px-4 py-2.5 text-right">{formatAmount(p.price)}</td>
                  <td className="px-4 py-2.5">
                    <button type="button" onClick={() => setOpen(open === p.id ? null : p.id)} className="font-semibold text-zw-red-600 hover:underline" aria-expanded={open === p.id}>
                      {p.productIds.length} model
                    </button>
                    {open === p.id && (
                      <ul className="mt-1 list-disc space-y-0.5 pl-5 text-xs text-zw-grey-700" data-parca-modelleri>
                        {p.productIds.map((id) => nameOf(id)).sort((a, b) => a.localeCompare(b, "tr")).map((name) => (
                          <li key={name}>{name}</li>
                        ))}
                      </ul>
                    )}
                  </td>
                </tr>
              ))}
              {db.spareParts.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-zw-grey-500">
                    Henüz yedek parça yok.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="mb-2 font-display text-lg font-bold">Modele göre</h2>
        <div className="max-w-md">
          <Select aria-label="Model" value={model} onChange={(e) => setModel(e.target.value)}>
            <option value="">Model seçin</option>
            {withParts.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
        </div>
        {model && (
          <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_320px]" data-model-parcalari={model}>
            <div className="space-y-4">
              {modelSchematics.length === 0 && <p className="text-sm text-zw-grey-600">Bu modelin patlak şeması yok.</p>}
              {modelSchematics.map((s) => (
                <div key={s.id}>
                  <div className="mb-1 text-sm font-semibold">{s.title}</div>
                  <SchematicView schematic={s} parts={db.spareParts} />
                </div>
              ))}
            </div>
            <div>
              <div className="mb-1 text-sm font-semibold">Bu modelin parçaları</div>
              {modelParts.length === 0 ? (
                <p className="text-sm text-zw-grey-600">Bu modelde kayıtlı parça yok.</p>
              ) : (
                <ul className="divide-y divide-zw-grey-100 rounded-[4px] border border-zw-grey-200 bg-white text-sm">
                  {modelParts.map((p) => (
                    <li key={p.id} className="flex justify-between gap-3 px-3 py-2">
                      <span>
                        <span className="font-mono text-xs text-zw-grey-500">{p.code}</span> {p.name}
                      </span>
                      <span className="font-semibold">{formatAmount(p.price)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </section>
    </>
  );
}
