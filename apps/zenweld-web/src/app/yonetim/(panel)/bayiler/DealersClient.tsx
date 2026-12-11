"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { FORCE_CONTACT_LIMIT, dealerDraftError, forceContactsError, parseCoordinates, type Dealer, type DealerBadge, type ForceContact } from "@zenweld/data";
import { useDatabase } from "@zenweld/store";
import { Alert, Badge, Button, Checkbox, FormRow, Input, Modal, Select } from "@zenweld/ui";
import { AdminPageHeader } from "@/components/admin/AdminShell";
import { ImageField } from "@/components/admin/ImageField";
import { useImagesUploading } from "@/lib/admin-files";
import { useNetworkActions } from "@/lib/admin-network";
import { swapItems } from "@zenweld/utils";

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
  // Yetkilinin fotografi yuklenirken Kaydet kapali (kod incelemesi 7.5).
  const imagesUploading = useImagesUploading();
  const [city, setCity] = useState("");

  const cities = Array.from(new Set(db.dealers.map((d) => d.city))).sort((a, b) =>
    a.localeCompare(b, "tr"),
  );
  const dealers = city ? db.dealers.filter((d) => d.city === city) : db.dealers;

  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    if (!editing) return;
    const problem = dealerDraftError(editing) ?? forceContactsError(editing.forceContacts ?? []);
    if (problem) return setError(problem);
    const stored = editing.id ? db.dealers.find((d) => d.id === editing.id) : undefined;
    const taxNumber = editing.taxNumber?.replace(/\s+/g, "") || undefined;
    const answer = await actions.saveDealer({ ...editing, name: editing.name.trim(), city: editing.city.trim(), taxNumber }, stored);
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
                    {d.forceDealer && d.forceContacts?.length ? (
                      <span className="ml-1.5 text-xs text-zw-grey-500">{d.forceContacts.length} yetkili</span>
                    ) : null}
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
              <FormRow label="Enlem (lat)" hint={'Google Maps\'ten kopyalayabilirsiniz; "41.0082, 28.9784" yapıştırılınca enlem ve boylam ikisi de dolar'}>
                <Input
                  type="number"
                  step="0.0001"
                  value={coordinateText(editing.lat)}
                  onChange={(e) => setEditing({ ...editing, lat: coordinateOf(e.target.value) })}
                  onPaste={(e) => pasteCoordinates(e, (pair) => setEditing((d) => d && { ...d, ...pair }))}
                />
              </FormRow>
              <FormRow label="Boylam (lng)">
                <Input
                  type="number"
                  step="0.0001"
                  value={coordinateText(editing.lng)}
                  onChange={(e) => setEditing({ ...editing, lng: coordinateOf(e.target.value) })}
                  onPaste={(e) => pasteCoordinates(e, (pair) => setEditing((d) => d && { ...d, ...pair }))}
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
                    Force sayfasındaki Türkiye haritasında görünür; bayi haritalarında “F” harfli işaretle ve listede Force Bayi rozetiyle gösterilir.
                  </span>
                </>
              }
              checked={editing.forceDealer}
              onChange={(e) => setEditing({ ...editing, forceDealer: e.target.checked })}
            />
            {editing.forceDealer && (
              <ForceContactsEditor
                contacts={editing.forceContacts ?? []}
                // Degisiklik o anki taslaga uygulanir: fotograf gec gelince bu sirada yazilanlar silinmesin (kod incelemesi 7.5).
                onChange={(change) =>
                  setEditing((d) => {
                    if (!d) return d;
                    const forceContacts = change(d.forceContacts ?? []);
                    return { ...d, forceContacts: forceContacts.length ? forceContacts : undefined };
                  })
                }
                onError={setError}
                uploadNote={actions.uploadNote}
              />
            )}
            <Checkbox
              label="Aktif"
              checked={editing.active}
              onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
            />
            <div className="flex gap-3 pt-2">
              <Button onClick={() => void save()} disabled={actions.pending || imagesUploading}>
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

/* Konum kutulari (kod incelemesi 7.7): bos kutu 0 sayilmaz (NaN kalir,
 * kaydederken "Enlemi yazin"); Google Maps'ten "41.0082, 28.9784"
 * yapistirilinca enlem ve boylam ikiye ayrilir. */
const coordinateOf = (text: string) => (text.trim() === "" ? Number.NaN : Number(text));
const coordinateText = (value: number) => (Number.isNaN(value) ? "" : value);
function pasteCoordinates(e: React.ClipboardEvent<HTMLInputElement>, apply: (pair: { lat: number; lng: number }) => void) {
  const pair = parseCoordinates(e.clipboardData.getData("text"));
  if (!pair) return;
  e.preventDefault();
  apply(pair);
}

/**
 * FORCE YETKILILERI (KARARLAR K-164): Force bayisinin yetkilileri, sitedeki
 * sirasiyla; en fazla FORCE_CONTACT_LIMIT. Ad soyad ve telefon zorunlu;
 * fotograf yoksa sitede bas harfler. Force Bayi isareti kaldirilirsa liste
 * saklanir ama sitede gosterilmez.
 */
function ForceContactsEditor({
  contacts,
  onChange,
  onError,
  uploadNote,
}: {
  contacts: ForceContact[];
  /** Listeye uygulanacak degisiklik (o anki listeyle cagrilir). */
  onChange: (change: (list: ForceContact[]) => ForceContact[]) => void;
  onError: (message: string) => void;
  uploadNote?: string;
}) {
  // Kimlikle: fotograf gec gelirken sira degisse de dogru kisiye yazilir.
  const update = (id: string, patch: Partial<ForceContact>) => onChange((list) => list.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  const move = (i: number, step: -1 | 1) =>
    onChange((list) => {
      const next = [...list];
      swapItems(next, i, i + step);
      return next;
    });
  return (
    <div data-force-yetkilileri className="rounded-[4px] border border-zw-grey-200 p-4">
      <div className="text-xs font-semibold uppercase tracking-wide text-zw-grey-600">Force yetkilileri</div>
      <p className="mt-1 text-xs text-zw-grey-500">
        Sitede bu bayinin kartında, bu sırayla görünür (Force sayfası, ana sayfa ve Bayi ve Servis Ağı haritaları). En fazla {FORCE_CONTACT_LIMIT} kişi.
      </p>
      <div className="mt-3 space-y-4">
        {contacts.map((c, i) => (
          <div key={c.id} data-yetkili className="space-y-3 rounded-[4px] bg-zw-grey-50 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-zw-ink">{i + 1}. yetkili</span>
              <div className="flex gap-1">
                <Button variant="ghost" size="sm" aria-label={`${i + 1}. yetkiliyi yukarı taşı`} disabled={i === 0} onClick={() => move(i, -1)}>
                  <ArrowUp size={15} />
                </Button>
                <Button variant="ghost" size="sm" aria-label={`${i + 1}. yetkiliyi aşağı taşı`} disabled={i === contacts.length - 1} onClick={() => move(i, 1)}>
                  <ArrowDown size={15} />
                </Button>
                <Button variant="ghost" size="sm" aria-label={`${i + 1}. yetkiliyi sil`} onClick={() => onChange((list) => list.filter((x) => x.id !== c.id))}>
                  <Trash2 size={15} />
                </Button>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <FormRow label="Ad Soyad" required>
                <Input value={c.name} onChange={(e) => update(c.id, { name: e.target.value })} />
              </FormRow>
              <FormRow label="Görevi">
                <Input value={c.title} placeholder="Force Satış Sorumlusu" onChange={(e) => update(c.id, { title: e.target.value })} />
              </FormRow>
              <FormRow label="Telefon" required>
                <Input value={c.phone} onChange={(e) => update(c.id, { phone: e.target.value })} />
              </FormRow>
              <FormRow label="WhatsApp">
                <Input value={c.whatsapp ?? ""} onChange={(e) => update(c.id, { whatsapp: e.target.value || undefined })} />
              </FormRow>
              <FormRow label="E-posta">
                <Input type="email" value={c.email ?? ""} onChange={(e) => update(c.id, { email: e.target.value || undefined })} />
              </FormRow>
            </div>
            <FormRow label="Fotoğraf (isteğe bağlı)" hint="Yoksa ad soyadın baş harfleri gösterilir">
              <ImageField rounded value={c.photoUrl} onChange={(photoUrl) => update(c.id, { photoUrl })} onError={onError} uploadNote={uploadNote} />
            </FormRow>
          </div>
        ))}
      </div>
      <Button
        className="mt-3"
        variant="outline"
        size="sm"
        leftIcon={<Plus size={15} />}
        disabled={contacts.length >= FORCE_CONTACT_LIMIT}
        onClick={() => onChange((list) => [...list, { id: `fc-${Date.now().toString(36)}`, name: "", title: "", phone: "" }])}
      >
        Yetkili Ekle
      </Button>
    </div>
  );
}
