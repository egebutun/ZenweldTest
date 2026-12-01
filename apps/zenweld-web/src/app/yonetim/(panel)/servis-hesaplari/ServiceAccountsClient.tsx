"use client";

import { useMemo, useState } from "react";
import { ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import {
  CENTER_SERVICE_NAME,
  SERVICE_KIND_LABELS,
  canServiceAccountSignIn,
  isServiceDealer,
  type Dealer,
  type ServiceAccount,
  type ServiceTechnician,
} from "@zenweld/data";
import { listServiceAccounts, listServiceTechnicians, useDatabase } from "@zenweld/store";
import { Alert, Badge, Button, Checkbox, FormRow, Input, Modal, Select } from "@zenweld/ui";
import { formatDateTime } from "@zenweld/utils";
import { AdminCard, AdminPageHeader } from "@/components/admin/AdminShell";
import { siteUrl } from "@/lib/admin-links";
import { useServiceAdminActions, type PanelAnswer, type ServiceAccountForm } from "@/lib/admin-service";

const EMPTY_ACCOUNT: ServiceAccountForm = {
  username: "",
  kind: "authorized",
  dealerId: undefined,
  contactName: "",
  email: "",
  status: "active",
  password: "",
};

/** Teknisyen listesinde merkez servisin secimi (bayi kimligi olmayan servis noktasi). */
const CENTER = "";

interface TechnicianDraft {
  stored?: ServiceTechnician;
  name: string;
  active: boolean;
}

const dealerLabel = (d: Dealer) => `${d.name} — ${d.district} / ${d.city}`;

/**
 * TEKNIK SERVIS › SERVIS HESAPLARI (KARARLAR K-131)
 *
 * Teknik servis paneline (/teknik-servis) girecek hesaplar ve servislerin
 * teknisyen isimleri. Hesabi Zenweld acar: kullanici adi, sifre ve sifre
 * sifirlama baglantisinin gidecegi e-posta. Yetkili servis hesabi
 * Bayiler'deki "Yetkili Servis" turundeki bir kayda baglanir; merkez servis
 * hesabi bayiye baglanmaz. Teknisyen giris yapmaz; servis is kaydinda
 * secilen bir isimdir.
 *
 * Veritabani modunda degisiklik sunucuya yazilir (lib/admin-service.ts) ve
 * islem kaydina duser; sifre ekrana geri gelmez.
 */
export function ServiceAccountsClient() {
  const db = useDatabase();
  const actions = useServiceAdminActions();
  const accounts = useMemo(() => listServiceAccounts(db), [db]);
  const technicians = useMemo(() => listServiceTechnicians(db), [db]);
  const dealers = useMemo(() => new Map(db.dealers.map((d) => [d.id, d])), [db.dealers]);
  const serviceDealers = useMemo(
    () => db.dealers.filter(isServiceDealer).sort((a, b) => a.name.localeCompare(b.name, "tr")),
    [db.dealers],
  );

  const [editing, setEditing] = useState<{ stored?: ServiceAccount; form: ServiceAccountForm } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [point, setPoint] = useState(CENTER);
  const [technician, setTechnician] = useState<TechnicianDraft | null>(null);
  const [technicianError, setTechnicianError] = useState<string | null>(null);

  const run = async (work: Promise<PanelAnswer>) => {
    const answer = await work;
    setListError(answer.ok ? null : answer.error);
  };
  const canSignIn = (a: ServiceAccount) => canServiceAccountSignIn(a, a.dealerId ? dealers.get(a.dealerId) : undefined);

  const saveAccount = async () => {
    if (!editing) return;
    setError(null);
    const answer = await actions.saveAccount(editing.form, editing.stored);
    if (!answer.ok) return setError(answer.error);
    setEditing(null);
  };

  const pointTechnicians = technicians.filter((t) => (t.dealerId ?? CENTER) === point);
  const saveTechnician = async () => {
    if (!technician) return;
    setTechnicianError(null);
    const answer = await actions.saveTechnician(
      { dealerId: point === CENTER ? undefined : point, name: technician.name, active: technician.active },
      technician.stored,
    );
    if (!answer.ok) return setTechnicianError(answer.error);
    setTechnician(null);
  };

  const form = editing?.form;
  const setForm = (patch: Partial<ServiceAccountForm>) => editing && setEditing({ ...editing, form: { ...editing.form, ...patch } });

  return (
    <>
      <AdminPageHeader
        title="Servis Hesapları"
        description={`${accounts.length} hesap · ${accounts.filter(canSignIn).length} giriş yapabiliyor`}
        action={
          <div className="flex items-center gap-3">
            <a
              href={siteUrl("/teknik-servis/giris")}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-zw-red-600 hover:underline"
            >
              Giriş sayfasını gör <ExternalLink size={14} />
            </a>
            <Button
              leftIcon={<Plus size={16} />}
              onClick={() => {
                setError(null);
                setEditing({ form: { ...EMPTY_ACCOUNT } });
              }}
            >
              Hesap ekle
            </Button>
          </div>
        }
      />

      {listError && (
        <div className="mb-4">
          <Alert tone="danger">{listError}</Alert>
        </div>
      )}

      <div className="overflow-x-auto rounded-[4px] border border-zw-grey-200 bg-white">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="bg-zw-grey-50 text-left text-xs uppercase tracking-wide text-zw-grey-600">
            <tr>
              <th className="px-4 py-3">Kullanıcı adı</th>
              <th className="px-4 py-3">Servis</th>
              <th className="px-4 py-3">Yetkili kişi</th>
              <th className="px-4 py-3">Son giriş</th>
              <th className="px-4 py-3">Durum</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-zw-grey-100">
            {accounts.map((a) => {
              const dealer = a.dealerId ? dealers.get(a.dealerId) : undefined;
              const open = canSignIn(a);
              return (
                <tr key={a.id} data-servis-hesabi={a.username} className={open ? "" : "bg-zw-grey-50 text-zw-grey-500"}>
                  <td className="px-4 py-2.5 font-semibold">{a.username}</td>
                  <td className="px-4 py-2.5">
                    <div>{a.kind === "center" ? CENTER_SERVICE_NAME : (dealer?.name ?? "—")}</div>
                    <div className="text-xs text-zw-grey-500">
                      {SERVICE_KIND_LABELS[a.kind]}
                      {dealer && ` · ${dealer.district} / ${dealer.city}`}
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-xs">
                    <div className="text-sm">{a.contactName}</div>
                    <div className="text-zw-grey-500">{a.email}</div>
                  </td>
                  <td className="px-4 py-2.5 text-xs">{a.lastLoginAt ? formatDateTime(a.lastLoginAt) : "Henüz giriş yapmadı"}</td>
                  <td className="px-4 py-2.5">
                    {a.status === "suspended" ? (
                      <Badge tone="outline">Askıda</Badge>
                    ) : open ? (
                      <Badge tone="green">Aktif</Badge>
                    ) : (
                      <Badge tone="amber">Yetkili servis değil</Badge>
                    )}
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setError(null);
                          setEditing({
                            stored: a,
                            form: {
                            username: a.username,
                            kind: a.kind,
                            dealerId: a.dealerId,
                            contactName: a.contactName,
                            email: a.email,
                            status: a.status,
                            address: a.address,
                            city: a.city,
                            district: a.district,
                            phone: a.phone,
                            lat: a.lat,
                            lng: a.lng,
                            password: "",
                          },
                          });
                        }}
                        className="rounded-[3px] p-1.5 text-zw-grey-600 hover:bg-zw-grey-100 hover:text-zw-ink"
                        aria-label={`${a.username} düzenle`}
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        disabled={actions.pending}
                        onClick={() => {
                          if (window.confirm(`${a.username} hesabı silinsin mi? Bu hesapla artık giriş yapılamaz.`)) void run(actions.deleteAccount(a));
                        }}
                        className="rounded-[3px] p-1.5 text-zw-grey-600 hover:bg-zw-grey-100 hover:text-zw-red-600"
                        aria-label={`${a.username} sil`}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {accounts.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-zw-grey-500">
                  Henüz servis hesabı yok.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <AdminCard className="mt-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold uppercase">Teknisyenler</h2>
            <p className="mt-1 text-sm text-zw-grey-600">
              Teknisyen giriş yapmaz; servis iş kaydında seçilen bir isimdir. Pasif teknisyen yeni kayıtta seçilemez.
            </p>
          </div>
          <div className="flex items-end gap-3">
            <FormRow label="Servis" htmlFor="teknisyen-servisi">
              <Select id="teknisyen-servisi" value={point} onChange={(e) => setPoint(e.target.value)}>
                <option value={CENTER}>{CENTER_SERVICE_NAME}</option>
                {serviceDealers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {dealerLabel(d)}
                  </option>
                ))}
              </Select>
            </FormRow>
            <Button
              variant="outline"
              className="whitespace-nowrap"
              leftIcon={<Plus size={16} />}
              onClick={() => {
                setTechnicianError(null);
                setTechnician({ name: "", active: true });
              }}
            >
              Teknisyen ekle
            </Button>
          </div>
        </div>

        <ul className="mt-4 divide-y divide-zw-grey-100" data-teknisyen-listesi>
          {pointTechnicians.map((t) => (
            <li key={t.id} className="flex items-center gap-3 py-2.5">
              <span className={`flex-1 font-semibold ${t.active ? "" : "text-zw-grey-500"}`}>{t.name}</span>
              <button
                type="button"
                disabled={actions.pending}
                onClick={() => void run(actions.saveTechnician({ ...t, active: !t.active }, t))}
                title={t.active ? "Pasif yap" : "Aktif yap"}
                aria-label={`${t.name} ${t.active ? "pasif yap" : "aktif yap"}`}
              >
                <Badge tone={t.active ? "green" : "outline"}>{t.active ? "Aktif" : "Pasif"}</Badge>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTechnicianError(null);
                  setTechnician({ stored: t, name: t.name, active: t.active });
                }}
                className="rounded-[3px] p-1.5 text-zw-grey-600 hover:bg-zw-grey-100 hover:text-zw-ink"
                aria-label={`${t.name} düzenle`}
              >
                <Pencil size={16} />
              </button>
              <button
                type="button"
                disabled={actions.pending}
                onClick={() => {
                  if (window.confirm(`${t.name} teknisyen listesinden silinsin mi?`)) void run(actions.deleteTechnician(t));
                }}
                className="rounded-[3px] p-1.5 text-zw-grey-600 hover:bg-zw-grey-100 hover:text-zw-red-600"
                aria-label={`${t.name} sil`}
              >
                <Trash2 size={16} />
              </button>
            </li>
          ))}
          {pointTechnicians.length === 0 && <li className="py-6 text-center text-zw-grey-500">Bu serviste teknisyen yok.</li>}
        </ul>
      </AdminCard>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.stored ? "Hesabı Düzenle" : "Yeni Servis Hesabı"} size="md">
        {form && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void saveAccount();
            }}
            className="space-y-4"
          >
            {error && <Alert tone="danger">{error}</Alert>}
            <FormRow label="Hesap türü" required>
              <Select
                value={form.kind}
                onChange={(e) => setForm({ kind: e.target.value === "center" ? "center" : "authorized", dealerId: undefined })}
              >
                <option value="authorized">{SERVICE_KIND_LABELS.authorized}</option>
                <option value="center">{SERVICE_KIND_LABELS.center}</option>
              </Select>
            </FormRow>
            {form.kind === "center" && (
              <fieldset className="space-y-3 rounded-[4px] border border-zw-grey-200 p-3" data-merkez-konumu>
                <legend className="px-1 text-sm font-semibold">Servis noktası</legend>
                <p className="text-xs text-zw-grey-500">
                  Talepler en yakın servis noktasına atanır; merkez servis de bu sıralamadadır. Konum (enlem ve boylam) girilmezse merkeze uzaklık bilinmez: merkez yalnızca aynı ildeki taleplerde ya da başka nokta kalmazsa atanır.
                </p>
                <FormRow label="Adres">
                  <Input value={form.address ?? ""} onChange={(e) => setForm({ address: e.target.value })} />
                </FormRow>
                <div className="grid gap-3 sm:grid-cols-2">
                  <FormRow label="İl">
                    <Input value={form.city ?? ""} onChange={(e) => setForm({ city: e.target.value })} />
                  </FormRow>
                  <FormRow label="İlçe">
                    <Input value={form.district ?? ""} onChange={(e) => setForm({ district: e.target.value })} />
                  </FormRow>
                  <FormRow label="Telefon">
                    <Input value={form.phone ?? ""} onChange={(e) => setForm({ phone: e.target.value })} />
                  </FormRow>
                  <div />
                  <FormRow label="Enlem" hint="ör. 41.0703">
                    <CoordinateInput value={form.lat} onChange={(lat) => setForm({ lat })} />
                  </FormRow>
                  <FormRow label="Boylam" hint="ör. 28.7966">
                    <CoordinateInput value={form.lng} onChange={(lng) => setForm({ lng })} />
                  </FormRow>
                </div>
              </fieldset>
            )}
            {form.kind === "authorized" && (
              <FormRow label="Yetkili servis" required hint="Bayiler'de türü “Yetkili Servis” olan kayıtlar">
                <Select value={form.dealerId ?? ""} onChange={(e) => setForm({ dealerId: e.target.value || undefined })}>
                  <option value="">Seçin</option>
                  {serviceDealers.map((d) => (
                    <option key={d.id} value={d.id}>
                      {dealerLabel(d)}
                    </option>
                  ))}
                </Select>
              </FormRow>
            )}
            <FormRow label="Kullanıcı adı" required hint="3–32 karakter: küçük harf, rakam, nokta, tire, alt çizgi">
              <Input
                value={form.username}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                onChange={(e) => setForm({ username: e.target.value })}
              />
            </FormRow>
            <FormRow label="Yetkili kişi" required>
              <Input value={form.contactName} onChange={(e) => setForm({ contactName: e.target.value })} />
            </FormRow>
            <FormRow label="E-posta" required hint="Şifre sıfırlama bağlantısı bu adrese gider; girişte sorulmaz">
              <Input type="email" value={form.email} onChange={(e) => setForm({ email: e.target.value })} />
            </FormRow>
            <FormRow
              label={editing?.stored ? "Yeni şifre" : "Şifre"}
              required={!editing?.stored}
              hint={editing?.stored ? "Boş bırakılırsa şifre değişmez. En az 8 karakter" : "En az 8 karakter. Servis ilk girişten sonra kendi şifresini belirleyebilir"}
            >
              <Input
                type="password"
                value={form.password}
                autoComplete="new-password"
                onChange={(e) => setForm({ password: e.target.value })}
              />
            </FormRow>
            <Checkbox
              label="Hesap açık (giriş yapabilir)"
              checked={form.status === "active"}
              onChange={(e) => setForm({ status: e.target.checked ? "active" : "suspended" })}
            />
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

      <Modal
        open={Boolean(technician)}
        onClose={() => setTechnician(null)}
        title={technician?.stored ? "Teknisyeni Düzenle" : "Yeni Teknisyen"}
        size="md"
      >
        {technician && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void saveTechnician();
            }}
            className="space-y-4"
          >
            {technicianError && <Alert tone="danger">{technicianError}</Alert>}
            <p className="text-sm text-zw-grey-600">
              Servis: <strong>{point === CENTER ? CENTER_SERVICE_NAME : (dealers.get(point)?.name ?? "")}</strong>
            </p>
            <FormRow label="Ad Soyad" required>
              <Input value={technician.name} onChange={(e) => setTechnician({ ...technician, name: e.target.value })} />
            </FormRow>
            <Checkbox
              label="Aktif (yeni kayıtta seçilebilir)"
              checked={technician.active}
              onChange={(e) => setTechnician({ ...technician, active: e.target.checked })}
            />
            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="ghost" onClick={() => setTechnician(null)}>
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

/**
 * Enlem / boylam alani: yazilan metin ayrica tutulur (her tusta sayiya
 * cevrilse "41." yazilirken nokta silinirdi). Virgul noktaya cevrilir; bos
 * alan "konum yok"tur, sayi olmayan yazi kayitta hata verir.
 */
function CoordinateInput({ value, onChange }: { value: number | undefined; onChange: (value: number | undefined) => void }) {
  const [text, setText] = useState(value === undefined ? "" : String(value));
  return (
    <Input
      inputMode="decimal"
      value={text}
      onChange={(e) => {
        const next = e.target.value.replace(",", ".");
        setText(next);
        onChange(next.trim() === "" ? undefined : Number(next));
      }}
    />
  );
}
