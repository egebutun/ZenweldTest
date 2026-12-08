import { dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

const root = dirname(fileURLToPath(import.meta.url));

/** Sunucu kodu: veritabani, oturum ve gizli anahtarlarla calisan moduller. */
const SERVER_MODULES = /^(@\/lib\/server|@zenweld\/db|@zenweld\/auth\/server)(\/|$)/;
const SERVER_FOLDERS = ["apps/zenweld-web/src/lib/server/", "packages/db/", "packages/auth/src/server/"];

function isServerModule(source, filename) {
  if (SERVER_MODULES.test(source)) return true;
  if (!source.startsWith(".")) return false;
  const target = relative(root, resolve(dirname(filename), source)).replaceAll("\\", "/") + "/";
  return SERVER_FOLDERS.some((folder) => target.startsWith(folder));
}

/**
 * Tarayicida calisan dosya ("use client") sunucu kodunu iceri almaz; yalnizca
 * tiplerini alabilir (import type). Sunucu kodu tarayici paketine girmesin
 * diye (kod incelemesi 12. parca; server-only paketinin yerine).
 */
const zenweld = {
  rules: {
    "tarayicida-sunucu-kodu-yok": {
      meta: {
        type: "problem",
        schema: [],
        messages: { server: "Tarayıcıda çalışan dosya sunucu kodunu ({{source}}) içe alamaz; yalnızca tipleri alınır (import type)." },
      },
      create(context) {
        const client = context.sourceCode.ast.body.some((node) => node.type === "ExpressionStatement" && node.directive === "use client");
        if (!client) return {};
        const check = (node) => {
          const source = node.source?.value;
          if (typeof source !== "string" || !isServerModule(source, context.filename)) return;
          if (node.importKind === "type" || node.exportKind === "type") return;
          const specifiers = node.specifiers ?? [];
          if (specifiers.length > 0 && specifiers.every((s) => s.importKind === "type" || s.exportKind === "type")) return;
          context.report({ node, messageId: "server", data: { source } });
        };
        return { ImportDeclaration: check, ExportNamedDeclaration: check, ExportAllDeclaration: check, ImportExpression: check };
      },
    },
  },
};

/**
 * KOD DENETIMI (ESLint)
 *
 * Next.js'in onerdigi kurallar (core-web-vitals + typescript) butun projeye,
 * site ve ortak paketlere birlikte uygulanir. Calistirma: npm run lint.
 * npm run build de once bunu calistirir; hata ya da uyari varsa derleme
 * durur (--max-warnings 0).
 */
const config = [
  {
    // Test raporlari (playwright-report, test-results) uretilen dosyalardir.
    ignores: ["**/node_modules/**", "**/.next/**", "**/.next-db/**", "**/next-env.d.ts", "**/playwright-report/**", "**/test-results/**"],
  },
  ...nextVitals,
  ...nextTypescript,
  {
    settings: { next: { rootDir: "apps/zenweld-web/" } },
    plugins: { zenweld },
    rules: {
      "zenweld/tarayicida-sunucu-kodu-yok": "error",
      // Turkce metinlerde kesme isareti cok sik gecer (Kaydet'e, POS'un);
      // metin icinde ' serbest, digerleri yasak kalir.
      "react/no-unescaped-entities": ["error", { forbid: [">", '"', "}"] }],
      // Yalnizca eski pages/ klasoru icindir; bu projede pages/ yok (app/ kullanilir).
      // Acik kalinca kokten calistirmada uyari verir, derlemede calismaz.
      "@next/next/no-html-link-for-pages": "off",
      // Next 16 ile gelen kural: efekt icinde setState. Bu projede bilerek
      // kullanilir: sepet, favoriler, teklif listesi, oturum ve cerez tercihi
      // tarayici deposundan sayfa acildiktan SONRA okunur (sunucu ciktisi ile
      // ilk cizim ayni kalsin). Bu bilesenler veri sunucuya tasinirken yeniden
      // yazilacak (docs/YAPILACAKLAR.md › Next.js 16).
      "react-hooks/set-state-in-effect": "off",
    },
  },
  {
    // Unutulmus await (sozu beklenmeyen islem): sunucu kodunda veritabani
    // yazimi sessizce atlanmasin. Tip bilgisi gerektirdigi icin yalnizca
    // sunucu kodunda acik (butun projede lint suresi cok uzar). Bilerek
    // beklenmeyen islem "void" ile isaretlenir.
    files: [
      "packages/db/src/**/*.ts",
      "packages/auth/src/server/**/*.ts",
      "apps/zenweld-web/src/lib/server/**/*.ts",
      "apps/zenweld-web/src/app/api/**/*.ts",
    ],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: root } },
    rules: { "@typescript-eslint/no-floating-promises": "error" },
  },
  {
    // Sitede baglanti icin components/common/Link kullanilir: sayfayi
    // ekranda gorunce degil, uzerine gelince ya da dokununca onceden
    // indirir (docs/SEO.md › 18, madde 9).
    files: ["apps/zenweld-web/src/**/*.tsx"],
    ignores: ["apps/zenweld-web/src/components/common/Link.tsx"],
    rules: {
      "no-restricted-imports": [
        "error",
        { paths: [{ name: "next/link", message: "Sitede @/components/common/Link kullanılır (önceden yükleme kuralı)." }] },
      ],
    },
  },
];

export default config;
