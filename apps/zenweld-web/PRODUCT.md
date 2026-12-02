# Product

<!-- impeccable:product-schema 1 -->

> **How this file was written.** Created on 2026-12-02 by `/impeccable init` without an interview: the owner asked for the answers to be inferred from the existing code and docs. Every statement below comes from repository evidence (path in brackets). Lines marked **(assumption)** are inferences that nobody has confirmed yet; correct them here and later design work will follow.

## Platform

web

## Users

- **Tradespeople and small to mid-size workshops in Turkey** buying a welding or cutting machine: the "usta" in a fabrication shop, metal joinery, auto repair, maintenance or site work. Site copy speaks to them directly ("Zenweld kullanan ustaların değerlendirmeleri", `packages/i18n/src/tr.ts`), and search demand is consumer-style ("kaynak makinesi fiyatları", "gazsız gazaltı kaynak makinesi", `docs/SEO.md`). They compare models by amperage, duty and price, then buy online or look for a nearby dealer. **(assumption)** Most arrive from search on a phone; no device or persona research exists in the repo.
- **Corporate and industrial buyers** (shipyards, steel construction, stainless fabrication; `docs/SEO.md`). They register as a corporate member, want an invoice in the company name, and use **Teklif Al** to ask for deferred payment or payment by cheque (`docs/KARARLAR.md` K-25, K-03).
- **Existing owners** who register a warranty, check warranty status, open a service request, or download documents (MSDS, welding guide, batch certificates).
- **Prospective dealers**, who fill in the dealership application form. Dealers, authorised services and administrators are not users of the public site; they work in `/yonetim` and `/teknik-servis`, which are separate surfaces.

## Product Purpose

The site is Zenweld's corporate site, product catalog, online store and after-sales desk in one (`docs/00-BASLA-BURADAN.md`). It does four jobs:

1. Present the catalog in four sections (Ekipmanlar, Güvenlik, Aksesuarlar, Dolgu Metalleri), four levels deep.
2. Sell online to members by card (with instalments) or bank transfer.
3. Route buyers to the sales network: the product page shows dealers that hold the product in stock on a map, and online retailers as cards. Equipment can be requested through Teklif Al.
4. Support owners: warranty registration and lookup, service requests, FAQ, documents, and content (blog, news, events, videos).

**(assumption)** Success means a visitor finds the right machine and leaves with a way to get it (cart, stocked dealer, online retailer or quote), and an owner completes warranty or service steps without phoning.

## Positioning

"Küresel kaynak teknolojisini Türkiye'de üreten çözüm ortağınız" (`packages/data/src/seed/company.seed.ts`, the owner's own text per K-160). An Istanbul-based Turkish brand with 25+ years in the trade, Shenzhen Jasic's distributor and OEM partner since 2012, its own production and service site in İzmir, and a national dealer and service network. Machines carry a 24-month warranty, extended by 12 months with online registration (K-139).

What a neighbouring brand could not copy by changing a logo: the product page tells the buyer which physical dealers have that exact product in stock today, next to an online purchase option and a quote route.

## Operating Context

- **Turkish only.** The single English phrase is "Hot Sale", kept on purpose (K-01).
- Prices are shown with and without KDV; instalments up to 12 months; free shipping above ₺5.000; 14-day return right (`tr.ts` trust strip).
- Search is the main way in, and site speed is a standing priority (K-83). Videos load only when the visitor presses play (K-125).
- Two running modes with the same screens: demo mode (data in the browser, the published preview) and database mode (PostgreSQL, real membership). Payment provider, e-mail service and SAP are not connected yet.
- Legal context: KVKK notices on forms, a cookie banner with accept, reject and settings (K-49), consent boxes that start unchecked (K-48), and the distance-selling checkbox at checkout.

## Capabilities and Constraints

Confirmed functionality: catalog with filters and variants (up to three options per product); campaigns, including a "Flaş İndirim" treatment at 25% and above; coupons; cart and checkout for members; quotes for equipment; warranty, service request and status tracking; dealer and service map; document library; blog, news, events, videos; site search (⌘K); a first-visit welcome overlay; member account area.

Decisions already taken by the owner that design work must respect (`docs/KARARLAR.md`):

- **K-02** No wording that calls the site a demo.
- **K-08, K-09, K-10, K-44** No "Zenweld" inside product names, no welding-method labels, no "featured" flags on products or events.
- **K-26** No Teklif Al or "add to quote" button on product pages or in the mobile menu.
- **K-43** News has no headline story; cards are uniform and news images are never cropped.
- **K-45, K-47** The home page section order is fixed: hero, trust strip, category cards, Force strip, Jasic strip, Hot Sale, product-finder band, dealer map, videos, Neden Zenweld, reviews, quote and dealer cards, FAQ, blog. The hero has at most five slides, managed from the panel.
- **K-114, K-115** The Force page stays plain and light: no sparks, blinking lines, counters, sequence numbers or "scroll" prompts, only a soft fade on scroll. No "find a dealer" button there; the Force dealer mark appears only on the Force map.
- **K-160** Hakkımızda uses the owner's text word for word, in a fixed section order, with the owner's photos and no closing call to action.
- **K-131** The technical-service panel has its own look, separate from the site and the admin panel.
- **K-46** "%100 Yerli Üretim" is not claimed anywhere.

Explicitly undecided: the final visual design. `docs/KARARLAR.md` K-102 and `docs/YAPILACAKLAR.md` ("Sitenin tasarımı — sahibi yapacak") say today's colours, layout, type and effects are provisional and the owner will set the real design later. The hero, dealer map and Force page are named as redesign candidates.

## Brand Commitments

- Name **Zenweld**; wordmark with crown in brand red for light backgrounds and a white version for dark ones (`apps/zenweld-web/public/images/brand/`).
- Brand red **#B82429**, the colour of the logo (`packages/ui/src/theme.css`).
- **Force** is a named series with its own page and menu entry; other series are Ultimate, Evomig, Multicut and the Jasic laser range.
- Voice: formal "siz", polite imperatives, short factual sentences, almost no exclamation marks. Buttons are in Title Case and rendered uppercase; "STOKTA YOK" is capitals (`tr.ts`).

## Evidence on Hand

Real: 35 equipment products with names, SAP codes, warranty and options (K-71, K-72); product photos for part of the range, with four real Force photos (K-77); category drawings used when a product has no photo; news covers from the old site; the Hakkımızda text and photos (K-160); the sales representative list; event listings; five YouTube Shorts of the Y300 QCW.

Sample or missing, and not to be presented as fact by future work:

- Prices are placeholders ("999.999 ₺ + KDV", K-73); product descriptions, specs and box contents are samples.
- Customer reviews are demo data (`packages/data/src/seed/reviews.seed.ts` says so).
- Blog bodies are lorem ipsum with placeholder covers; the "Neden Zenweld" descriptions are lorem ipsum; the "Ödüllü Marka" claim has no source in the repo.
- The hero workshop photo is not Zenweld's own.
- Güvenlik, Aksesuarlar and Dolgu Metalleri have no products (K-78).
- No certificates (CE, ISO) are published; batch certificate files do not exist yet.
- Network size is stated three ways: "29+" (trust strip), "30'u aşkın" (dealer section) and "150+ bayi, ~65 servis" (Hakkımızda). `docs/YAPILACAKLAR.md` already lists this for checking.

## Product Principles

**(assumption)** Derived from the decisions and docs above, not stated by the owner in these words.

1. **Help the buyer choose before asking them to buy.** Specs, highlights, filters and the selector exist so a tradesperson can match a machine to the job.
2. **Every product page ends in a way to get the product.** Cart, stocked dealer, online retailer or quote; never a dead end.
3. **After-sales is part of the product.** Warranty, service and documents are first-class destinations, not footer links.
4. **Speed is a feature.** Nothing decorative may cost load time on a phone.
5. **Say only what is true.** Sample content is replaced with real content; it is not dressed up.

## Accessibility & Inclusion

No standard has been adopted: `docs/YAPILACAKLAR.md` lists accessibility as "önerilen, zorunlu değil", with open items for a skip link, visible focus, 44 × 44 px touch targets and 4.5:1 text contrast. **(assumption)** WCAG 2.1 AA is used as the working yardstick for audits until the owner sets a target.
