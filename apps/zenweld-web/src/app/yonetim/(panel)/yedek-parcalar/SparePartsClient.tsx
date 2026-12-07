"use client";

import { useMemo, useState } from "react";
import {
  SCHEMATIC_TITLE_MAX,
  partsForProduct,
  readSchematicTable,
  readSparePartTable,
  schematicTemplateCsv,
  schematicsForProduct,
  sparePartTemplateCsv,
  type SchematicImportResult,
  type SparePartImportResult,
} from "@zenweld/data";
import { useDatabase } from "@zenweld/store";
import { Alert, Button, Input, Select } from "@zenweld/ui";
import { formatAmount } from "@zenweld/utils";
import { AdminPageHeader } from "@/components/admin/AdminShell";
import { usePriceActions } from "@/lib/admin-prices";
import { readStockFile, StockFileError } from "@/lib/stock-file";
import { SchematicEditor } from "./SchematicEditor";

/** CSV dosyasini indirir. */
function download(csv: string, fileName: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/**
 * YEDEK PARCA VE SEMALAR (Panel › Teknik Servis; KARARLAR K-140, K-147, K-151)
 *
 * Parcalar (kod, ad, KDV dahil fiyat, kullanildigi modeller) Excel'le
 * yuklenir. Patlak semalar modele gore: sema eklenir, gorseli dosyayla
 * yuklenir, numaralar (parcasi) Excel'le ya da tek tek eklenir, yerleri
 * gorsele tiklanarak isaretlenir. Bugunku parca ve sema sembolik ornektir.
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
    download(csv, "yedek-parca-sablonu.csv");
  };

  // Sema numaralari Excel'le (K-151).
  const [sheetPreview, setSheetPreview] = useState<(SchematicImportResult & { fileName: string }) | null>(null);
  const [sheetNotice, setSheetNotice] = useState<{ tone: "success" | "danger"; text: string } | null>(null);
  const pickSheet = async (file: File | undefined) => {
    setSheetNotice(null);
    setSheetPreview(null);
    if (!file) return;
    try {
      const table = await readStockFile(file);
      setSheetPreview({ ...readSchematicTable(table, db.products, db.spareParts, db.schematics), fileName: file.name });
    } catch (e) {
      setSheetNotice({ tone: "danger", text: e instanceof StockFileError ? e.message : "Dosya okunamadı." });
    }
  };
  const uploadSheet = async () => {
    if (!sheetPreview) return;
    const answer = await actions.importSchematics(sheetPreview.rows);
    if (!answer.ok) return setSheetNotice({ tone: "danger", text: answer.error });
    const { newSchematics, added, updated, unchanged } = sheetPreview;
    setSheetNotice({
      tone: "success",
      text: `Yüklendi: ${newSchematics.length} yeni şema, ${added} numara eklendi, ${updated} numaranın parçası değişti, ${unchanged} değişmedi. Görselleri ve numaraların yerlerini aşağıda “Modele göre” bölümünden işaretleyin.`,
    });
    setSheetPreview(null);
  };
  const sheetTemplate = () => {
    const sample = db.schematics.find((s) => s.parts.length);
    const product = sample && products.find((p) => p.id === sample.productId);
    const first = sample?.parts[0];
    const code = first && db.spareParts.find((p) => p.id === first.partId)?.code;
    download(schematicTemplateCsv(product && first && code ? { model: product.sku, title: "Gövde", number: first.number, code } : undefined), "sema-numaralari-sablonu.csv");
  };

  // Semasi eklenebilecek modeller: makineler ve parcasi ya da semasi olan urunler.
  const withParts = products.filter(
    (p) => p.section === "ekipmanlar" || db.spareParts.some((part) => part.productIds.includes(p.id)) || db.schematics.some((s) => s.productId === p.id),
  );
  const [newTitle, setNewTitle] = useState("");
  const [addNotice, setAddNotice] = useState<{ tone: "success" | "danger"; text: string } | null>(null);
  const addSchematic = async () => {
    setAddNotice(null);
    const title = newTitle.trim();
    const answer = await actions.saveSchematic({ productId: model, title, parts: [] });
    if (!answer.ok) return setAddNotice({ tone: "danger", text: answer.error });
    setAddNotice({ tone: "success", text: `“${title}” şeması eklendi; görselini yükleyin.` });
    setNewTitle("");
  };

  return (
    <>
      <AdminPageHeader title="Yedek Parça ve Şemalar" description={`${db.spareParts.length} parça · ${db.schematics.length} patlak şema`} />
      <div className="mb-4" data-ornek-uyarisi>
        <Alert tone="info">
          Bugünkü parça ve şema sistemi denemek için sembolik örnektir. Gerçek yedek parça listesi, fiyatlar, modeller ve şema numaraları aşağıdan
          Excel dosyasıyla yüklenir; şemaların görselleri ve numaraların yerleri “Modele göre” bölümünden girilir. Yüklenince değerler hemen
          veritabanına yazılır.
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

      <section className="mb-8 space-y-3 rounded-[4px] border border-zw-grey-200 bg-white p-4" data-sema-excel>
        <h2 className="font-display text-lg font-bold">Şema numaralarını Excel'le yükle</h2>
        <p className="text-sm text-zw-grey-700">
          Sütunlar: <b>Model</b> (sitedeki ürün kodu ya da ürün adı), <b>Şema Adı</b>, <b>Numara</b>, <b>Parça Kodu</b>. Önce parça listesini yükleyin:
          numaranın parçası o modelin parça listesinde olmalı. Modelde o adla şema yoksa açılır; numara varsa parçası değişir (yeri korunur), yoksa
          eklenir. Dosyada olmayan şema ve numara silinmez. Görsel ve numaraların yeri dosyada olmaz; aşağıda “Modele göre” bölümünden girilir.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm" variant="outline" onClick={sheetTemplate}>
            Şablonu indir (CSV)
          </Button>
          <label className="text-sm font-semibold">
            <span className="sr-only">Şema numaraları dosyası</span>
            <input type="file" accept=".xlsx,.csv,.txt" aria-label="Şema numaraları dosyası" onChange={(e) => void pickSheet(e.target.files?.[0])} className="text-sm" />
          </label>
        </div>
        {sheetPreview && (
          <div className="space-y-2 text-sm" data-sema-onizleme>
            <p>
              <b>{sheetPreview.fileName}</b>: {sheetPreview.newSchematics.length} yeni şema, {sheetPreview.added} numara eklenecek, {sheetPreview.updated} numaranın
              parçası değişecek, {sheetPreview.unchanged} değişmeyecek
              {sheetPreview.errors.length > 0 && <>, {sheetPreview.errors.length} hatalı satır</>}.
            </p>
            {sheetPreview.newSchematics.length > 0 && sheetPreview.errors.length === 0 && (
              <p className="text-zw-grey-700">Açılacak şemalar: {sheetPreview.newSchematics.join(", ")}.</p>
            )}
            {sheetPreview.errors.length > 0 ? (
              <>
                <ul className="list-disc space-y-0.5 pl-5 text-zw-red-700" data-sema-hatalari>
                  {sheetPreview.errors.slice(0, 20).map((e) => (
                    <li key={`${e.line}-${e.message}`}>
                      {e.line}. satır: {e.message}
                    </li>
                  ))}
                  {sheetPreview.errors.length > 20 && <li>… ve {sheetPreview.errors.length - 20} satır daha</li>}
                </ul>
                <p className="text-zw-grey-600">Hataları düzeltip dosyayı yeniden seçin; hatalı dosya yüklenmez.</p>
              </>
            ) : (
              <Button size="sm" disabled={actions.pending || sheetPreview.added + sheetPreview.updated === 0} onClick={() => void uploadSheet()}>
                Yükle
              </Button>
            )}
          </div>
        )}
        {sheetNotice && <Alert tone={sheetNotice.tone}>{sheetNotice.text}</Alert>}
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
          <Select
            aria-label="Model"
            value={model}
            onChange={(e) => {
              setModel(e.target.value);
              setAddNotice(null);
            }}
          >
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
                <SchematicEditor key={s.id} schematic={s} modelParts={modelParts} allParts={db.spareParts} actions={actions} />
              ))}
              <form
                className="space-y-2 rounded-[4px] border border-dashed border-zw-grey-300 p-4"
                data-sema-ekle
                onSubmit={(e) => {
                  e.preventDefault();
                  void addSchematic();
                }}
              >
                <div className="flex flex-wrap items-end gap-2">
                  <label className="block min-w-[220px] flex-1 text-sm font-semibold">
                    Yeni şemanın adı
                    <Input value={newTitle} maxLength={SCHEMATIC_TITLE_MAX} placeholder="Örn. Gövde, Ön panel" onChange={(e) => setNewTitle(e.target.value)} className="mt-1" />
                  </label>
                  <Button size="sm" type="submit" disabled={actions.pending}>
                    Şema ekle
                  </Button>
                </div>
                {addNotice && <Alert tone={addNotice.tone}>{addNotice.text}</Alert>}
              </form>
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
