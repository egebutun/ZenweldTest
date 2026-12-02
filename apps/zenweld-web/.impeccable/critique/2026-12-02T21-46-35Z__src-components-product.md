---
target: Catalog and product pages
p3_count: 9
url: "http://localhost:3000/ekipmanlar"
pr: 
title: "Catalog and product pages"
total_score: 25
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 5
p2_count: 21
heuristics: [{"n":1,"score":3},{"n":2,"score":3},{"n":3,"score":3},{"n":4,"score":2},{"n":5,"score":3},{"n":6,"score":2},{"n":7,"score":3},{"n":8,"score":2},{"n":9,"score":2},{"n":10,"score":2}]
target_identity: "file:/home/user/zenweldtest/apps/zenweld-web/src/components/product"
timestamp: 2026-12-02T21-46-35Z
slug: src-components-product
---
Method: dual-agent (A: isolated design-review sub-agent · B: isolated detector sub-agent)

> Target: catalog hubs, group and category listings, product pages, search results and the product selector; components in src/components/product and src/components/dealers. Review run on 2026-12-02 against a local production build in demo mode, at desktop (1440 px) and phone (390 px) plus the extra widths named below. Review only: no site code was changed.
> Finding IDs carry the area letter (C1, C2, …) and match the consolidated report given to the owner. Evidence paths that start with `$S/` are screenshots and scripts from the review session's scratch folder; they were not committed.
> Shortened to fit the 64 KB saved-report limit: screenshot evidence lines of P3 findings removed; screenshot evidence lines removed; dimension and suggested-command lines removed; detail blocks of P3 findings removed (they remain in the All Findings table). The complete reviewer report is kept in the project files folder under `design-review-2026-12-02/`.

# Assessment A: Catalog and product detail (A2)

Reviewer scope: `/ekipmanlar`, `/aksesuarlar`, `/ekipmanlar/kaynak-makineleri`, all eight equipment category listings (MIG in depth), the empty listings `/aksesuarlar/mig-aksesuarlari/mig-torclari` and `/dolgu-metalleri/mig-telleri/karbonlu-celik-mig-telleri`, product pages `evomig-405-p`, `forcemig-200`, `ultimate-320-thp-ipanel`, `y300-qcw`, `jasic-ls-20000f-lazer-temizleme`, `forcearc-200-mma` (flash discount) and `uv-5` (out of stock), `/arama?q=mig` (plus empty and no-result queries) and `/urun-secici` (walked to results twice). Components read: `components/product/*`, `components/dealers/DealerFinder.tsx`, `components/common/{Breadcrumbs,Pager}.tsx`, `app/(site)/{urun/[slug],arama,urun-secici}`, `packages/ui` Button, Badge, Tabs, Modal, FlashFrame, ProductImage, `theme.css`.

Viewports checked: 1440 and 390 (all baseline slices), plus my own 1280×800, 1024×768, 820×1180 and 360×740 captures of the MIG listing and the Evomig product page.

Extra states captured in `$S/work/A2/` (prefix `d-` desktop, `m-` mobile): card hover, keyboard focus sequence on a card and on the product page, filters applied (one, two, three), sort, quick-add panel, add-to-cart feedback on card and on product page, stale confirmation after variant change, dealer modal (desktop and mobile, with a dealer selected), all five product tabs, flash card at three points in time and with reduced motion, out-of-stock card and product page, mobile filter sheet, mobile search "Sayfalar" section, no-result search, selector steps and results.

Not verifiable here: map tiles did not load in this environment (grey map background in `d-pdp-dealer-modal.png`), so the map's visual quality is `unverified`. Video thumbnails did not appear on `y300-qcw`, so the gallery's video state is `unverified`.

## Design specificity verdict

Half authored, half template. What belongs to this product: the purchase block that pairs a cart button with "Stoktaki Bayileri Gör" and a row of online retailers that stock the exact variant; a variant picker in trade terms (Soğutma, Torç Uzunluğu, Ara Paket Uzunluğu) that rewrites the SAP code live; KDV dahil and hariç on every price; the category drawings, which are the one piece of visual language that says "welding" rather than "shop". Take those away and the hub, group, listing, search and product pages are a neutral white card grid with a grey page band that an electronics or power-tool store could wear without a single change. The condensed uppercase display type carries the industrial tone on page titles, then disappears at product level, where names are mixed case and the page's own H1 is the same size as its price. The differentiator named in PRODUCT.md (dealers that hold this product today) is present in function but is drawn as a secondary outline button that opens a modal titled like the general dealer finder. The most distinctive thing the page can say is said most quietly.

## Heuristic scores

| # | Heuristic | Score | Key issue | Next point |
|---|---|---|---|---|
| 1 | Visibility of system status | 3 | Applied filters have no summary, the mobile button count is ambiguous, the product-page confirmation goes stale | C9, C17, C18 → 4 |
| 2 | Match between system and real world | 3 | Dealer modal and selector speak in generic or search wording, not the buyer's situation | C1, C4, C30 → 4 |
| 3 | User control and freedom | 3 | Mobile filter sheet does not hold the page still; flames cannot be stopped | C19, C10 → 4 |
| 4 | Consistency and standards | 2 | Three add-to-cart feedback patterns, two price typefaces, heading scale inverted on the product page, hub equals group | C9, C12, C13, C20, C35 → 3 |
| 5 | Error prevention | 3 | Stale "Sepete eklendi" after changing variant; "(9)" read as filter count | C9, C18 → 4 |
| 6 | Recognition rather than recall | 2 | Comparing machines needs memory: one card per phone screen, no stock count on the page, category names in hubs are not links | C1, C2, C20 → 3 |
| 7 | Flexibility and efficiency of use | 3 | Search has no type shortcuts, sort or filters; listing has no compact view | C5, C2 → 4 |
| 8 | Aesthetic and minimalist design | 2 | Flames, a red chat pill over the buy buttons, vague trust badges, large voids on the product page | C10, C11, C15, C16 → 3 |
| 9 | Help users recognize and recover from errors | 2 | Dead ends: selector zero result, empty category, out-of-stock, no-result search without links | C4, C3, C21, C30 → 3 |
| 10 | Help and documentation | 2 | No purchase facts at the price, generic FAQ and warranty tabs, filter and variant terms unexplained | C16, C33 → 3 |

**Total: 25 / 40. Band: Acceptable** (significant improvements needed before users are happy).

## Cognitive load

Three checklist failures and one borderline: moderate.

- **Visual hierarchy (fail, product page).** Product name, price and the "İLGİLİ ÜRÜNLER" heading are all 30 px Barlow Condensed bold; the section heading is uppercase and looks heavier than the product's own name (C12).
- **Minimal choices (fail, purchase point).** Below the price the buyer sees at once: quantity, Sepete Ekle, favourite, Stoktaki Bayileri Gör, six or seven equal-weight retailer cards, a "Bize yazın" block and a floating "Ürün Desteği" pill. That is ten or more options for the single question "how do I get this machine".
- **Working memory (fail, comparison).** On a phone one product fills the screen (623 px card). There is no compare view and card highlights repeat across products, so comparing two MIG machines means opening each page and remembering the spec table (C2).
- **Single focus (borderline).** One red primary button per screen is respected, but the red chat pill sits on top of the purchase controls at common viewport sizes (C11).
- Pass: chunking, grouping, one thing at a time (selector steps, quick-add panel), progressive disclosure (tabs, quick add).

Decision points with more than four visible options: variant picker on Evomig (seven buttons in three groups; acceptable because grouped and labelled); MIG filter panel (sort plus seven checkboxes in three groups; acceptable); purchase block (ten or more, not grouped; see above); search "Sayfalar" (26 undifferentiated tiles; C5).

## Emotional journey

- **Arrival on a category (steady).** Clear title, real product photos, prices visible. Reads as a competent store.
- **Scanning cards (flat, then tiring on a phone).** Cards are orderly but each one says nearly the same three things. On a phone the list becomes a long corridor.
- **Product page, first screen (good on desktop).** Photo left, name, options, price, one red button. With three option groups at 1280×800 the red button falls under the fold.
- **Decision moment (valley).** The price sits alone. Nothing nearby says instalments, shipping, return right or delivery, which the home page trust strip does say. In their place: "Sanayinin Tercihi", "Ödüllü Marka", "Kolay Destek". This is the highest-stakes moment in the cluster and it has the least reassurance.
- **Add to cart (small peak).** Green confirmation with "Sepete Git" is calm and clear. The header badge updates.
- **Looking for a dealer (missed peak).** This should be the moment the site feels different from every other store. It opens a modal with the generic dealer-finder title and "18 nokta bulundu".
- **Out of stock (valley).** The biggest element on the page becomes a washed-out red "STOKTA YOK"; the fact that dealers and five online shops have it stays in small print below.
- **End of page (weak ending).** Reviews, four more full-size cards, then a 900 px footer. On a phone the last third of the page is other products.

## What is working

1. **The variant picker.** Each option is a labelled row of chips; the selected chip has a red border and tinted fill, unavailable combinations are dashed and explained; SAP code, photo, spec table and the address (`?secenek=`) follow the selection (`d-pdp-variant-su-10m.png`, `VariantPicker.tsx:44-50`). A buyer can send a colleague a link to the exact configuration.
2. **Quick add from a listing.** Pressing "Sepete Ekle" on a product with options opens a compact panel with the same picker, price and stepper, then returns the buyer to the list with a green confirmation and an updated cart badge (`d-cat-quickadd.png`, `d-cat-added-feedback.png`). No forced detour through the product page.
3. **Price block.** Large KDV-inclusive figure, the ex-VAT figure and the rate directly under it, discount shown as badge, struck-through normal price and red price box with the same language on card and page. A tradesperson and a purchasing officer both find their number without a toggle.
4. **Filter behaviour.** Filters apply instantly, write to the address, survive paging, show per-value counts, grey out values that would empty the list, and the no-match state offers "Filtreleri Temizle" (`d-cat-filter-evomig.png`, `CategoryListing.tsx:159-168`). The mechanics are right; the feedback around them is what needs work (C17).
5. **Spec table on a phone.** Two columns, labels wrap, values stay aligned, no horizontal scroll at 390 or 360 px (`m-pdp-deep-specs.png`).

## Findings

35 findings: 5 at P1 (C1, C2, C4, C5, C6), 21 at P2, 9 at P3. C3 is P2; it is listed third because it is the companion to C1. No P0: every purchase path can be completed.

### C1 · P1 · The stocked-dealer map is hidden behind a secondary button and a generic modal
- Heuristic: 6, 2
- Where: `/urun/*` · `components/product/ProductDetailParts.tsx:282-318` (WhereToBuyButton), `components/dealers/DealerFinder.tsx:121-128, 227-229`, `packages/i18n/src/tr.ts:337, 349`
- What is wrong: PRODUCT.md calls "which physical dealers have this exact product in stock today" the thing a competitor cannot copy. On the page it is one outline button, "STOKTAKİ BAYİLERİ GÖR", with no number and no city. The modal it opens is titled "Size En Yakın Zenweld Bayi ve Yetkili Servisini Bulun" (the general finder's title) and reports "18 nokta bulundu", not "18 bayide stokta". The stock date that the retailer row shows is absent from the modal.
- Why it matters: the usta who wants to pick the machine up today, and the buyer who distrusts online payment for a large machine, never learn from the page itself that a dealer near them holds it. The differentiator has the visual weight of a "share" link.
- Fix: put a stock summary in the purchase block, above the retailers: "Bu ürün 18 bayide stokta" with a city select or "Konumumu kullan" and the two or three nearest dealers inline, then "Tümünü haritada gör" opening the modal. Title the modal "Bu ürünü stokta tutan bayiler", count as "18 bayide stokta", show the stock date. No Teklif Al is involved, so K-26 is respected.
- Flags: none

### C2 · P1 · On a phone every listing shows one product per screen
- Heuristic: 6, 7
- Where: category listings, `/arama`, related products on `/urun/*`, selector results · `components/product/ProductGrid.tsx:23`, `components/product/ProductCard.tsx:63-65` (`aspect-square`), `app/(site)/urun/[slug]/ProductPageClient.tsx:248`
- What is wrong: the grid is one column below 640 px and each card keeps a full-width square photo, three highlight lines, price, stepper and button. Two products are never visible together.
- Why it matters: the primary assumed user compares machines on a phone. Comparison becomes scroll and remember; the search page becomes unusably long (C5); a third of every product page is spent on four oversized "related" cards.
- Fix: a compact phone card. Either two columns (photo 4:3, name, price, VAT line, one full-width button; highlights and stepper dropped at this size) or a horizontal row card (96 px photo left, text right). Show related products as a two-up grid or a horizontal scroller with compact cards.
- Flags: systemic; dropping the stepper on phone cards touches K-126

### C3 · P2 · Out-of-stock states lead with the refusal and bury the alternative
- Heuristic: 9
- Where: `/urun/uv-5`, any listing card of an out-of-stock product · `ProductDetailParts.tsx:246-250`, `ProductCard.tsx:85-89, 228-234`
- What is wrong: on the product page the largest coloured element is a disabled primary button, "STOKTA YOK", white on pale red (about 2.5:1). The dealers button and five online retailers that do have the product stay in their secondary styling underneath. On the card "STOKTA YOK" appears twice (band over the photo and a grey bar) with no other action.
- Why it matters: "out of stock" here means Zenweld's own warehouse (K-82). The network usually still has the machine. The page currently tells the buyer "no" loudly and "yes, nearby" quietly, which contradicts principle 2 in PRODUCT.md.
- Fix: when the selected variant is out of stock, replace the disabled button with a neutral status line ("Zenweld deposunda yok") and promote "Stoktaki Bayileri Gör" to the primary red button with its count. On the card keep the band on the photo and turn the grey bar into a link, "Stoktaki bayiler", to the product page.
- Flags: none

### C4 · P1 · The product selector always ends in "0 ürün" with search wording
- Heuristic: 9, 2
- Where: `/urun-secici` (linked from the footer and the home page band) · `app/(site)/urun-secici/page.tsx:91-97, 181-193`, `components/product/ProductGrid.tsx:12-19`; the seed gives products `processes: []` (`packages/data/src/seed/products.seed.ts:308`; no non-empty value exists in the seed), and the selector requires a matching process
- What is wrong: after three answered steps the result is "SİZE UYGUN 0 ÜRÜN", an empty box titled "SONUÇ BULUNAMADI" and the text "Farklı bir kelime deneyin veya kategorilere göz atın" (a search message; no word was typed and no category is linked). Both combinations I walked returned zero, and the code shows why none can return a product today. The steps themselves are clear (step counter, large option rows, disabled "İleri" until something is chosen), though the result page does not repeat what was chosen.
- Why it matters: a first-time buyer who asks the site for help is told nothing fits. K-69 defers the selector's logic, but the page is live and linked from two places.
- Fix: until the logic is built, never show a zero: map each material answer to its category pages and show those as cards ("Alüminyum için: TIG, Puls MIG"), with the chosen answers summarised above and "Bize yazın" beside "Yeniden başla". Or remove the two entry points until the selector is real. Give this page its own empty-state copy.
- Flags: related to K-69 (owner deferred the selector; present as a question)

### C5 · P1 · Search results are one undivided scroll; non-product matches are unreachable on a phone
- Heuristic: 7, 8
- Where: `/arama?q=mig` · `app/(site)/arama/page.tsx:72-78, 108-146`
- What is wrong: the page states "46 sonuç" and then lists 23 full product cards followed by 26 page tiles. The category "MIG (GMAW) Gazaltı Kaynak Makineleri", the best single answer to "mig", is the first tile of the second section, about 5,000 px down on desktop and 15,000 px down on a phone. There is no count per type, no jump link, no sort, no filter. The fuzzy matcher also returns TIG AC/DC and MMA machines for "mig" (`desktop-05.png`), which lengthens the product list with items the buyer did not ask for.
- Why it matters: PRODUCT.md says search is the main way in. Someone looking for MIG wire, a MIG torch or the gas-selection guide has to scroll past every machine first.
- Fix: under the result line add a row of type links with counts (in the form "Ürünler 23 · Kategoriler … · Rehberler … · Haberler …"). Show matching categories first as a single row of chips. Use the compact card from C2. Separate close matches from fuzzy ones ("Benzer sonuçlar") and collapse the latter behind "Daha fazla göster". Add the listing's sort control.
- Flags: none

### C6 · P1 · Keyboard focus is invisible on the quantity field and nearly invisible on the card's cart button
- Heuristic: 1
- Where: all product cards, product page, quick-add panel · `components/product/QuantityStepper.tsx:54` (`focus:outline-none`), `components/product/ProductCard.tsx:223-225, 255-258` (no `zw-focus`), `ProductCard.tsx:51-55`, `ProductDetailParts.tsx:102-107` (thumbnails)
- What is wrong: the shared Button has a proper 2 px red focus ring (`theme.css:106-109`), but the card's cart button, the stepper buttons, the favourite heart, gallery thumbnails and variant chips are hand-built and fall back to the browser default, which on a black button is a white hairline. The quantity input removes its outline and replaces it with nothing. Each card is also six tab stops (heart, photo link, title link, quantity, plus, cart), so a nine-card listing is 54 stops.
- Why it matters: a keyboard user cannot see where they are at the exact control that changes the order. WCAG 2.4.7.
- Fix: add `zw-focus` to every hand-built control in the card, stepper, gallery and variant picker; give the stepper wrapper a focus-within ring; remove the photo link from the tab order (`tabIndex={-1}`, `aria-hidden` on the duplicate link) so a card is one link plus its controls.
- Flags: systemic (every surface that shows a product card)

### C7 · P2 · On a phone the spec table comes after seven retailer boxes, trust badges and a support banner
- Heuristic: 8
- Where: `/urun/*` at widths below 1024 px · `ProductPageClient.tsx:136-170` (source order)
- What is wrong: the right column (purchase block, retailers, "Sanayinin Tercihi" badges, black "Ürün hakkında sorularınız mı var?" banner) is one grid item, so on a phone all of it precedes the tabs. Amperage, duty cycle and input voltage start two and a half screens down.
- Why it matters: principle 1 ("help the buyer choose before asking them to buy"). The numbers the usta compares by are below marketing filler.
- Fix: split the right column into two grid items so the phone order is gallery, title and options, price and buttons, dealer and retailer block, tabs, then badges and support. Consider a three-row "key specs" strip (akım aralığı, şebeke, devrede kalma oranı) directly under the title.
- Flags: none

### C8 · P2 · No purchase affordance stays in reach on a long phone page
- Heuristic: 7
- Where: `/urun/*` mobile · `ProductPageClient.tsx` (no sticky element), `ProductDetailParts.tsx:208-277`
- What is wrong: after the first screen and a half there is no way to add to cart or open the dealer list without scrolling back up. The only persistent control is the chat button.
- Why it matters: the buyer who has just read the spec table and decided has to hunt for the button. The persistent slot is occupied by support, not by purchase.
- Fix: once the purchase block scrolls out of view, show a slim bottom bar with price, "Sepete Ekle" and a map-pin button for dealers; move the chat button above it or into it as an icon.
- Flags: none

### C9 · P2 · Add-to-cart confirmation goes stale and is done three different ways
- Heuristic: 1, 4, 5
- Where: product page, listing card, quick-add panel · `ProductDetailParts.tsx:223, 238-241, 264-274`; `ProductCard.tsx:236-262`
- What is wrong: on the product page `added` is set once and never cleared, so the green "Sepete eklendi" bar stays while the buyer picks a different variant or quantity, implying the new selection is in the cart. It also does not say what was added. On a card the button turns green for two seconds with no link to the cart. From the quick-add panel the panel closes and the card button turns green. Same action, three results.
- Why it matters: with three option groups the cart can silently hold the wrong configuration of an expensive machine.
- Fix: one pattern everywhere: a confirmation naming the item ("Evomig 405 P · Su Soğutmalı · 3 m · 1 adet sepete eklendi") with "Sepete Git", shown for a few seconds near the header cart icon or as the inline bar, and cleared when variant or quantity changes.
- Flags: none

### C10 · P2 · Flash-discount flames look like stains, bleed onto neighbours and never stop
- Heuristic: 8
- Where: any listing or search result with a discount of 25% or more · `packages/ui/src/components/FlashFrame.tsx:10-24`, `packages/ui/src/theme.css:245-344`
- What is wrong: ten 44×76 px blurred red blobs rise from the card edge on a 2.4 s infinite loop, plus a 5 s infinite gradient on the frame. In a still frame they read as red smudges on the white page, and they overlap the borders and text of adjacent cards. Under reduced motion the blobs remain as static 45% smears. Nothing else in the catalog moves, so one card pulses in peripheral vision the whole time the buyer is reading the others.
- Why it matters: for a brand selling industrial equipment with a formal voice this is the single cheapest-looking element in the cluster, and it distracts from every other product in view. It also conflicts in spirit with the restraint the owner asked for on the Force page (K-114), although that decision does not cover listings.
- Fix: keep the 2 px red frame and the "FLAŞ İNDİRİM %25" badge, which already distinguish the card. Remove the blobs, or play one short ember sweep along the frame when the card first enters the viewport and stop. Under reduced motion show the frame only.
- Flags: owner asked for a taste judgment on this element

### C11 · P2 · The red "Ürün Desteği" pill sits on top of the buy controls and over modals
- Heuristic: 8
- Where: `/urun/*` · `components/support/ProductSupportChat.tsx:154` (`fixed bottom-5 right-5 z-[200]`), `packages/ui/src/components/Modal.tsx:40` (`z-[200]`)
- What is wrong: the pill is the same saturated red as the primary button, larger than the header icons, and collides with page controls at 1440×900 and 1280×800. It shares the modal's z-index, so it stays on top of the dealer finder. The same chat is also offered by the black "Bize yazın" banner in the right column.
- Why it matters: two red calls to action in one corner dilute the purchase button; the pill physically hides part of the dealer button, which is the differentiator.
- Fix: make the launcher a neutral (ink or white with border) 48 px icon button with a tooltip label, lower its z-index below modals, and hide it while a modal is open. Keep one of the two chat entry points in the column, not both.
- Flags: none

### C12 · P2 · Product-page type hierarchy is inverted
- Heuristic: 4, 8
- Where: `/urun/*` · `ProductPageClient.tsx:138, 245`, `ProductDetailParts.tsx:180`
- What is wrong: the product name is the smallest page title in the cluster and equal in size to the price and to a section heading further down, which is uppercase and therefore looks bigger. The name also runs model and generic descriptor together in one weight ("Evomig 405 P MIG Gazaltı Kaynak Makinesi"), so on a listing nine titles start differently but read alike.
- Why it matters: the eye lands on the 56 px red button and the photo; name and price do not establish themselves. On listings the part that distinguishes one machine from the next (the model) has no emphasis.
- Fix: set the model as the title (36 to 40 px) and the descriptor as a smaller second line in Inter; raise the price to about 36 px; drop section headings on this page to 24 px. Apply the same two-level name on cards. Names stay mixed case, which the code comment rightly protects for Turkish i/İ.
- Flags: none

### C13 · P2 · Sentence-length headings are set in 13–14 px Barlow Condensed
- Heuristic: 4
- Where: product page and review list · `packages/ui/src/theme.css:65-68` (all `h1`–`h4` take the display face), `ProductDetailParts.tsx:409`, `OnlineRetailers.tsx:47, 59, 80`
- What is wrong: a global rule gives every heading element the condensed face. Where a component then sizes an `h2` at 14 px in sentence case, the result is a narrow, tight line that looks like a caption set in the wrong font, next to 14 px Inter body text that is easier to read.
- Why it matters: these lines label the two most important blocks after the price (highlights and where to buy). They are the hardest text on the page to read.
- Fix: reserve the display face for uppercase titles at 18 px and above. Give small labels the existing overline style used for option names ("SOĞUTMA": Inter, 12 px, uppercase, tracked). Either scope the global rule to `.font-display` or add `font-sans` on small headings.
- Flags: systemic

### C14 · P2 · Online-retailer cards look like empty placeholder boxes
- Heuristic: 6
- Where: `/urun/*` · `components/product/OnlineRetailers.tsx:59-84, 97-101`
- What is wrong: each retailer is a 96 px tall bordered box holding a 13 px condensed name and a pale grey (`zw-grey-300`, about 1.6:1) external-link icon. Seven of them take about 430 px on a phone and say only seven names. The heading is a full sentence ending in a colon. The stock date below is `zw-grey-400` on white (about 2.8:1, below AA for 12 px text).
- Why it matters: this row is half of the differentiator. It reads as logos that failed to load, and nothing says that a tap leaves the site.
- Fix: a compact list: one row per retailer with name in Inter 14 px semibold, "Mağazaya git" and a visible external icon, 44 px high; heading as a label ("Online satıcılarda stokta · 02.12.2026"); date in `zw-grey-600`. If logos arrive later, the row takes a 24 px logo at the left.
- Flags: missing retailer logos are content; the box design is the finding

### C15 · P2 · Two independent columns leave large voids on the desktop product page
- Heuristic: 8
- Where: `/urun/*` at 1024 px and above · `ProductPageClient.tsx:130-170`
- What is wrong: tabs live under the gallery in the left column, while the right column continues with retailers, badges and the support banner. Whichever side is shorter leaves a blank half page. Tab content is also confined to a 648 px column while the reviews directly below run the full 1,344 px.
- Why it matters: the page looks unfinished exactly where the buyer is reading specifications, and the specification table competes with unrelated blocks beside it.
- Fix: keep the two-column block for gallery plus purchase only (make the purchase column sticky so it follows the gallery), then run tabs full width beneath, with the spec table in two columns of rows on wide screens. Move badges and support into that lower flow.
- Flags: none

### C16 · P2 · The purchase block gives no purchase facts, only three vague badges
- Heuristic: 10
- Where: `/urun/*` · `ProductDetailParts.tsx:360-378`, `packages/i18n/src/tr.ts:268-272` versus the home trust strip at `tr.ts:213-225`
- What is wrong: next to the price there is no mention of 12 instalments, free shipping above ₺5.000, the 14-day return right, the extra 12 months of warranty for online registration, or payment by transfer; all of these exist as copy for the home page. The product page instead shows "Sanayinin Tercihi", "Ödüllü Marka", "Kolay Destek" in a grey box, with icons, below the retailers.
- Why it matters: the corporate buyer needs to know payment and invoice options before adding to cart; the tradesperson needs to know the instalment option. The reassurance exists on the site and is missing at the one moment it is needed.
- Fix: replace the badge box with three or four fact rows directly under the buttons: "12 aya varan taksit", "₺5.000 üzeri ücretsiz kargo", "14 gün iade hakkı", "24 ay garanti, online kayıtla +12 ay" (the last one linking to warranty registration). Use the existing strings.
- Flags: the "Ödüllü Marka" claim itself is a known content gap; the finding is the missing facts

### C17 · P2 · Applied filters have no summary, the reset is always shown, the result count is at the bottom
- Heuristic: 1
- Where: category listings · `components/product/ProductFilters.tsx:48-56, 58-69, 102-104`
- What is wrong: "FİLTRELERİ TEMİZLE" is shown in red even when nothing is selected (including on an empty category). The number of products is a grey box under the last filter group, the last thing read. Sort is filed under "FİLTRELER". After selecting two values nothing above the grid states what is applied; the buyer has to re-read the checkbox column. Counts appear beside some filter values and not others ("Ultimate (6)" but "Standart" with none).
- Why it matters: the usual place for "how many, sorted how, filtered by what" is a bar above the grid. Here that bar does not exist, so the state of the list has to be reconstructed.
- Fix: add a toolbar above the grid: "9 ürün" at the left, removable chips for each applied value, sort select at the right. Show the reset only when something is applied, as a quiet text link. Show counts for every value or for none.
- Flags: none

### C18 · P2 · "FİLTRELER (9)" on a phone reads as nine active filters; the sheet repeats the count twice
- Heuristic: 1, 5
- Where: category listings below 1024 px · `components/product/CategoryListing.tsx:136-145, 199-205`
- What is wrong: the number in the button is the product count. The convention for a number in a filter button is the count of active filters. Inside the sheet the apply button is labelled only "3 ÜRÜN". Sort is not discoverable from the page: it is inside the sheet.
- Why it matters: the buyer cannot tell from the listing whether any filter is on.
- Fix: button "Filtrele ve Sırala" with a small badge for the number of active filters; a separate "9 ürün" text beside it; apply button "3 ürünü göster"; remove the grey count box from the sheet.
- Flags: none

### C19 · P2 · The mobile filter sheet does not behave like a sheet
- Heuristic: 3
- Where: category listings below 1024 px · `CategoryListing.tsx:185-208`, `ProductFilters.tsx:79-94`
- What is wrong: the page behind is not locked, the close target is 22 px, option rows are 16 px tall, and the sheet has no dialog role or Escape handling (the shared Modal has all three).
- Why it matters: with a thumb, choosing "Puls" rather than "Standart" is a precision task, and a stray drag scrolls the listing underneath.
- Fix: build the sheet on the shared Modal behaviour (scroll lock, Escape, labelled dialog), make each option a 44 px row, give the close button a 44 px hit area.
- Flags: none

### C20 · P2 · Hub and group pages are the same template, and the hub's category names are not links
- Heuristic: 6, 4
- Where: `/ekipmanlar`, `/aksesuarlar`, `/guvenlik`, `/dolgu-metalleri` and their group pages · `components/product/CatalogHub.tsx:49-122` (one `HubPage` for both levels), `:77-114` (whole card is one link), `:98-107` (names as plain text)
- What is wrong: section hub and group page are visually identical (grey band, drawing card, title, count, red text link). The hub card lists its categories as red-bulleted lines that look like links but are not: clicking "MIG (GMAW) Gazaltı Kaynak Makineleri" on `/ekipmanlar` lands on the group page where the same name must be found and clicked again. `/ekipmanlar` is a full page for a choice between two cards. On the group page five cards in a three-column grid leave an orphan gap, and the lead paragraph is a generated list of the same five names.
- Why it matters: three near-identical pages before the first product. A buyer arriving from the menu's "Ekipmanlar" link spends two clicks confirming things the first page already displayed.
- Fix: make each category name in a hub card its own link to the listing (the card title keeps linking to the group). For sections with one or two groups, show the groups as headed bands with their category cards directly on the hub. Give the group page a different job: category cards plus the two or three best sellers or a spec range per category ("160–500 A"), so each level adds information.
- Flags: none

### C21 · P2 · Empty sections are presented exactly like full ones and end in a dead listing
- Heuristic: 9
- Where: `/aksesuarlar`, `/guvenlik`, `/dolgu-metalleri`, their groups and categories · `CatalogHub.tsx:95-97`, `CategoryListing.tsx:135-158`
- What is wrong: a hub of six cards that each say "0 ürün" invites three clicks to reach a page that shows a sort control, "FİLTRELERİ TEMİZLE", "0 ürün", on phones a "FİLTRELER (0)" button, and a dashed box, "BU KATEGORİYE HENÜZ ÜRÜN EKLENMEDİ.", with nowhere to go.
- Why it matters: the content is known to be missing (K-78); the design has no way of carrying that gracefully, so three of the four main menu sections currently read as abandoned.
- Fix: on an empty category hide the filter column and mobile filter button, and give the empty state two actions: "Bayiden sorun" (dealer finder) and "Ekipmanlara göz at". On hubs, mute cards with zero products (no hover lift, "Yakında" in place of "0 ürün") or collapse an entirely empty section into one explanatory panel.
- Flags: the single missing-content finding allowed by the brief; systemic

### C22 · P2 · Four cards per row is too many between 1280 and 1535 px
- Heuristic: 8
- Where: category listings · `ProductGrid.tsx:23` (`xl:grid-cols-4`), `CategoryListing.tsx:147` (260 px sidebar)
- What is wrong: beside the filter column each card has about 176 px of text width. Every card grows to about 620 px tall and only the first row fits in an 800 px viewport.
- Why it matters: 1280 to 1440 px is the typical office laptop of the purchasing officer. The dense variant of the card is the one they get.
- Fix: three columns until about 1536 px when the sidebar is present, four above. Search and related grids (no sidebar) can stay at four.
- Flags: none

### C23 · P2 · The gallery fills the whole first screen on tablet, and the buy button drops below the fold at 1280×800
- Heuristic: 8
- Where: `/urun/*` · `ProductDetailParts.tsx:66` (`aspect-[5/4]` at full width), `ProductPageClient.tsx:130`
- What is wrong: below 1024 px the layout is single column and the photo frame scales with the width. At 1280×800 a product with three option groups spends the first screen on options, and the price sits at the bottom edge.
- Why it matters: on a tablet the first screen says nothing but a picture; on a laptop the primary action is cut off for the most configurable (and most expensive) machines.
- Fix: keep two columns down to 768 px (gallery 45%), cap the gallery height at about 60% of the viewport in single column, and tighten option rows (36 px chips, 12 px gaps) or place the price above the options.
- Flags: none

### C24 · P2 · On a phone the dealer modal puts a scrolling list inside a scrolling modal, with the map last
- Heuristic: 3
- Where: `/urun/*` dealer modal · `components/dealers/DealerFinder.tsx:225-296` (`max-h-[560px] overflow-y-auto` list, then map)
- What is wrong: the order is product line, city select, checkbox, location button, a 560 px inner scroller of dealer cards, then the map. A thumb drag inside the list scrolls the list; outside it scrolls the modal. The map, the thing the button promised, is under the list.
- Why it matters: nested scrolling on touch is where people get stuck; a buyer who opened "Stoktaki Bayileri Gör" wants the nearest one, quickly.
- Fix: on phones give the modal two views with a segmented switch ("Liste" and "Harita"), list first and sorted by distance once a city or location is given, no inner scroller.
- Flags: belongs partly to the dealers cluster

### C25 · P2 · Touch targets on the card and product page are below 44 px
- Heuristic: 5
- Where: product cards, product page · `ProductCard.tsx:54` (heart, `p-1.5` around a 17 px icon), `QuantityStepper.tsx:25, 32` (card stepper `h-9`, buttons `w-8`), `ProductCard.tsx:224` (`h-9` cart button), `Breadcrumbs.tsx:16-22`
- What is wrong: the three stepper controls sit edge to edge at 32 to 36 px each, directly beside the cart button.
- Why it matters: `docs/YAPILACAKLAR.md` already lists 44×44 as an open item. On a card the likely slip is pressing plus instead of "Sepete Ekle" or the photo link instead of the heart.
- Fix: 44 px control height on phone cards (which C2's compact card makes room for by dropping the stepper), a 44 px hit area around the heart, 12 px vertical padding on breadcrumb links.
- Flags: systemic

### C26 · P2 · A quantity stepper on every listing card adds weight without a matching need
- Heuristic: 8
- Where: all product cards · `ProductCard.tsx:205-271`
- What is wrong: each card carries a three-part stepper beside the cart button. For welding machines the quantity is almost always one; for products with options the stepper is repeated in the quick-add panel anyway. The steppers double the control count of the grid, add three tab stops per card (C6), and force the stacked layout on narrow cards (C22).
- Why it matters: the row of controls is visually heavier than the product information above it.
- Fix: show only "Sepete Ekle" on equipment cards and set quantity in the quick-add panel or cart; keep the stepper for consumables (wire, tips), where multiples are normal.
- Flags: conflicts with K-126

## Persona red flags

**Casey (distracted, one-handed, phone).** One product per screen on every list (C2). "Sepete Ekle" on the product page is at y ≈ 940 to 1,210 and nothing follows the scroll (C8). The filter sheet's close target is 22 px and its rows 16 px (C19). The chat pill covers values in the spec table (C11). Favourite, minus, quantity and plus are 29 to 36 px and adjacent (C25).

**Riley (stress tester).** The selector returns zero for every combination and answers with a search message (C4). Changing variant after adding to cart leaves "Sepete eklendi" on screen (C9). An empty category still offers sort and "Filtreleri Temizle" (C21). "mig" returns TIG and MMA machines (C5). The flash badge reads "FLAŞ İNDİRİM %25 İNDİRİM" (C32).

**Jordan (first-timer).** "Çalışma Modu: Standart / Puls" and "Ara Paket Uzunluğu" carry no explanation where they are chosen; the one tool meant to guide a beginner dead-ends (C4). Clicking a category name on `/ekipmanlar` does not go to that category (C20). After "Sepete eklendi" on a listing card there is no visible next step other than the header icon (C9).

**Sam (keyboard, low vision).** Focus disappears in the quantity field and is a hairline on the card's cart button; 54 tab stops for nine cards (C6). Gallery thumbnails have no names (C28). The stock date and the external-link icons are below 3:1 (C14). Flames keep animating beside what Sam is reading; reduced motion leaves smears (C10).

**Usta Kemal (project persona: workshop tradesperson on a phone, comparing two MIG machines, wants it this week).** Cards for the 250, 255 and 355 A machines show the same three bullets, so he opens each page; the spec table is two and a half screens down after retailer boxes and badges (C7); there is no way to hold two machines side by side (C2). When he wants to collect from a dealer, the page gives no count or city until he opens a modal whose title is about finding service points (C1). Instalments are not mentioned beside the price (C16).

**Satın alma sorumlusu Elif (project persona: purchasing officer on a 1280 px laptop, needs an invoice and deferred payment).** The listing shows 208 px cards with wrapped VAT lines (C22). On a three-option product the buy button is under the fold (C23). The product page says nothing about corporate invoicing, bank transfer or deferred payment and has no route to a quote (K-26 is deliberate); the only hint is one question buried in the generic FAQ tab (C33). She can at least copy a link to the exact variant and read ex-VAT prices everywhere, which works well.

## Minor observations

- Hover on a card changes shadow, photo scale and title colour at once; the title turning brand red is the same red as a discount, a small false signal (`work/A2/d-cat-hover-card.png`).
- Card cart buttons are black and turn red on hover; the product-page button is red. Defensible as "one red button per page", but the hover colour swap makes the black button feel like a different control.
- A card shows the SAP code line only for products without options and a blank line otherwise (`ProductCard.tsx:96-98`); in a mixed row some cards have a code and some a gap. Temporary codes such as "ZW-GECICI-FORCEMIG125" are visible to buyers (content).
- The group page lead text is a generated list of its own card titles (`shots/catalog/group-kaynak-makineleri/desktop-01.png`).
- The dealer list in the modal makes each dealer a button that contains further links (Ara, WhatsApp, Yol Tarifi); selecting a dealer and calling a dealer compete in one target (`DealerFinder.tsx:234-276`).
- On `y300-qcw` no video thumbnails appeared although PRODUCT.md lists five shorts for it (`unverified`: may be a demo-data link).
- Uppercase Turkish display type renders İ, Ş, Ç, Ğ correctly in every page title I saw ("EKİPMANLAR", "KARBONLU ÇELİK MIG TELLERİ", "DEĞERLENDİRMELER"). No issue.
- Pager styling is consistent with the variant chips (red border, tinted fill for current); no listing in the demo data is long enough to show it.
- Motion in this cluster is otherwise restrained: 150 to 300 ms hover transitions, no scroll reveals. Only the flames loop.

## Questions to consider

1. If the stocked-dealer count were the second-largest thing on the product page after the price, would the page still need the retailer boxes, the trust badges and the support banner in their present form?
2. Does a welding machine listing need a quantity stepper on every card (K-126), or was that decision made with consumables in mind?
3. Should "Ekipmanlar" be a page at all while it has two groups, or should it open straight onto all eight categories?
4. What is the one number an usta compares first (amperage)? Where does it appear on a card today?
5. Is the flame treatment meant to say "urgent" or "premium"? It currently says neither; a dated countdown ("Cuma 18:00'e kadar") would say "urgent" truthfully.
6. Until Güvenlik, Aksesuarlar and Dolgu Metalleri have products, should they be in the main menu with the same weight as Ekipmanlar?
7. For the corporate buyer, K-26 removes Teklif Al from the product page. Is a single text line ("Kurumsal alım ve vadeli ödeme için Teklif Al sayfasını kullanın") also excluded, or only a button?

## Top five

1. **C1** · Bring the stocked-dealer count and nearest dealers into the purchase block: the product's one true differentiator finally carries weight.
2. **C2** · A compact phone card: halves the length of every listing, search and product page and makes comparison possible on the primary device.
3. **C5** · Type shortcuts, category chips first and a split between close and fuzzy matches: search, the main way in, stops being an 18,000 px scroll.
4. **C6** · Visible focus on stepper, card button, heart, thumbnails and chips, and one fewer tab stop per card: the buying path becomes usable by keyboard.
5. **C16** · Replace the vague badges with instalment, shipping, return and warranty facts beside the price: reassurance at the highest-stakes moment, using copy that already exists.

## Deterministic scan (Assessment B)

Impeccable's bundled detector (engine 0.1.34, 62 rules) scanned the public TSX sources (19 targets, with and without the design system) and 28 rendered pages at 1440 and 390 px through a DevTools port with the welcome overlay and cookie banner dismissed, plus the home page on a first visit. The rendered pages for this area: /ekipmanlar, group, category, /urun/*, /arama. The live browser overlay step was skipped because no human-visible browser was attached. The summary below covers the whole public site; counts are page-by-viewport instances.

Where the detector and the design review agree:

- `low-contrast` (120 rendered instances): 12 px `zw-grey-400` meta text at 2.8:1 on blog and news cards, retailer rows and product cards; the footer newsletter placeholder at 3.4:1 on every page; red at 3.0 to 3.9:1 and white at 45% on the dark Force sections; the label on the red Hakkımızda card at 4.1:1; `zw-grey-500` on `zw-grey-100` at 4.4:1 on the home category cards.
- `line-length` (11): body text of 89 to 107 characters per line on Hakkımızda, SSS and news detail.
- `marquee` (4): the home trust strip and the Force ticker are infinite CSS loops.
- `skipped-heading` (3): an h1 followed directly by an h3 on category listings ("Filtreler") and on the events page.
- `design-system-font-size` (48 in source, advisory): arbitrary font sizes outside the scale recorded in DESIGN.md, 14 of them in `components/force/ForcePage.tsx`.
- `radial-spotlight-glow`, `gradient-text`, `repeating-stripes-gradient`: the Force page's glows, gradient wordmark and line texture.
- `side-tab` (1 in source): a 4 px red left border on a rounded card at `app/(site)/hakkimizda/page.tsx:120`.
- `kicker-above-heading` (26) and `hero-eyebrow-chip` (1): the small tracked uppercase label above section headings. It is the site's consistent section-intro pattern; DESIGN.md records it as drift, not as a pattern to extend.
- `unbalanced-heading` (48) and `straggler` (49), both advisory: two-line headings with a short last line and paragraphs ending on a single word.

What the detector could not see and the design review found: every flow and state problem (validation, the checkout registration loop, success screens), keyboard focus and focus management, touch-target sizes (the rule did not fire in any scan), motion without a pause control beyond the two CSS marquees, and all phone-layout problems.

Detector results rejected as false positives: `cramped-padding` on the third-party Leaflet attribution; `low-contrast` on the `aria-hidden` keyboard-shortcut hint in the header and on the deliberately faint 01 to 06 numerals in "Neden Zenweld?"; `first-viewport-column-overflow` on the product page, which is a normal two-column product layout.

## All Findings

| ID | P | H | Where | What | Fix |
|---|---|---|---|---|---|
| C1 | P1 | 6, 2 | `/urun/*` · `components/product/ProductDetailParts.tsx:282-318` (WhereToBuyButton), `components/dealers/DealerFinder.tsx:121-128, 227-229`, `packages/i18n/src/tr.ts:337, 349` | The stocked-dealer map is hidden behind a secondary button and a generic modal | put a stock summary in the purchase block, above the retailers: "Bu ürün 18 bayide stokta" with a city select or "Konumumu kullan" and the two or three nearest dealers inline, then "Tümünü haritada gör" opening the modal. Title the modal "Bu ürünü stokta tutan bayiler", count as "18 bayide stokta", show the stock date. No Teklif Al is involved, so K-26 is respected. |
| C2 | P1 | 6, 7 | category listings, `/arama`, related products on `/urun/*`, selector results · `components/product/ProductGrid.tsx:23`, `components/product/ProductCard.tsx:63-65` (`aspect-square`), `app/(site)/urun/[slug]/ProductPageClient.tsx:248` | On a phone every listing shows one product per screen | a compact phone card. Either two columns (photo 4:3, name, price, VAT line, one full-width button; highlights and stepper dropped at this size) or a horizontal row card (96 px photo left, text right). Show related products as a two-up grid or a horizontal scroller with compact cards. |
| C3 | P2 | 9 | `/urun/uv-5`, any listing card of an out-of-stock product · `ProductDetailParts.tsx:246-250`, `ProductCard.tsx:85-89, 228-234` | Out-of-stock states lead with the refusal and bury the alternative | when the selected variant is out of stock, replace the disabled button with a neutral status line ("Zenweld deposunda yok") and promote "Stoktaki Bayileri Gör" to the primary red button with its count. On the card keep the band on the photo and turn the grey bar into a link, "Stoktaki bayiler", to the product page. |
| C4 | P1 | 9, 2 | `/urun-secici` (linked from the footer and the home page band) · `app/(site)/urun-secici/page.tsx:91-97, 181-193`, `components/product/ProductGrid.tsx:12-19`; the seed gives products `processes: []` (`packages/data/src/seed/products.seed.ts:308`; no non-empty value exists in the seed), and the selector requires a matching process | The product selector always ends in "0 ürün" with search wording | until the logic is built, never show a zero: map each material answer to its category pages and show those as cards ("Alüminyum için: TIG, Puls MIG"), with the chosen answers summarised above and "Bize yazın" beside "Yeniden başla". Or remove the two entry points until the selector is real. Give this page its own empty-state copy. |
| C5 | P1 | 7, 8 | `/arama?q=mig` · `app/(site)/arama/page.tsx:72-78, 108-146` | Search results are one undivided scroll; non-product matches are unreachable on a phone | under the result line add a row of type links with counts (in the form "Ürünler 23 · Kategoriler … · Rehberler … · Haberler …"). Show matching categories first as a single row of chips. Use the compact card from C2. Separate close matches from fuzzy ones ("Benzer sonuçlar") and collapse the latter behind "Daha fazla göster". Add the listing's sort control. |
| C6 | P1 | 1 | all product cards, product page, quick-add panel · `components/product/QuantityStepper.tsx:54` (`focus:outline-none`), `components/product/ProductCard.tsx:223-225, 255-258` (no `zw-focus`), `ProductCard.tsx:51-55`, `ProductDetailParts.tsx:102-107` (thumbnails) | Keyboard focus is invisible on the quantity field and nearly invisible on the card's cart button | add `zw-focus` to every hand-built control in the card, stepper, gallery and variant picker; give the stepper wrapper a focus-within ring; remove the photo link from the tab order (`tabIndex={-1}`, `aria-hidden` on the duplicate link) so a card is one link plus its controls. |
| C7 | P2 | 8 | `/urun/*` at widths below 1024 px · `ProductPageClient.tsx:136-170` (source order) | On a phone the spec table comes after seven retailer boxes, trust badges and a support banner | split the right column into two grid items so the phone order is gallery, title and options, price and buttons, dealer and retailer block, tabs, then badges and support. Consider a three-row "key specs" strip (akım aralığı, şebeke, devrede kalma oranı) directly under the title. |
| C8 | P2 | 7 | `/urun/*` mobile · `ProductPageClient.tsx` (no sticky element), `ProductDetailParts.tsx:208-277` | No purchase affordance stays in reach on a long phone page | once the purchase block scrolls out of view, show a slim bottom bar with price, "Sepete Ekle" and a map-pin button for dealers; move the chat button above it or into it as an icon. |
| C9 | P2 | 1, 4, 5 | product page, listing card, quick-add panel · `ProductDetailParts.tsx:223, 238-241, 264-274`; `ProductCard.tsx:236-262` | Add-to-cart confirmation goes stale and is done three different ways | one pattern everywhere: a confirmation naming the item ("Evomig 405 P · Su Soğutmalı · 3 m · 1 adet sepete eklendi") with "Sepete Git", shown for a few seconds near the header cart icon or as the inline bar, and cleared when variant or quantity changes. |
| C10 | P2 | 8 | any listing or search result with a discount of 25% or more · `packages/ui/src/components/FlashFrame.tsx:10-24`, `packages/ui/src/theme.css:245-344` | Flash-discount flames look like stains, bleed onto neighbours and never stop | keep the 2 px red frame and the "FLAŞ İNDİRİM %25" badge, which already distinguish the card. Remove the blobs, or play one short ember sweep along the frame when the card first enters the viewport and stop. Under reduced motion show the frame only. |
| C11 | P2 | 8 | `/urun/*` · `components/support/ProductSupportChat.tsx:154` (`fixed bottom-5 right-5 z-[200]`), `packages/ui/src/components/Modal.tsx:40` (`z-[200]`) | The red "Ürün Desteği" pill sits on top of the buy controls and over modals | make the launcher a neutral (ink or white with border) 48 px icon button with a tooltip label, lower its z-index below modals, and hide it while a modal is open. Keep one of the two chat entry points in the column, not both. |
| C12 | P2 | 4, 8 | `/urun/*` · `ProductPageClient.tsx:138, 245`, `ProductDetailParts.tsx:180` | Product-page type hierarchy is inverted | set the model as the title (36 to 40 px) and the descriptor as a smaller second line in Inter; raise the price to about 36 px; drop section headings on this page to 24 px. Apply the same two-level name on cards. Names stay mixed case, which the code comment rightly protects for Turkish i/İ. |
| C13 | P2 | 4 | product page and review list · `packages/ui/src/theme.css:65-68` (all `h1`–`h4` take the display face), `ProductDetailParts.tsx:409`, `OnlineRetailers.tsx:47, 59, 80` | Sentence-length headings are set in 13–14 px Barlow Condensed | reserve the display face for uppercase titles at 18 px and above. Give small labels the existing overline style used for option names ("SOĞUTMA": Inter, 12 px, uppercase, tracked). Either scope the global rule to `.font-display` or add `font-sans` on small headings. |
| C14 | P2 | 6 | `/urun/*` · `components/product/OnlineRetailers.tsx:59-84, 97-101` | Online-retailer cards look like empty placeholder boxes | a compact list: one row per retailer with name in Inter 14 px semibold, "Mağazaya git" and a visible external icon, 44 px high; heading as a label ("Online satıcılarda stokta · 02.12.2026"); date in `zw-grey-600`. If logos arrive later, the row takes a 24 px logo at the left. |
| C15 | P2 | 8 | `/urun/*` at 1024 px and above · `ProductPageClient.tsx:130-170` | Two independent columns leave large voids on the desktop product page | keep the two-column block for gallery plus purchase only (make the purchase column sticky so it follows the gallery), then run tabs full width beneath, with the spec table in two columns of rows on wide screens. Move badges and support into that lower flow. |
| C16 | P2 | 10 | `/urun/*` · `ProductDetailParts.tsx:360-378`, `packages/i18n/src/tr.ts:268-272` versus the home trust strip at `tr.ts:213-225` | The purchase block gives no purchase facts, only three vague badges | replace the badge box with three or four fact rows directly under the buttons: "12 aya varan taksit", "₺5.000 üzeri ücretsiz kargo", "14 gün iade hakkı", "24 ay garanti, online kayıtla +12 ay" (the last one linking to warranty registration). Use the existing strings. |
| C17 | P2 | 1 | category listings · `components/product/ProductFilters.tsx:48-56, 58-69, 102-104` | Applied filters have no summary, the reset is always shown, the result count is at the bottom | add a toolbar above the grid: "9 ürün" at the left, removable chips for each applied value, sort select at the right. Show the reset only when something is applied, as a quiet text link. Show counts for every value or for none. |
| C18 | P2 | 1, 5 | category listings below 1024 px · `components/product/CategoryListing.tsx:136-145, 199-205` | "FİLTRELER (9)" on a phone reads as nine active filters; the sheet repeats the count twice | button "Filtrele ve Sırala" with a small badge for the number of active filters; a separate "9 ürün" text beside it; apply button "3 ürünü göster"; remove the grey count box from the sheet. |
| C19 | P2 | 3 | category listings below 1024 px · `CategoryListing.tsx:185-208`, `ProductFilters.tsx:79-94` | The mobile filter sheet does not behave like a sheet | build the sheet on the shared Modal behaviour (scroll lock, Escape, labelled dialog), make each option a 44 px row, give the close button a 44 px hit area. |
| C20 | P2 | 6, 4 | `/ekipmanlar`, `/aksesuarlar`, `/guvenlik`, `/dolgu-metalleri` and their group pages · `components/product/CatalogHub.tsx:49-122` (one `HubPage` for both levels), `:77-114` (whole card is one link), `:98-107` (names as plain text) | Hub and group pages are the same template, and the hub's category names are not links | make each category name in a hub card its own link to the listing (the card title keeps linking to the group). For sections with one or two groups, show the groups as headed bands with their category cards directly on the hub. Give the group page a different job: category cards plus the two or three best sellers or a spec range per category ("160–500 A"), so each level adds information. |
| C21 | P2 | 9 | `/aksesuarlar`, `/guvenlik`, `/dolgu-metalleri`, their groups and categories · `CatalogHub.tsx:95-97`, `CategoryListing.tsx:135-158` | Empty sections are presented exactly like full ones and end in a dead listing | on an empty category hide the filter column and mobile filter button, and give the empty state two actions: "Bayiden sorun" (dealer finder) and "Ekipmanlara göz at". On hubs, mute cards with zero products (no hover lift, "Yakında" in place of "0 ürün") or collapse an entirely empty section into one explanatory panel. |
| C22 | P2 | 8 | category listings · `ProductGrid.tsx:23` (`xl:grid-cols-4`), `CategoryListing.tsx:147` (260 px sidebar) | Four cards per row is too many between 1280 and 1535 px | three columns until about 1536 px when the sidebar is present, four above. Search and related grids (no sidebar) can stay at four. |
| C23 | P2 | 8 | `/urun/*` · `ProductDetailParts.tsx:66` (`aspect-[5/4]` at full width), `ProductPageClient.tsx:130` | The gallery fills the whole first screen on tablet, and the buy button drops below the fold at 1280×800 | keep two columns down to 768 px (gallery 45%), cap the gallery height at about 60% of the viewport in single column, and tighten option rows (36 px chips, 12 px gaps) or place the price above the options. |
| C24 | P2 | 3 | `/urun/*` dealer modal · `components/dealers/DealerFinder.tsx:225-296` (`max-h-[560px] overflow-y-auto` list, then map) | On a phone the dealer modal puts a scrolling list inside a scrolling modal, with the map last | on phones give the modal two views with a segmented switch ("Liste" and "Harita"), list first and sorted by distance once a city or location is given, no inner scroller. |
| C25 | P2 | 5 | product cards, product page · `ProductCard.tsx:54` (heart, `p-1.5` around a 17 px icon), `QuantityStepper.tsx:25, 32` (card stepper `h-9`, buttons `w-8`), `ProductCard.tsx:224` (`h-9` cart button), `Breadcrumbs.tsx:16-22` | Touch targets on the card and product page are below 44 px | 44 px control height on phone cards (which C2's compact card makes room for by dropping the stepper), a 44 px hit area around the heart, 12 px vertical padding on breadcrumb links. |
| C26 | P2 | 8 | all product cards · `ProductCard.tsx:205-271` | A quantity stepper on every listing card adds weight without a matching need | show only "Sepete Ekle" on equipment cards and set quantity in the quick-add panel or cart; keep the stepper for consumables (wire, tips), where multiples are normal. |
| C27 | P3 | 8 | product cards, product gallery, quick-add thumbnail · `ProductCard.tsx:63-72` (`bg-zw-grey-50`, padded), `ProductDetailParts.tsx:66, 94` | Photos sit as white rectangles inside a grey frame | make the frame white with the existing hairline border, or supply transparent cut-outs. On white the mixed image backgrounds disappear. |
| C28 | P3 | 7 | `/urun/*` · `ProductDetailParts.tsx:64-141` | The gallery offers no enlargement and no labels | open a full-screen viewer on click or tap with swipe and pinch; label thumbnails ("Fotoğraf 2 / 3"); when a variant has no photo of its own, fall back to the first real photo before the drawing. |
| C29 | P3 | 8 | listings · `ProductCard.tsx:93-126`, `:160-182` | Card rows are uneven inside: dead space and shifted price lines | clamp highlights to three single lines; reserve a fixed-height price area with the old price on the same line as the new one; add one structured line under the name for two key specs (for example "250 A · 380 V") drawn from the spec table. |
| C30 | P3 | 9 | `/arama` with no hits, selector results · `packages/i18n/src/tr.ts:862`, `app/(site)/arama/page.tsx:80-106`, `ProductGrid.tsx:12-19` | No-result messages point to categories without linking them | always follow the message with the four section links and three or four popular searches. |
| C31 | P3 | 6 | `/arama` · `app/(site)/arama/page.tsx:116-146` | Search "Sayfalar" tiles do not say what kind of page they are | group by type with a small heading each, replace the magnifier with a type icon (folder, book, calendar, shield), write subtitles as type plus one fact, allow two-line titles. |
| C32 | P3 | 4 | `/urun/forcearc-200-mma` · `ProductDetailParts.tsx:165-169` | The flash badge on the product page says "indirim" twice | use the card's wording on the page. |
| C33 | P3 | 10 | `/urun/*` · `ProductPageClient.tsx:191-234` | "SSS" and "Garanti" tabs are site-wide, not about the product | filter the FAQ to purchase, warranty and power-supply questions with a link to the full list; merge warranty into a facts row (C16) and free the tab for "Belgeler"; add a "Değerlendirmeler (n)" tab or anchor. |
| C34 | P3 | 1 | all catalog pages on phones · `components/common/Breadcrumbs.tsx:14-27` | The breadcrumb clips the current page on a phone with no cue | on phones show only the parent as a back link ("‹ Kaynak Makineleri"), or drop the current item and add an edge fade. |
| C35 | P3 | 4 | cards versus product page and quick-add panel · `ProductCard.tsx:163-177` (Inter 24 px bold), `ProductDetailParts.tsx:180` (Barlow Condensed 30 px bold) | The same price is set in two typefaces | choose one. Inter with tabular figures reads better for seven-digit prices; apply it on the product page and panel. |
