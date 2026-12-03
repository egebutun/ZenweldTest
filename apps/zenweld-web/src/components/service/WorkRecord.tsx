"use client";

import { useState } from "react";
import {
  COVERAGE_LABELS,
  WORK_FINDING_MAX,
  formatMinutes,
  laborMinutesOf,
  requestDurations,
  warrantyBlockers,
  type ServiceCoverage,
  type ServiceRequest,
  type ServiceWarrantyState,
  type WorkInput,
} from "@zenweld/data";

/**
 * IS KAYDI (teknik servis 5.1; KARARLAR K-135, K-153)
 *
 * Talebi ustlenen servis is bitene kadar teknisyeni, tespiti, iscilik
 * suresini ve garanti kararini girer. "Garantili" yalnizca makinenin
 * garantisi gecerliyse ve butun parcalarin degisim nedeni garanti
 * kapsamindaysa secilir; engeller secimin altinda yazar. Adimlarin suresi
 * talebin gecmisinden kendiliginden hesaplanir. Yonetim panelinde ve
 * baska noktanin talebinde salt okunur.
 */

type Answer = { ok: true } | { ok: false; error: string };

const inputClass = "mt-1 block w-full rounded-md border border-zw-grey-300 bg-white px-3";

export function WorkRecord({
  request,
  warrantyState,
  technicians = [],
  onSave,
  busy,
}: {
  request: ServiceRequest;
  warrantyState: ServiceWarrantyState;
  /** Servis noktasinin aktif teknisyenleri */
  technicians?: readonly string[];
  /** Verilmezse salt okunur */
  onSave?: (input: WorkInput) => Promise<Answer>;
  busy?: boolean;
}) {
  const work = request.work;
  const [technician, setTechnician] = useState(work?.technician ?? "");
  const [finding, setFinding] = useState(work?.finding ?? "");
  const [hours, setHours] = useState(work?.laborMinutes !== undefined ? String(Math.floor(work.laborMinutes / 60)) : "");
  const [minutes, setMinutes] = useState(work?.laborMinutes !== undefined ? String(work.laborMinutes % 60) : "");
  const [coverage, setCoverage] = useState<ServiceCoverage | "">(work?.coverage ?? "");
  const [notice, setNotice] = useState<{ tone: "success" | "danger"; text: string } | null>(null);
  const blockers = warrantyBlockers(request, warrantyState);
  const durations = requestDurations(request);
  // Pasif olmus teknisyen eski kayitta secili kalir.
  const options = work?.technician && !technicians.includes(work.technician) ? [...technicians, work.technician] : technicians;

  const save = async () => {
    if (!onSave) return;
    setNotice(null);
    const laborMinutes = laborMinutesOf(hours, minutes);
    const answer = await onSave({ technician, finding, laborMinutes, coverage: coverage || undefined });
    setNotice(answer.ok ? { tone: "success", text: "İş kaydı kaydedildi." } : { tone: "danger", text: answer.error });
  };

  const durationRows = (
    <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-3" data-sureler>
      <div>
        <dt className="text-zw-grey-600">Talepten üstlenmeye</dt>
        <dd className="font-semibold">{durations.toAccept !== undefined ? formatMinutes(durations.toAccept) : "—"}</dd>
      </div>
      <div>
        <dt className="text-zw-grey-600">Üstlenmeden bitişe</dt>
        <dd className="font-semibold">{durations.toFinish !== undefined ? formatMinutes(durations.toFinish) : "—"}</dd>
      </div>
      <div>
        <dt className="text-zw-grey-600">Toplam</dt>
        <dd className="font-semibold">{durations.total !== undefined ? formatMinutes(durations.total) : "—"}</dd>
      </div>
    </dl>
  );

  if (!onSave) {
    const row = (label: string, value: React.ReactNode) => (
      <div className="grid grid-cols-[140px_1fr] gap-3 py-1">
        <dt className="text-zw-grey-600">{label}</dt>
        <dd className="font-semibold">{value || "—"}</dd>
      </div>
    );
    return (
      <div className="space-y-3" data-is-kaydi>
        <dl className="text-sm">
          {row("Teknisyen", work?.technician)}
          {row("Tespit", work?.finding && <span className="whitespace-pre-line font-normal">{work.finding}</span>)}
          {row("İşçilik süresi", work?.laborMinutes !== undefined ? formatMinutes(work.laborMinutes) : "")}
          {row("Garanti kararı", work?.coverage ? <span data-garanti-karari={work.coverage}>{COVERAGE_LABELS[work.coverage]}</span> : "Verilmedi")}
        </dl>
        {durationRows}
      </div>
    );
  }

  return (
    <form
      className="space-y-4"
      data-is-kaydi
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-semibold">
          Teknisyen
          <select value={technician} onChange={(e) => setTechnician(e.target.value)} className={`${inputClass} h-11`}>
            <option value="">Seçin</option>
            {options.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          {technicians.length === 0 && <span className="mt-1 block text-xs font-normal text-zw-grey-600">Teknisyen listeniz boş; Zenweld'e bildirin.</span>}
        </label>
        <fieldset>
          <legend className="text-sm font-semibold">İşçilik süresi</legend>
          <div className="mt-1 flex items-center gap-2">
            <input aria-label="Saat" inputMode="numeric" value={hours} onChange={(e) => setHours(e.target.value.replace(/\D/g, ""))} className="h-11 w-20 rounded-md border border-zw-grey-300 px-3" />
            <span className="text-sm">sa</span>
            <input aria-label="Dakika" inputMode="numeric" value={minutes} onChange={(e) => setMinutes(e.target.value.replace(/\D/g, ""))} className="h-11 w-20 rounded-md border border-zw-grey-300 px-3" />
            <span className="text-sm">dk</span>
          </div>
        </fieldset>
      </div>
      <label className="block text-sm font-semibold">
        Tespit
        <textarea value={finding} maxLength={WORK_FINDING_MAX} onChange={(e) => setFinding(e.target.value)} className={`${inputClass} min-h-24 p-3`} placeholder="Arızanın nedeni ve bulunanlar" />
      </label>
      <fieldset data-garanti-secimi>
        <legend className="text-sm font-semibold">Garanti kararı (işin tamamı için)</legend>
        <div className="mt-1 flex flex-wrap gap-4">
          {(["warranty", "paid"] as const).map((c) => (
            <label key={c} className={`inline-flex items-center gap-2 text-sm ${c === "warranty" && blockers.length ? "text-zw-grey-500" : ""}`}>
              <input type="radio" name={`garanti-${request.id}`} value={c} checked={coverage === c} disabled={c === "warranty" && blockers.length > 0} onChange={() => setCoverage(c)} />
              {COVERAGE_LABELS[c]}
            </label>
          ))}
        </div>
        <p className="mt-1 text-xs text-zw-grey-600">Garantili işte müşteriden ücret alınmaz, tutarı Zenweld öder; garanti dışında bütün tutarı müşteri öder.</p>
        {blockers.length > 0 && (
          <ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs font-semibold text-zw-red-700" data-garanti-engeli>
            {blockers.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        )}
      </fieldset>
      {durationRows}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy} className="rounded-md bg-zw-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-zw-red-700 disabled:opacity-50">
          İş kaydını kaydet
        </button>
        {notice && (
          <span role={notice.tone === "danger" ? "alert" : "status"} className={`text-sm font-semibold ${notice.tone === "danger" ? "text-zw-red-600" : "text-zw-success-700"}`}>
            {notice.text}
          </span>
        )}
      </div>
    </form>
  );
}
