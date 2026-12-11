import { readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import type { APIRequestContext, Browser } from "@playwright/test";
import { demoAccount, serviceAccount } from "../e2e/yardimci";
import { expect, newVisitor, test } from "./yardimci";

/**
 * SUNUCU UCLARININ YETKI DENETIMI, VERITABANI MODU (kod incelemesi 11.6)
 *
 * Test, `apps/zenweld-web/src/app/api` altindaki yazma uclarini (POST, PUT,
 * PATCH, DELETE) kendisi sayar; yeni bir uc ya da yeni bir islem adi
 * (`[islem]` gibi degisken parcalarin degerleri: islem tablosunun anahtarlari,
 * `islem === "..."`, `switch (islem)`, `[...].includes(islem)`) kendiliginden
 * kapsama girer. Varsayilan kural: uc oturum ister.
 *
 * - Oturum isteyen uc: cerezsiz istek 401, baska siteden gelen istek 403.
 * - Herkese acik uc (PUBLIC; giris, kayit, formlar): baska siteden gelen
 *   istek 403. Cerezsiz istek kayit yapabileceginden gonderilmez.
 * - Zamanlanmis is ucu (BEARER): anahtarsiz ve yanlis anahtarla 401.
 * - Baska turden oturum gecmez (kod incelemesi 8c): servis hesabi panel
 *   uclarini, uye servis ve panel uclarini cagiramaz (401).
 *
 * Herkese acik bir uc eklenince bu listelere nedeniyle yazilir; yazilmazsa
 * test onu oturum isteyen uc sayar ve duser. Okuma uclari (GET) burada
 * denenmez.
 */

const API_DIR = resolve(__dirname, "../../apps/zenweld-web/src/app/api");
const WRITE_METHODS = ["POST", "PUT", "PATCH", "DELETE"] as const;
const OTHER_SITE = { origin: "https://baska-site.example" };

/** Oturum acmadan kullanilan uclar: yalnizca baska siteden gelen istek reddedilir. */
const PUBLIC: Record<string, string> = {
  "POST /api/formlar/teklif": "Teklif Al formu (üyelik isteğe bağlı)",
  "POST /api/formlar/servis": "servis talebi formu (üyelik isteğe bağlı)",
  "POST /api/formlar/garanti": "garanti kaydı formu (üyelik isteğe bağlı)",
  "POST /api/formlar/garanti-fatura": "garanti kaydına fatura gönderme (kayıt koduyla)",
  "POST /api/formlar/yorum": "ürün yorumu formu (üyelik isteğe bağlı)",
  "POST /api/formlar/servis-onay": "müşterinin ücret onayı (talep koduyla; K-153)",
  "POST /api/siparis/kupon": "sepette kupon denetimi (üye olmayan da dener)",
  "POST /api/uyelik/giris": "üye girişi",
  "POST /api/uyelik/kayit": "üyelik kaydı",
  "POST /api/uyelik/cikis": "çıkış (oturum yoksa bir şey yapmaz)",
  "POST /api/uyelik/sifre-unuttum": "şifre sıfırlama bağlantısı isteği",
  "POST /api/uyelik/sifre-sifirla": "e-postadaki anahtarla yeni şifre",
  "POST /api/uyelik/eposta-dogrula": "e-postadaki anahtarla e-posta doğrulama (K-184)",
  "POST /api/yonetim/oturum/giris": "panel girişi",
  "POST /api/yonetim/oturum/cikis": "panel çıkışı (oturum yoksa bir şey yapmaz)",
  "POST /api/teknik-servis/oturum/giris": "servis paneli girişi",
  "POST /api/teknik-servis/oturum/cikis": "servis paneli çıkışı (oturum yoksa bir şey yapmaz)",
  "POST /api/teknik-servis/oturum/sifre-unuttum": "servis hesabı şifre sıfırlama isteği",
  "POST /api/teknik-servis/oturum/sifre-sifirla": "e-postadaki anahtarla yeni servis şifresi",
  // Baska siteden gelen istek denetimi kod incelemesi 2.6 ile eklendi.
  "POST /api/bayilik": "bayilik başvurusu formu",
  "POST /api/destek": "destek sorusu formu",
  "POST /api/bildirim": "iletişim formu ve bildirimler",
};

/** Gizli anahtarla (Authorization: Bearer) acilan zamanlanmis is uclari; tarayici cerezi kullanmaz. */
const BEARER: Record<string, string> = {
  "POST /api/yenile": "siteyi beklemeden yenileme (REVALIDATE_SECRET)",
  "POST /api/sap/stok": "SAP depo stoğu okuma (CRON_SECRET)",
  "POST /api/sap/siparis": "siparişleri SAP'a gönderme (CRON_SECRET)",
  "POST /api/sap/seri": "SAP seri numarası okuma (CRON_SECRET)",
  "POST /api/posta/oku": "posta kutusu okuma (CRON_SECRET)",
};

type Endpoint = { method: (typeof WRITE_METHODS)[number]; path: string; key: string };

test("uçların listesi koddan çıkarılır; istisna listelerindeki her uç gerçekten var", () => {
  const keys = new Set(writeEndpoints().map((e) => e.key));
  // Taramanin calistigini gosteren birkac bilinen uc.
  for (const known of ["POST /api/yonetim/katalog/urun", "POST /api/teknik-servis/talep/islem", "POST /api/uyelik/profil", "POST /api/siparis/ver"]) {
    expect(keys, known).toContain(known);
  }
  for (const listed of [...Object.keys(PUBLIC), ...Object.keys(BEARER)]) {
    expect(keys, `${listed} listede ama kodda yok; listeden çıkarın`).toContain(listed);
  }
});

test("oturum isteyen her yazma ucu: çerezsiz istek 401, başka siteden gelen istek 403", async ({ request }) => {
  const guarded = writeEndpoints().filter((e) => !(e.key in PUBLIC || e.key in BEARER));
  expect(guarded.length).toBeGreaterThan(100);
  for (const endpoint of guarded) {
    expect.soft(await status(request, endpoint), `${endpoint.key}: çerezsiz (oturum isteyen uç; herkese açıksa PUBLIC'e yazın)`).toBe(401);
    expect.soft(await status(request, endpoint, OTHER_SITE), `${endpoint.key}: başka siteden`).toBe(403);
  }
});

test("herkese açık uçlar: başka siteden gelen istek 403", async ({ request }) => {
  for (const endpoint of writeEndpoints().filter((e) => e.key in PUBLIC)) {
    expect.soft(await status(request, endpoint, OTHER_SITE), `${endpoint.key}: başka siteden`).toBe(403);
  }
});

test("başka türden oturum geçmez: servis hesabı panel uçlarını, üye servis ve panel uçlarını çağıramaz (401)", async ({ browser }) => {
  const guarded = writeEndpoints().filter((e) => !(e.key in PUBLIC || e.key in BEARER));
  const panel = guarded.filter((e) => e.path.startsWith("/api/yonetim/"));
  const service = guarded.filter((e) => e.path.startsWith("/api/teknik-servis/"));
  expect(panel.length).toBeGreaterThan(50);
  expect(service.length).toBeGreaterThan(5);

  const serviceSession = await signedIn(browser, "/api/teknik-servis/oturum/giris", serviceAccount("Merkez Servis"));
  for (const endpoint of panel) {
    expect.soft(await status(serviceSession.request, endpoint), `${endpoint.key}: servis hesabının oturumuyla`).toBe(401);
  }
  await serviceSession.close();

  const memberSession = await signedIn(browser, "/api/uyelik/giris", demoAccount("Bireysel"));
  for (const endpoint of [...panel, ...service]) {
    expect.soft(await status(memberSession.request, endpoint), `${endpoint.key}: üye oturumuyla`).toBe(401);
  }
  await memberSession.close();
});

test("zamanlanmış iş uçları: anahtarsız ve yanlış anahtarla 401", async ({ request }) => {
  for (const endpoint of writeEndpoints().filter((e) => e.key in BEARER)) {
    expect.soft(await status(request, endpoint), `${endpoint.key}: anahtarsız`).toBe(401);
    expect.soft(await status(request, endpoint, { authorization: "Bearer yanlis-anahtar" }), `${endpoint.key}: yanlış anahtar`).toBe(401);
  }
});

/** Verilen giris ucuyla oturum acilmis yeni tarayici baglami. */
async function signedIn(browser: Browser, path: string, data: Record<string, string>) {
  const context = await newVisitor(browser);
  expect((await context.request.post(path, { data })).status(), `${path} girişi`).toBe(200);
  return context;
}

/** Ucun cevap kodu; govde bos nesne (gecersiz istek: hicbir kayit yazilmaz). */
async function status(request: APIRequestContext, endpoint: Endpoint, headers: Record<string, string> = {}): Promise<number> {
  return (await request.fetch(endpoint.path, { method: endpoint.method, data: {}, headers, maxRedirects: 0 })).status();
}

/* ------------------------------------------------------------------ */
/* Uclarin koddan cikarilmasi                                          */
/* ------------------------------------------------------------------ */

let found: Endpoint[] | undefined;

/** Butun yazma uclari: rota dosyasi basina disa verilen yontemler ve degisken parcalarin degerleri. */
function writeEndpoints(): Endpoint[] {
  if (found) return found;
  const list: Endpoint[] = [];
  for (const file of routeFiles(API_DIR).sort()) {
    const dirs = relative(API_DIR, file).split(sep).slice(0, -1);
    const params = dirs.filter((d) => /^\[[^\]]+\]$/.test(d));
    const source = withoutComments(readFileSync(file, "utf8"));
    // Yalnizca "export (async) function POST(...)" bicimi okunur; baska bicim sessizce atlanmasin.
    if (/export\s+(?:const|let|var)\s+(?:GET|POST|PUT|PATCH|DELETE)\b|\bas\s+(?:POST|PUT|PATCH|DELETE)\b/.test(source)) {
      throw new Error(`${file}: yöntem "export function" dışında bir biçimle verilmiş; testi güncelleyin`);
    }
    for (const method of WRITE_METHODS) {
      const body = methodBody(source, method);
      if (!body) continue;
      if (params.length > 1) throw new Error(`${file}: birden çok değişken parça; testi güncelleyin`);
      const values = params.length ? actionNames(source, body, params[0].slice(1, -1)) : [undefined];
      if (!values.length) throw new Error(`${file} ${method}: işlem adları koddan çıkarılamadı; testi güncelleyin`);
      for (const value of values) {
        const path = `/api/${dirs.map((d) => (d === params[0] ? value : d)).join("/")}`;
        list.push({ method, path, key: `${method} ${path}` });
      }
    }
  }
  found = list;
  return list;
}

function routeFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? routeFiles(join(dir, entry.name)) : entry.name === "route.ts" ? [join(dir, entry.name)] : [],
  );
}

const withoutComments = (source: string) => source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'])\/\/.*$/gm, "$1");
const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Acilan parantezin ({, [, () kapandigi yer. */
function closing(source: string, open: number): number {
  const pairs: Record<string, string> = { "{": "}", "[": "]", "(": ")" };
  const opener = source[open];
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === opener) depth++;
    else if (source[i] === pairs[opener] && --depth === 0) return i;
  }
  return source.length;
}

/** Disa verilen yontemin (export async function POST) govdesi; yoksa bos. */
function methodBody(source: string, method: string): string {
  const match = new RegExp(`export\\s+(?:async\\s+)?function\\s+${method}\\s*\\(`).exec(source);
  if (!match) return "";
  const open = source.indexOf("{", closing(source, match.index + match[0].length - 1));
  return source.slice(match.index, closing(source, open) + 1);
}

/** Nesne kalibinin ({ a: ..., "b-c": ... }) ust duzeydeki anahtarlari. */
function objectKeys(literal: string): string[] {
  const inner = literal.slice(1, -1);
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < inner.length; i++) {
    if ("{[(".includes(inner[i])) depth++;
    else if ("}])".includes(inner[i])) depth--;
    else if (inner[i] === "," && depth === 0) {
      parts.push(inner.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(inner.slice(start));
  return parts.flatMap((part) => {
    const key = /^\s*(?:"([^"]+)"|([A-Za-z_$][\w$]*))\s*:/.exec(part);
    return key ? [key[1] ?? key[2]] : [];
  });
}

/** Degisken parcanin (orn. islem) yontem govdesinde karsilastirildigi butun degerler. */
function actionNames(source: string, body: string, param: string): string[] {
  const exprs = [param, `(await context.params).${param}`];
  for (const alias of body.matchAll(new RegExp(`const\\s+(\\w+)\\s*=\\s*\\(await context\\.params\\)\\.${param}\\b`, "g"))) exprs.push(alias[1]);
  const names = new Set<string>();
  const tableKeys = (literal: string) => objectKeys(literal).forEach((k) => names.add(k));
  for (const expr of exprs.map((e) => `${escapeRegExp(e)}(?![\\w.])`)) {
    for (const m of body.matchAll(new RegExp(`${expr}\\s*[!=]==\\s*"([^"]+)"`, "g"))) names.add(m[1]);
    for (const m of body.matchAll(new RegExp(`"([^"]+)"\\s*[!=]==\\s*${expr}`, "g"))) names.add(m[1]);
    // ["a", "b"].includes(islem)
    for (const m of body.matchAll(new RegExp(`\\]\\s*\\.includes\\(\\s*${expr}\\s*\\)`, "g"))) {
      let depth = 0;
      let i = m.index;
      for (; i >= 0; i--) {
        if (body[i] === "]") depth++;
        else if (body[i] === "[" && --depth === 0) break;
      }
      for (const s of body.slice(i, m.index).matchAll(/"([^"]+)"/g)) names.add(s[1]);
    }
    // switch (islem) { case "a": ... }
    for (const m of body.matchAll(new RegExp(`switch\\s*\\(\\s*${expr}\\s*\\)\\s*\\{`, "g"))) {
      const open = m.index + m[0].length - 1;
      for (const c of body.slice(open, closing(body, open)).matchAll(/case\s+"([^"]+)"\s*:/g)) names.add(c[1]);
    }
    // Islem tablosu: Object.hasOwn(TABLO, islem)
    for (const m of body.matchAll(new RegExp(`Object\\.hasOwn\\(\\s*([A-Z_][A-Z0-9_]*)\\s*,\\s*${expr}\\s*\\)`, "g"))) tableKeys(constObject(source, m[1]));
  }
  // Panel islemleri: runPanelAction(request, TABLO, ...) ya da runPanelAction(request, { ... }, ...)
  for (const m of body.matchAll(/runPanelAction\(\s*request\s*,\s*([A-Z_][A-Z0-9_]*)\s*,/g)) tableKeys(constObject(source, m[1]));
  for (const m of body.matchAll(/runPanelAction\(\s*request\s*,\s*\{/g)) {
    const open = m.index + m[0].length - 1;
    tableKeys(body.slice(open, closing(body, open) + 1));
  }
  return [...names];
}

/** `const TABLO = { ... }` kalibi (tip yazilmis olabilir). */
function constObject(source: string, name: string): string {
  const match = new RegExp(`const\\s+${name}\\b[^=]*=\\s*\\{`).exec(source);
  if (!match) throw new Error(`${name} tablosu bulunamadı; testi güncelleyin`);
  const open = match.index + match[0].length - 1;
  return source.slice(open, closing(source, open) + 1);
}
