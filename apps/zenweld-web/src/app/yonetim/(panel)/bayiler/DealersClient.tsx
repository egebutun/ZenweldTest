"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { dealerDraftError, type Dealer, type DealerBadge } from "@zenweld/data";
import { useDatabase } from "@zenweld/store";
import { Alert, Badge, Button, Checkbox, FormRow, Input, Modal, Select } from "@zenweld/ui";
import { AdminPageHeader } from "@/components/admin/AdminShell";
import { useNetworkActions } from "@/lib/admin-network";

const EMPTY: Dealer = {
  id: "",
  name: "",
  city: "",
  district: "",
  address: "",
  phone: "",
  lat: 39.1,
  lng: 35.6,
  badges: ["yetkili-satici"],
  workingHours: "Hafta içi 09:00 – 18:00",
  forceDealer: false,
  active: true,
};

const BADGES: { id: DealerBadge; label: string }[] = [
  { id: "yetkili-satici", label: "Yetkili Bayi" },
  { id: "yetkili-servis", label: "Yetkili Servis" },
];

/** Bayi turu: Yetkili Bayi, Yetkili Servis ya da ikisi birden. */
const DEALER_TYPES: { id: string; label: string; badges: DealerBadge[] }[] = [
  { id: "bayi", label: "Yetkili Bayi", badges: ["yetkili-satici"] },
  { id: "servis", label: "Yetkili Servis", badges: ["yetkili-servis"] },
  { id: "ikisi", label: "Yetkili Bayi + Yetkili Servis", badges: ["yetkili-satici", "yetkili-servis"] },
];

const dealerType = (d: Dealer) => {
  const seller = d.badges.includes("yetkili-satici");
  const service = d.badges.includes("yetkili-servis");
  return seller && service ? "ikisi" : service ? "servis" : seller ? "bayi" : "";
};

/**
 * BAYILER: Yetkili Bayi ve Servis Agi haritasi ile urun sayfasindaki
 * "Stoktaki Bayileri Gor" penceresindeki noktalar. Veritabani modunda
 * degisiklik sunucuya yazilir (lib/admin-network.ts).
 */
export function DealersClient() {
  const db = useDatabase();
  const actions = useNetworkActions();
  const [listError, setListError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Dealer | null>(null);
  const [city, setCity] = useState("");

  const cities = Array.from(new Set(db.dealers.map((d) => d.city))).sort((a, b) =>
    a.localeCompare(b, "tr"),
  );
  const dealers = city ? db.dealers.filter((d) => d.city === city) : db.dealers;

  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    if (!editing) return;
    const problem = dealerDraftError(editing);
    if (problem) return setError(problem);
    const stored = editing.id ? db.dealers.find((d) => d.id === editing.id) : undefined;
    const email = editing.email?.trim().toLowerCase() || undefined;
    const taxNumber = editing.taxNumber?.replace(/\s+/g, "") || undefined;
    const answer = await actions.saveDealer({ ...editing, name: editing.name.trim(), city: editing.city.trim(), email, taxNumber }, stored);
    if (!answer.ok) return setError(answer.error);
    setError(null);
    setEditing(null);
  };

  return (
    <>
      <AdminPageHeader
        title="Bayiler"
        description="Yetkili Bayi ve Servis Ağı haritasında ve ürün sayfasındaki “Stoktaki Bayileri Gör” penceresinde görünen satış ve servis noktaları."
        action={
          <Button leftIcon={<Plus size={17} />} onClick={() => setEditing({ ...EMPTY })}>
            Yeni Bayi
          </Button>
        }
      />

      {listError && (
        <div className="mb-4">
          <Alert tone="danger">{listError}</Alert>
        </div>
      )}

      <div className="mb-4 sm:w-64">
        <Select value={city} onChange={(e) => setCity(e.target.value)}>
          <option value="">Tüm şehirler ({db.dealers.length})</option>
          {cities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
      </div>

      <div className="overflow-x-auto rounded-[4px] border border-zw-grey-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-zw-grey-50 text-left text-xs uppercase tracking-wide text-zw-grey-600">
            <tr>
              <th className="px-4 py-3">Bayi</th>
              <th className="px-4 py-3">Şehir / İlçe</th>
              <th className="px-4 py-3">Telefon</th>
              <th className="px-4 py-3">Rozetler</th>
              <th className="px-4 py-3 text-right">İşlem</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zw-grey-100">
            {dealers.map((d) => (
              <tr key={d.id} className={d.active ? "" : "opacity-50"}>
                <td className="px-4 py-2.5">
                  <div className="font-semibold">{d.name}</div>
                  <div className="text-xs text-zw-grey-500">{d.address}</div>
                </td>
                <td className="px-4 py-2.5 text-zw-grey-600">
                  {d.city} / {d.district}
                </td>
                <td className="px-4 py-2.5 text-zw-grey-600">{d.phone}</td>
                <td className="px-4 py-2.5">
                  <div className="flex flex-wrap gap-1">
                    {d.badges.map((b) => (
                      <Badge key={b} tone={b === "yetkili-servis" ? "dark" : "grey"}>
                        {BADGES.find((x) => x.id === b)?.label}
                      </Badge>
                    ))}
                    {d.retailerId && <Badge tone="outline">Online mağaza</Badge>}
                    {d.forceDealer && <Badge tone="red">Force</Badge>}
                  </div>
                </td>
                <td className="px-4 py-2.5 text-right">
                  <div className="flex justify-end gap-2">
                    <Button size="sm" variant="outline" onClick={() => setEditing(d)}>
                      Düzenle
                    </Button>
                    <button
                      aria-label={`${d.name} sil`}
                      disabled={actions.pending}
                      onClick={async () => {
                        const accounts = db.serviceAccounts.filter((a) => a.dealerId === d.id).length;
                        const note = accounts
                          ? ` Bu servisin ${accounts} teknik servis hesabı ve teknisyenleri de silinir.`
                          : "";
                        if (!confirm(`${d.name} silinsin mi?${note}`)) return;
                        const answer = await actions.deleteDealer(d);
                        setListError(answer.ok ? null : answer.error);
                      }}
                      className="px-2 text-zw-grey-400 hover:text-zw-red-600 disabled:opacity-40"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        open={Boolean(editing)}
        onClose={() => {
          setEditing(null);
          setError(null);
        }}
        title={editing?.id ? "Bayiyi Düzenle" : "Yeni Bayi"}
      >
        {editing && (
          <div className="space-y-4">
            <FormRow label="Bayi Adı" required>
              <Input
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              />
            </FormRow>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormRow label="Şehir" required>
                <Input
                  value={editing.city}
                  onChange={(e) => setEditing({ ...editing, city: e.target.value })}
                />
              </FormRow>
              <FormRow label="İlçe">
                <Input
                  value={editing.district}
                  onChange={(e) => setEditing({ ...editing, district: e.target.value })}
                />
              </FormRow>
            </div>
            <FormRow label="Adres">
              <Input
                value={editing.address}
                onChange={(e) => setEditing({ ...editing, address: e.target.value })}
              />
            </FormRow>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormRow label="Telefon">
                <Input
                  value={editing.phone}
                  onChange={(e) => setEditing({ ...editing, phone: e.target.value })}
                />
              </FormRow>
              <FormRow label="WhatsApp">
                <Input
                  value={editing.whatsapp ?? ""}
                  onChange={(e) => setEditing({ ...editing, whatsapp: e.target.value })}
                />
              </FormRow>
            </div>
            <FormRow
              label="E-posta"
              hint="Sitede gösterilmez. Servis talebi e-postaları bu adrese değil, Teknik Servis › Servis Hesapları'ndaki hesapların adreslerine gider."
            >
              <Input
                type="email"
                value={editing.email ?? ""}
                onChange={(e) => setEditing({ ...editing, email: e.target.value || undefined })}
              />
            </FormRow>
            <FormRow
              label="Vergi Kimlik No (VKN)"
              hint="Sitede gösterilmez. Seri numarası kayıtlarındaki alıcı bu numarayla bayiyle eşleşir. 10 hane (şahıs firmasında 11)."
            >
              <Input
                inputMode="numeric"
                maxLength={11}
                value={editing.taxNumber ?? ""}
                onChange={(e) => setEditing({ ...editing, taxNumber: e.target.value || undefined })}
              />
            </FormRow>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormRow label="Enlem (lat)" hint="Google Maps'ten kopyalayabilirsiniz">
                <Input
                  type="number"
                  step="0.0001"
                  value={editing.lat}
                  onChange={(e) => setEditing({ ...editing, lat: Number(e.target.value) })}
                />
              </FormRow>
              <FormRow label="Boylam (lng)">
                <Input
                  type="number"
                  step="0.0001"
                  value={editing.lng}
                  onChange={(e) => setEditing({ ...editing, lng: Number(e.target.value) })}
                />
              </FormRow>
            </div>
            <FormRow label="Çalışma Saatleri">
              <Input
                value={editing.workingHours}
                onChange={(e) => setEditing({ ...editing, workingHours: e.target.value })}
              />
            </FormRow>
            <FormRow
              label="Bağlı olduğu online mağaza"
              hint="Seçilirse bayinin stok dosyasındaki ürün linkleri de okunur; ürünler haritada ve bu mağazanın online satıcı kartında görünür. Bir mağaza yalnızca bir bayiye bağlanabilir."
            >
              <Select
                value={editing.retailerId ?? ""}
                onChange={(e) =>
                  setEditing({ ...editing, retailerId: e.target.value || undefined })
                }
              >
                <option value="">Yok</option>
                {db.retailers.map((r) => {
                  // Bir magaza yalnizca bir bayiye baglanabilir.
                  const owner = db.dealers.find((d) => d.retailerId === r.id && d.id !== editing.id);
                  return (
                    <option key={r.id} value={r.id} disabled={Boolean(owner)}>
                      {r.name}
                      {owner ? ` — bağlı: ${owner.name}` : ""}
                    </option>
                  );
                })}
              </Select>
            </FormRow>
            <div>
              <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-zw-grey-600">
                Bayi Türü <span className="text-zw-red-600">*</span>
              </div>
              <div className="space-y-2">
                {DEALER_TYPES.map((type) => (
                  <label key={type.id} className="flex items-center gap-2.5 text-sm text-zw-grey-700">
                    <input
                      type="radio"
                      name="dealer-type"
                      className="accent-zw-red-600"
                      checked={dealerType(editing) === type.id}
                      onChange={() =>
                        setEditing({
                          ...editing,
                          badges: type.badges,
                        })
                      }
                    />
                    {type.label}
                  </label>
                ))}
              </div>
            </div>
            {error && <p className="text-sm font-semibold text-zw-red-600">{error}</p>}
            <Checkbox
              label={
                <>
                  Force Bayi
                  <span className="mt-0.5 block text-xs text-zw-grey-500">
                    Yalnızca Force sayfasındaki Türkiye haritasında görünür; sitenin başka yerinde etiket olarak gösterilmez.
                  </span>
                </>
              }
              checked={editing.forceDealer}
              onChange={(e) => setEditing({ ...editing, forceDealer: e.target.checked })}
            />
            <Checkbox
              label="Aktif"
              checked={editing.active}
              onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
            />
            <div className="flex gap-3 pt-2">
              <Button onClick={() => void save()} disabled={actions.pending}>
                Kaydet
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setEditing(null);
                  setError(null);
                }}
              >
                Vazgeç
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
