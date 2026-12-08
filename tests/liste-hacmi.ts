import type { MachineSerial, Order, User, WarrantyRecord, ZenweldDatabase } from "@zenweld/data";

/**
 * PANEL LISTELERININ SAYFALAMA TESTLERI ICIN KAYIT HACMI
 *
 * Ornek veride her durumdan bir kayit vardir (sahibinin karari); panel
 * listeleri 50'ser sayfalandigi icin sayfalama testleri 50'den fazla kayit
 * ister. Bu kayitlar ornek veriye girmez: demo modunda test tarayiciya
 * ekler (tests/e2e/panel-listeler.spec.ts), veritabani modunda test
 * veritabani kurulurken eklenir (scripts/e2e-db.mts).
 *
 * Kopyalar gecmis yila tarihlenir: bu yilin kayit numaralarini, panelin
 * "son 1 ay" sayilarini ve bugunku isleri degistirmez. Garantilerin hepsi
 * bitmistir (garanti listesindeki "Süresi dolmuş" suzgeci de denenir).
 * Her garanti kaydinin makinesinin SAP seri numarasi da eklenir (Seri
 * Numaralari listesinin sayfalamasi; kopyalanan kaydin makinesi gibi
 * bayiye satilmis).
 */
export const LIST_VOLUME = 60;

const YEAR = "2024";

function copy<T>(source: T | undefined, what: string): T {
  if (!source) throw new Error(`Liste hacmi: örnek veride kopyalanacak ${what} yok.`);
  return JSON.parse(JSON.stringify(source)) as T;
}

/** Ornek veriye LIST_VOLUME siparis, garanti kaydi ve uye ekler (verilen kaydi degistirir). */
export function addListVolume(db: ZenweldDatabase): void {
  const order = db.orders.find((o) => o.status === "delivered");
  const warranty = db.warranties.find((w) => !w.proof);
  const member = db.users.find((u) => u.role === "individual" && u.status === "active");
  const serial = db.machineSerials.find((m) => m.serialNumber === warranty?.serialNumber);
  for (let i = 1; i <= LIST_VOLUME; i++) {
    const n = String(i).padStart(2, "0");
    // Gecerli bir an (dakika 59'u gecince saat ilerler); her kopyanin ani ayri.
    const at = new Date(Date.UTC(Number(YEAR), 2, 1 + (i % 28), 10, i)).toISOString();

    // Kopyalar kendi uyelerinindir: demo hesaplarin Hesabim sayfalari degismez.
    const u: User = copy(member, "bireysel üye");
    u.id = `u-hacim-${n}`;
    u.email = `hacim-${n}@example.com`;
    u.firstName = "Hacim";
    u.lastName = n;
    u.passwordHash = "";
    u.createdAt = at;
    // Ikisinden biri kurumsal: rol suzgeci de sayfalamayla denenir.
    if (i % 2 === 0) Object.assign(u, { role: "business", companyName: `Hacim ${n} Ltd. Şti.`, taxOffice: "Kadıköy", taxNumber: `10000000${n}` });
    db.users.push(u);
    const name = `${u.firstName} ${u.lastName}`;

    const o: Order = copy(order, "teslim edilmiş sipariş");
    o.id = `o-hacim-${n}`;
    o.code = `SIP-${YEAR}-${String(i).padStart(5, "0")}`;
    o.userId = u.id;
    o.email = u.email;
    o.customerName = name;
    o.shippingAddress = { ...o.shippingAddress, fullName: name };
    o.invoice = { type: "individual", fullName: name, tcKimlikNo: "10000000146", address: o.shippingAddress };
    o.createdAt = at;
    o.updatedAt = at;
    o.termsAcceptedAt = at;
    o.history = o.history.map((e) => ({ ...e, at }));
    if (o.shipment) o.shipment = { ...o.shipment, shippedAt: at, deliveredAt: at };
    if (o.payment.paidAt) o.payment = { ...o.payment, paidAt: at };
    delete o.coupon;
    db.orders.push(o);

    const w: WarrantyRecord = copy(warranty, "eski garanti kaydı");
    w.id = `w-hacim-${n}`;
    w.serialNumber = `ZW-${YEAR}-7000${n}`;
    w.ownerName = name;
    w.email = u.email;
    w.registeredAt = at;
    w.expiresAt = `${Number(YEAR) + 1}-03-01`;
    db.warranties.push(w);

    const m: MachineSerial = copy(serial, "eski garanti kaydının seri numarası");
    m.id = `ms-hacim-${n}`;
    m.serialNumber = w.serialNumber;
    m.soldAt = at.slice(0, 10);
    m.createdAt = at;
    db.machineSerials.push(m);
  }
}
