"use client";

import { useMemo } from "react";
import { SERIAL_BUYER_LABELS, type SerialBuyerKind } from "@zenweld/data";
import { useDatabase } from "@zenweld/store";
import { Badge, Select } from "@zenweld/ui";
import { formatDate } from "@zenweld/utils";
import { AdminPageHeader } from "@/components/admin/AdminShell";
import { ListPager, ListSearch, useListQuery } from "@/components/admin/ListControls";
import { serialListFilter, serialListPage } from "@/lib/admin-lists";

const KIND_TONE: Record<SerialBuyerKind, "grey" | "green"> = { dealer: "grey", customer: "green" };

/**
 * TEKNIK SERVIS › SERI NUMARALARI (yalnizca demo modu; KARARLAR K-132)
 *
 * Satilmis makinelerin SAP satis kayitlarindan okunan seri numarasi,
 * Zenweld'den cikis tarihi ve alicisi. Sistemin arka plan verisidir: garanti
 * kaydi ve servis kullanir; panelden eklenmez, duzenlenmez, silinmez.
 * Canlida (veritabani modu) bu ekran yoktur. Sayfa basina 50 kayit; arama,
 * durum ve sayfa adreste durur.
 */
export function SerialsClient() {
  const db = useDatabase();
  const list = useListQuery();
  const filter = serialListFilter(list.get);
  const data = serialListPage(db.machineSerials, filter);
  const products = useMemo(() => new Map(db.products.map((p) => [p.id, p])), [db.products]);
  const dealers = useMemo(() => new Map(db.dealers.map((d) => [d.id, d])), [db.dealers]);

  return (
    <>
      <AdminPageHeader title="Seri Numaraları" description={`${data.all} seri numarası · ${data.unmatched} eşleşmeyen`} />

      <p className="mb-4 text-sm text-zw-grey-600">
        Kayıtlar SAP satış kayıtlarından okunur; bu ekrandan değiştirilmez. Garanti kaydı ve servis bu listeyi kullanır. Ürünü sitede
        bulunamayan kayıt “Eşleşmeyen” listesinde durur.
      </p>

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
        <table className="w-full min-w-[900px] text-sm">
          <thead className="bg-zw-grey-50 text-left text-xs uppercase tracking-wide text-zw-grey-600">
            <tr>
              <th className="px-4 py-3">Seri No</th>
              <th className="px-4 py-3">Ürün</th>
              <th className="px-4 py-3">Çıkış</th>
              <th className="px-4 py-3">Alıcı</th>
              <th className="px-4 py-3">Belge</th>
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
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-xs">{m.sapDocNo ?? "—"}</td>
                </tr>
              );
            })}
            {data.rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-zw-grey-500">
                  {data.all === 0 ? "Henüz seri numarası yok." : "Aramanıza uygun kayıt yok."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <ListPager page={data.page} total={data.total} hrefFor={(p) => list.hrefWith({ sayfa: p > 1 ? String(p) : undefined })} />
    </>
  );
}
