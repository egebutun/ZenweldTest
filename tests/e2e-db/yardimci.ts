import { writeFile } from "node:fs/promises";
import type { APIRequestContext, Cookie, Locator, Page } from "@playwright/test";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { isInWarehouse, salePriceExVat, warehouseStockMap, type Product, type WarehouseStockRow } from "@zenweld/data";
import { priceWithVat } from "@zenweld/utils";
import { readCatalog, readWarehouseStock } from "../../packages/db/src/read";
import * as schema from "../../packages/db/src/schema";
import { demoAccount, expect, field, newVisitor, test } from "../e2e/yardimci";

/**
 * VERITABANI MODUNUN TARAYICI TESTLERI ICIN ORTAK PARCALAR
 *
 * Testler npm run test:e2e:db ile calisir (scripts/e2e-db.mts): site test
 * veritabanindan (TEST_DATABASE_URL) okur. Testler beklenen degerleri ayni
 * veritabanindan ve sitenin kendi kurallariyla (packages/data) hesaplar.
 */
export { expect, newVisitor, test };

/**
 * Giris sayfasindaki formla oturum acar; sonucu cagiran denetler. Yalnizca
 * sayfanin formu doldurulur: alt bilgideki bulten kutusu da e-posta alanidir.
 */
export async function loginViaForm(page: Page, email: string, password: string): Promise<void> {
  await page.goto("/giris");
  const form = page.locator("main form").filter({ has: page.locator("input[type=password]") });
  await form.locator("input[type=email]").fill(email);
  await form.locator("input[type=password]").fill(password);
  await form.locator("button[type=submit]").click();
}

let pool: Pool | undefined;

export function database(): Pool {
  pool ??= new Pool({ connectionString: process.env.TEST_DATABASE_URL });
  return pool;
}

export async function closeDatabase(): Promise<void> {
  await pool?.end();
  pool = undefined;
}

export async function sql<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  return (await database().query(text, params)).rows as T[];
}

/** Katalog ve Zenweld depo stogu, sitenin okudugu sekliyle. */
export async function catalog() {
  const db = drizzle(database(), { schema });
  return { ...(await readCatalog(db)), warehouseStock: await readWarehouseStock(db) };
}

/** Musterinin odeyecegi fiyat (KDV dahil, kampanyali) ve stok durumu; secenek verilirse o secenegin. */
export function expectedOffer(product: Product, stock: WarehouseStockRow[], now = new Date(), variantId?: string) {
  const variant = product.options?.variants.find((v) => v.id === variantId);
  const priceExVat = product.priceExVat + (variant?.priceDeltaExVat ?? 0);
  return {
    price: priceWithVat(salePriceExVat({ ...product, priceExVat }, now), product.vatRate),
    inStock: isInWarehouse(product, warehouseStockMap(stock), variantId),
  };
}

type Offer = { price?: number; availability?: string; url?: string };

/**
 * Urun sayfasinin arama motoruna verdigi fiyat ve stok bilgisi (yapisal
 * veri). Secenekli urunde (ProductGroup) her secenegin teklifi `variants`'ta
 * (secenek kimligi linkteki ?secenek= degeri).
 */
export async function offerOnPage(request: APIRequestContext, path: string) {
  const html = await (await request.get(path)).text();
  const data = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)]
    .map((m) => JSON.parse(m[1]) as { "@type"?: string; offers?: Offer; hasVariant?: { offers: Offer }[] })
    .find((d) => d["@type"] === "Product" || d["@type"] === "ProductGroup");
  const variants = (data?.hasVariant ?? []).map((v) => ({
    id: new URL(v.offers.url ?? "", "http://site").searchParams.get("secenek") ?? "",
    price: v.offers.price,
    availability: v.offers.availability,
  }));
  return { price: data?.offers?.price, availability: data?.offers?.availability, variants };
}

/**
 * Adresin sunucudan aldigi ilk cevap, yonlendirme izlenmeden: eski link
 * kalici yonlendirmeyle (301) bugunku adrese gider (KARARLAR K-120).
 */
export async function firstAnswer(request: APIRequestContext, path: string) {
  const response = await request.get(path, { maxRedirects: 0 });
  const location = response.headers()["location"];
  const target = location ? new URL(location, "http://site") : undefined;
  return { status: response.status(), location: target && target.pathname + target.search };
}

/** Seceneksiz, stokta bir urun ve musterinin odeyecegi fiyat (satin alma testleri). */
export async function plainProductInStock() {
  const { products, warehouseStock } = await catalog();
  const product = products.find(
    (p) => p.active && !(p.options?.variants.length ?? 0) && expectedOffer(p, warehouseStock).inStock,
  );
  if (!product) throw new Error("Test için seçeneksiz, stokta bir ürün yok.");
  return { product, offer: expectedOffer(product, warehouseStock) };
}

/** Siteyi beklemeden yeniler (Asama 3.6; anahtari scripts/e2e-db.mts verir). */
export async function refreshSite(request: APIRequestContext, kinds?: string[]): Promise<void> {
  const response = await request.post("/api/yenile", {
    headers: { authorization: `Bearer ${process.env.REVALIDATE_SECRET}` },
    data: kinds ? { kayitlar: kinds } : {},
  });
  expect(response.status()).toBe(200);
}

/**
 * SAP stok okumasi (deneme kaynagi): satirlar deneme dosyasina yazilir, sonra
 * okuma ucu cagrilir (anahtari ve dosyanin yolunu scripts/e2e-db.mts verir).
 */
export async function sapStockRead(
  request: APIRequestContext,
  lines: { code: string; name?: string | null; quantity: number | string }[] | string,
  options: { force?: boolean } = {},
) {
  const csv = typeof lines === "string" ? lines : ["kod;ad;miktar", ...lines.map((l) => `${l.code};${l.name ?? ""};${l.quantity}`)].join("\n");
  await writeFile(process.env.SAP_STOK_DOSYASI!, csv);
  const response = await request.post("/api/sap/stok", {
    headers: { authorization: `Bearer ${process.env.CRON_SECRET}` },
    data: options.force ? { zorla: true } : {},
  });
  return { status: response.status(), body: (await response.json()) as Record<string, unknown> };
}

/** Yeni bireysel uye (sunucuda kayit; oturum istegin baglamina acilir). */
export async function registerMember(request: APIRequestContext, email: string, password: string): Promise<void> {
  const answer = await request.post("/api/uyelik/kayit", {
    data: { role: "individual", email, password, firstName: "Deneme", lastName: "Üye", phone: "05551112233" },
  });
  expect(answer.status()).toBe(200);
}

/**
 * Uyenin e-postasi dogrulanmis sayilir (KARARLAR K-184). Dogrulama akisinin
 * kendisi tests/e2e-db/uyelik.spec.ts'te denenir; garanti gibi e-postaya
 * bagli bilgileri deneyen testler bununla dogrulanmis uyeye gecer.
 */
export async function markEmailVerified(email: string): Promise<void> {
  await sql("UPDATE users SET email_verified_at = now() WHERE lower(email) = lower($1)", [email]);
}

/** Panelin oturum cerezi (apps/zenweld-web › lib/server/session-cookie.ts › SESSION_COOKIES.admin). */
const PANEL_COOKIE = "zw_panel";
let panelCookie: Cookie | undefined;

/** Bu sayfanin tarayicisinda gecerli bir panel oturumu var mi. */
const panelSessionAlive = async (page: Page) => ((await (await page.request.get("/api/yonetim/oturum/ben")).json()) as { user: unknown }).user != null;

/**
 * PANEL OTURUMU (kod incelemesi 11.7)
 *
 * Yonetici bir kez, arayuzden degil API ile giris yapar; oturum cerezi
 * testler boyunca kullanilir (her testte arayuzden giris yapilmaz). Oturum
 * gecersizse (bir test cikis yapti, hesap askiya alindi ya da kilitlendi)
 * yeniden giris yapilir. Sayfa panelin ana sayfasinda acilir. Girisin
 * kendisini deneyen testler (panel.spec.ts) arayuzden girer; girisin
 * islem kaydina yazildigini deneyen test { fresh: true } ile yeni giris
 * yapar.
 */
export async function panelLogin(page: Page, options: { fresh?: boolean } = {}): Promise<void> {
  const context = page.context();
  if (panelCookie && !options.fresh) await context.addCookies([panelCookie]);
  if (options.fresh || !panelCookie || !(await panelSessionAlive(page))) {
    const answer = await page.request.post("/api/yonetim/oturum/giris", { data: demoAccount("Yönetici") });
    expect(answer.status(), "panel girişi (README'deki yönetici hesabı)").toBe(200);
    panelCookie = (await context.cookies()).find((c) => c.name === PANEL_COOKIE);
    if (!panelCookie) throw new Error(`Panel oturum çerezi (${PANEL_COOKIE}) alınamadı.`);
  }
  await page.goto("/yonetim");
  await expect(page.getByRole("button", { name: "Çıkış" })).toBeVisible();
}

/**
 * Kayittan sonraki ekran yenilemesini (router.refresh: sayfanin _rsc
 * istegi) birakilana kadar bekletir. Yavas baglantidaki gibi: kayittan hemen
 * sonra yapilan duzeltmenin, gec gelen yenilemeyle ezilmedigi denenir.
 */
export async function holdRefresh(page: Page, pathname: string): Promise<() => void> {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route(
    (url) => url.pathname === pathname && url.searchParams.has("_rsc"),
    async (route) => {
      await held;
      await route.continue();
    },
  );
  return release;
}

/**
 * Panel formundaki alan, etiketin durdugu satirdan: etiketi alana bagli
 * olmayan formlar icin (etiket metni icerir; tam eslesme gerekmez).
 * Etiketi bagli alanlar icin e2e/yardimci › field.
 */
export function rowField(scope: Page | Locator, label: string): Locator {
  const page = "goto" in scope ? scope : scope.page();
  return scope
    .locator("div")
    .filter({ has: page.locator("label", { hasText: label }) })
    .last()
    .locator("input, textarea, select")
    .first();
}

/** Teknik servis paneline giris (hesap README'deki tablodan; serviceAccount). */
export async function serviceLogin(page: Page, account: { username: string; password: string }): Promise<void> {
  await page.goto("/teknik-servis/giris");
  await field(page, "Kullanıcı adı").fill(account.username);
  await field(page, "Şifre").fill(account.password);
  await page.getByRole("button", { name: "Giriş Yap" }).click();
  await expect(page).toHaveURL(/\/teknik-servis\/?$/);
}

/** Demo uyesiyle giris (hesap README'deki tablodan); verilmezse bireysel uye. */
export async function memberLogin(page: Page, role: "Bireysel" | "Kurumsal" = "Bireysel"): Promise<void> {
  const { email, password } = demoAccount(role);
  await page.goto("/giris");
  // Yalnizca sayfanin formu: alt bilgideki bulten kutusu da e-posta alanidir.
  const form = page.locator("main form").filter({ has: page.locator("input[type=password]") });
  await form.locator("input[type=email]").fill(email);
  await form.locator("input[type=password]").fill(password);
  await form.locator("button[type=submit]").click();
  await expect(page).toHaveURL(/\/hesabim/);
}

/** Sayfa kaynagindaki (tarayiciya giden veri) bir alanin kac kez gectigi. */
export function countInPayload(html: string, key: string): number {
  return html.split(`\\"${key}\\":`).length - 1;
}
