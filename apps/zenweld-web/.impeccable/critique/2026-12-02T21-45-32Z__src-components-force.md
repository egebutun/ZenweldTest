---
target: Brand and content pages
p3_count: 7
url: "http://localhost:3000/force"
pr: 
title: "Brand and content pages"
total_score: 21
max_score: 36
na_heuristics: 5
p0_count: 0
p1_count: 3
p2_count: 13
heuristics: [{"n":1,"score":2},{"n":2,"score":3},{"n":3,"score":3},{"n":4,"score":2},{"n":6,"score":3},{"n":7,"score":2},{"n":8,"score":2},{"n":9,"score":2},{"n":10,"score":2}]
target_identity: "file:/home/user/zenweldtest/apps/zenweld-web/src/components/force"
timestamp: 2026-12-02T21-45-32Z
slug: src-components-force
---
Method: dual-agent (A: isolated design-review sub-agent · B: isolated detector sub-agent)

> Target: Force, Hakkımızda, blog, news, events, videos, document libraries and legal pages; components in src/components/{force,events,video,documents,legal}. Review run on 2026-12-02 against a local production build in demo mode, at desktop (1440 px) and phone (390 px) plus the extra widths named below. Review only: no site code was changed.
> Finding IDs carry the area letter (B1, B2, …) and match the consolidated report given to the owner. Evidence paths that start with `$S/` are screenshots and scripts from the review session's scratch folder; they were not committed.

# Assessment A: Brand pages and content (cluster brand-content)

Reviewer scope: `/force`, `/hakkimizda`, `/blog`, `/blog/pulse-mig-nedir`, `/haberler`, `/haberler/zenweld-izmir-uretim-tesisi-acildi`, `/etkinlikler`, `/etkinlikler/win-eurasia-2026`, `/videolar`, `/msds`, `/kaynak-rehberi`, `/parti-sertifikalari`, `/yasal/kvkk`, `/yasal/iade`. I read these components: `components/force/{ForcePage,ForceSpecTable,ForceDealerMap,force-motion}.tsx`, `components/events/{BlogList,NewsList,NewsDetail,EventList,EventCard,EventDetail}.tsx`, `components/video/VideoLibrary.tsx`, `components/home/{VideoCover,VideoPlayer}.tsx`, `components/documents/DocumentLibrary.tsx`, `components/legal/LegalPageView.tsx`, `components/common/PageShell.tsx`, `app/(site)/hakkimizda/page.tsx`, `app/(site)/blog/[slug]/page.tsx`, the FORCE SAYFASI block of `app/globals.css` (lines 343–448), `packages/ui/src/theme.css` and `packages/ui/src/components/RichText.tsx` (with its defaults from `packages/data/src/seed/settings.seed.ts:118-125`). I also read the K-43, K-114, K-115, K-125 and K-160 decisions in `docs/KARARLAR.md`.

Viewports: I checked every baseline slice at 1440 and at 390. I captured 820 px (tablet) and 1280 px (laptop) myself for Force and Hakkımızda.

Extra states, all in `$S/work/A5/shots/`:
- the rest of the 390 px slices of Force and About (`m-force-rest-1..5`, `m-hak-rest-1..3`);
- the Force spec table on mobile, scrolled and unscrolled (`m-force-table*.png`);
- a dealer tapped on the mobile map (`m-force-dealer-tapped.png`);
- the Force page with reduced motion (`m-force-rm-01/02.png`);
- keyboard focus and hover on the Force lineup, a hover on the DNA cells, the ticker at t=0 and t=3 s, and focus on an event card (`d-force-*`, `d-events-focus-hover.png`);
- a video after pressing play (`d-video-playing.png`);
- 820 px and 1280 px slices (`tablet/`, `laptop/`).

Measurements were taken with Playwright `getComputedStyle` and `getBoundingClientRect`. Contrast figures are WCAG ratios computed from the token hex values, with alpha flattened onto the actual section background.

## Design specificity verdict

The cluster splits in two.

**Force and Hakkımızda are authored for this brand.** The Force hero could not be worn by an unrelated shop. It combines the chrome-gradient "FORCE" word, the owner's welder illustration rising out of it, the four real red machines on a lit floor line, and Barlow Condensed set very large with correct Turkish capitals ("SERİ", "DİJİTAL", "GÜÇ"). Hakkımızda reads as a real company: real flags-on-facade, factory and office photos, a dated timeline, and two addressed sites.

The Force page's mid-section vocabulary is a stock "premium product landing" kit: outlined ghost words, red radial halos behind every product, `-webkit-box-reflect` mirror reflections, an infinite red marquee and a graph-paper white band. It is executed well, but it is not specific.

**The editorial, document and legal pages are generic.** They use a grey band with an uppercase H1, then three-column bordered cards or a text column. Any template could wear them unchanged. Only the uppercase condensed headings and the red category eyebrow on blog cards tie them to the brand.

## Heuristic scores

| # | Heuristic | Score 0-4 or n/a | Key issue | Next point (finding IDs that would earn +1) |
|---|---|---|---|---|
| 1 | Visibility of system status | 2 | All nine events are past, but nothing says so on cards or details. Document pages show a bare "Henüz belge eklenmedi." with no status or route. | B6, B9 -> 3 |
| 2 | Match between system and real world | 3 | Mostly fluent Turkish trade language. Past events are written in the future tense ("lansmanını yapıyor"). The Force closing headline promises "see it up close" while its button leads to support. | B6, B20 -> 4 |
| 3 | User control and freedom | 3 | There are back links, filter clearing and removable spec-table columns. The ticker cannot be paused on touch or keyboard. The blog detail's only way back is a link at the very bottom. | B7, B12 -> 4 |
| 4 | Consistency and standards | 2 | Four page-header variants, three card behaviours, two "Sepete Ekle" colours, and three container edges on one page. | B10, B11, B12, B18 -> 3 |
| 5 | Error prevention | n/a | The cluster is read-only content. The only inputs are filters and the spec-table chips, and both are safe. | — |
| 6 | Recognition rather than recall | 3 | Everything is visible. There are no breadcrumbs or "you are here" cues on content pages, and the mobile spec table hides the machine names once you scroll. | B4, B12 -> 4 |
| 7 | Flexibility and efficiency of use | 2 | Force has anchor jumps and events have filters. Blog and news have no category filter. The document search exists only once files exist. | B9, B4 -> 3 |
| 8 | Aesthetic and minimalist design | 2 | Force shows each machine five times and the same 7–10 feature chips four times. Decoration has crept back against K-114. | B5, B7, B8 -> 3 |
| 9 | Help users recognize, diagnose, recover from errors | 2 | When YouTube covers fail, the user sees a broken-image glyph. Document open errors are handled well ("Dosya açılamadı…"). | B19 -> 3 |
| 10 | Help and documentation | 2 | The three document libraries (MSDS, guide, batch certificates) are dead ends with no alternative route, and "basılı sürümü sipariş edin" offers an action that does not exist. | B9 -> 3 |

**Total: 21 / 36 applicable (58 %), band Acceptable.**

## Cognitive load

Checklist failures, by area:

- **Force page: 4 failures (high).**
  - *Single focus:* each machine chapter carries a price, quantity stepper, red "Sepete Ekle", favourite heart, "Ürünü İncele", "Teknik Özellikler" and 7–10 feature chips. The brand story competes with a store.
  - *Chunking:* the feature-chip grids hold 7–10 items (`desktop-04`, `desktop-06`).
  - *Minimal choices:* there are 5 actions per chapter, and the page has 8 add-to-cart buttons and 8 steppers in total (4 chapters plus 4 table columns).
  - *Progressive disclosure:* every fact is shown in full four times. The shared features appear as chips in all four chapters and again in the "Güçlü. Dayanıklı. Kolay." grid.
- **Hakkımızda: 1 failure (low).** The 6-card "Ne sunuyoruz" grid and the 5-value row exceed 4 per group, but they are visually chunked well.
- **Editorial, document and legal pages: 0–1 (low).** The event filters (3 selects) are fine.

The worst decision point is a Force chapter's action row on a phone (`sheet-force-m1.png`, 4th panel): 5 controls plus 10 chips inside one screen.

## Emotional journey

- **Force.**
  - *The peak comes in the first viewport:* the hero is confident and specific.
  - *The valley is the four chapters:* about 1,400 px each, identical anatomy, the same chip grid. By ForceCut 45 the reader is scanning, not reading.
  - *The page lifts again at the white "Güçlü. Dayanıklı. Kolay." band,* which is the best summary on the page, and at the closing "FORCE'U YAKINDAN GÖRÜN."
  - *The end (peak-end rule) is weak:* the page closes on a light-grey commerce table and the footer. K-114 places the table last, so this is the owner's choice (see B20 and Questions).
- **Hakkımızda.** It has a steady, reassuring rhythm: grey hero, ink stats, white story, grey offer, ink timeline, white partnership, grey facilities, red/ink vision and mission, values, FAQ. The quiet ending (one FAQ, no CTA) matches K-160 and feels deliberate, not abandoned.
- **Editorial.** The tone is neutral. Events disappoint quietly: the page is titled "Etkinlik Takvimi" but holds only past fairs, which the reader discovers by reading dates.
- **Document pages are the real valley.** An owner arriving for an MSDS or a batch certificate meets a dashed box and no next step (B9).

## What is working

1. **The Force hero and the product photography.** The layering (silver FORCE word, welder, lit floor line, four machines at staggered depth, `ForcePage.tsx:85-157`) is genuinely brand-owned. It scales well from 1440 to 390 (`sheet-force-m1.png`), and Turkish diacritics in Barlow uppercase render cleanly.
2. **Reduced-motion and reveal handling are disciplined.**
   - `useReveal` (`force-motion.tsx:18-21`) and `globals.css:434-448` gate every animation behind `prefers-reduced-motion: no-preference`.
   - Under reduce, all content is visible immediately and the ticker becomes a static, scrollable strip (measured: `overflow-x: auto`, `animation-name: none`).
   - The reveal is a short 800 ms ease-out rise with staggered delays, which is exactly K-114's "soft fade".
3. **Image respect.**
   - News covers use `object-contain` in fixed 16:9 frames (`NewsList.tsx:40-46`), so posters with dates and phone numbers are never cropped (K-43).
   - Event logos are normalised by visual area (`EventCard.tsx:56-62`, `targetArea`), so WIN, Big 5, imatech and Hırdavat Fuarı read at equal weight. That is a thoughtful, uncommon touch.
4. **Hakkımızda section rhythm.** The alternating light, grey and ink bands, the 4-column timeline with the current year marked by a red rule (`hakkimizda/page.tsx:189`), and the address cards beside the facility photo make 8,400 px of owner text feel paced rather than long.

## Findings

### B1 · P1 · "Sepete Ekle" is clipped to "PETE EK" in the Force spec table at tablet widths
- Dimension: responsive
- Heuristic: 4
- Where: `/force` at 820 px (any width where the four columns fall below the button's intrinsic width, roughly 768–1100 px) · `components/force/ForceSpecTable.tsx:100`, `:196-198`
- Evidence: `$S/work/A5/crop-tablet-price.png` (from `shots/tablet/force-13.png`). The buttons read "PETE EK" and "ʼPETE EK", the 4th column's price is cut at the right edge, and the quantity stepper is squeezed to "– 1 +". At 1280 and 1440 it is fine (`rs-laptop-force-5.png`); at 390 the 170 px column minimum rescues it.
- What is wrong: the table sets `min-width: 132 + n*170` and `table-fixed`. At 820 the available width (about 756 px) is larger than that minimum, so the table does not scroll, but each column (about 150 px) is narrower than stepper, button and heart combined. The button label overflows and is clipped on both sides.
- Why it matters: the purchase action in the one place where an usta compares the four machines reads as broken on an iPad or small laptop. It looks unfinished to a corporate buyer.
- Fix: raise the per-column minimum to about 210 px whenever the price row is present, so the table scrolls sideways instead of compressing. Alternatively, stack the stepper above a full-width icon-plus-label button and let the heart sit beside the stepper. Never let the label clip: use `whitespace-nowrap` with `min-w-max`.
- Suggested command: /impeccable adapt
- Flags: —

### B2 · P1 · Small red and translucent-white labels on the dark Force sections fail contrast
- Dimension: colour
- Heuristic: 8
- Where: `/force` (all dark sections) and `/hakkimizda` (the vision box) · `ForcePage.tsx:92` (hero eyebrow, `text-zw-red-500`, 11–12 px), `:474` (SectionHead eyebrow, `text-zw-red-600` on dark), `:215` (card method label, 11 px red-500), `:291` (the "ÖNE ÇIKAN ÖZELLİKLERİ" h3, 11 px white/45), `:311` (stat labels, 11 px white/45); `hakkimizda/page.tsx:286` (the "VİZYONUMUZ" label, 12 px white/75 on red)
- Evidence: `force/desktop-01.png`, `desktop-02.png`, `desktop-03.png`, `sheet-force-m1.png`. Computed ratios:
  - red-600 #B82429 on #0e1012: **3.02:1**; on the steel chapters about **2.65:1**;
  - red-500 on #0a0b0d: **3.91:1**; on steel **3.32:1**;
  - white/45 on steel: **4.41:1**;
  - white/75 on red-600: **4.13:1**.
  
  All of these are 11–12 px text, so the AA threshold is 4.5:1.
- What is wrong: the brand red was designed for white backgrounds (6.3:1 there). On near-black it drops to about 3:1, and it is used exactly where text is smallest and most tracked-out (0.3 em uppercase eyebrows). The 45 % white micro-labels sit on the edge and fall below it on the lighter steel gradient.
- Why it matters: this is a WCAG AA failure. Phone users in a bright workshop lose the section labels ("ZENWELD FORCE SERİSİ", "MIG KAYNAK MAKİNASI", "AKIM AYAR ARALIĞI") that orient them.
- Fix:
  - On dark surfaces use `zw-red-400` (#D86266, 5.06:1 on ink) for small red text. Keep red-600 for fills and large display type only.
  - Raise small white labels to at least white/60 (about 6.8–7.2:1).
  - On the red vision box, use solid white for the label.
- Suggested command: /impeccable colorize
- Flags: systemic

### B3 · P1 · Card metadata (author, date) on blog and news is light grey at 12 px
- Dimension: colour
- Heuristic: 6
- Where: `/blog`, `/haberler`, and the "Diğer haberler" cards · `BlogList.tsx:47` and `NewsList.tsx:53` (`text-xs text-zw-grey-400`)
- Evidence: `blog/desktop-01.png` ("Zenweld Teknik Ekip · 28.08.2026"), `haberler/desktop-01.png` ("10.11.2026"). grey-400 #949AA1 on white is **2.84:1**.
- What is wrong: the date is the main recency cue for news, and it sits at the lowest contrast on the page.
- Why it matters: this is a WCAG AA failure. Dates are how a buyer judges whether news is current.
- Fix: use `text-zw-grey-500` (4.93:1) or grey-600 for metadata. Keep 12 px only if the colour is fixed, otherwise use 13 px.
- Suggested command: /impeccable colorize
- Flags: systemic (blog list, news list)

### B4 · P2 · On a phone the Force spec table shows one machine at a time behind a 132 px label column
- Dimension: responsive
- Heuristic: 6
- Where: `/force` at 390 px · `ForceSpecTable.tsx:93-100`
- Evidence: `$S/work/A5/shots/m-force-table.png`, `m-force-table-scrolled.png`, `sheet-force-rest.png` (panels 2–3).
  - The sticky label column takes 132 of 358 px (37 %).
  - About 1.3 machine columns are visible.
  - When scrolled sideways, the machine name scrolls out of view, so values lose their header.
  - The table is about 1,400 px tall, with the price and cart row at the very bottom.
- What is wrong: a sideways-scrolling matrix is the hardest table form on a phone, and the only scroll cue is a sliver of the next column.
- Why it matters: the usta comparing ForceMIG and ForceArc on a phone has to scroll sideways and down and remember which column they are in. K-115 frames this as a selection, not a comparison, so the phone does not need a matrix.
- Fix: below 640 px, render each selected machine as a stacked spec card (image, name, then rows as label/value pairs, then price and cart). The existing chips already drive which cards show. Keep the matrix from `sm:` up.
- Suggested command: /impeccable adapt
- Flags: —

### B5 · P2 · The Force chapters repeat the same content four times; the brand page becomes a long store aisle
- Dimension: layout
- Heuristic: 8
- Where: `/force` · `ForcePage.tsx:248-357` (Chapter), `:339-353` (feature chips), `:388-418` (Dna)
- Evidence: `force/desktop-03.png` to `desktop-07.png`; `sheet-force-m2.png`, `sheet-force-m3.png`.
  - Each machine's photo appears **5 times**: hero, lineup, chapter, closing strip and table.
  - The feature chips ("Aşırı ısınma… koruma modülü", "Elektromanyetik uyumluluk testi", "Jeneratör ile çalışabilme", "LCD dijital ekran", "IGBT teknolojisi", "Koruma sınıfı testi", "Sinerjik program") are identical across all four chapters.
  - The "Her Force'ta standart" grid then states the same shared features a fifth time.
  - The four chapters share one layout, about 1,400 px desktop and about 2,000 px mobile each.
- What is wrong: repetition with no variation in rhythm. The differentiators (TIG Pulse, pedal, 16 mm kopartma, D.200 makara) are buried among identical chips.
- Why it matters: the page is 10,000 px on desktop and 14,000 px on a phone. The comparison an usta actually needs (amperage, weight, what is unique) gets lost in sameness, and K-114 asked for "sade ve hafif".
- Fix:
  - In each chapter, show only the chips that are specific to that machine and let the DNA band carry the shared ones.
  - Alternatively, collapse the chip grid behind a "Tüm özellikler" disclosure.
  - Vary one chapter's composition (for example ForceCut with a cut-capacity visual) so the scroll has a second beat.
- Suggested command: /impeccable distill
- Flags: conflicts with K-114 (K-114 lists "özellik simgeleri" per machine from the catalogue; trimming them per chapter is an owner question)

### B6 · P2 · Events never say they are past; the details read in the future tense
- Dimension: states
- Heuristic: 1
- Where: `/etkinlikler`, `/etkinlikler/win-eurasia-2026` · `EventCard.tsx:66-74` (only "Devam ediyor" or "{n} gün kaldı" badges), `EventDetail.tsx:41-62`
- Evidence: `etkinlikler/desktop-01.png` and `desktop-02.png`: nine cards, all dated 2024–June 2026, none marked. On 2 Dec 2026 every one is past. `etkinlik-detail/desktop-01.png`: "Zenweld, 10–13 Haziran 2026'da … lansmanını **yapıyor**", "ziyaretçileriyle **buluşuyor**", with no past marker.
- What is wrong: upcoming events get a green or red badge, but past events get nothing. The default filter is "Tüm Etkinlikler" and the page is titled "Etkinlik Takvimi".
- Why it matters: a dealer or buyer reads it as an upcoming calendar and may plan to visit Hall 5, Stand C100 five months after the fair closed. That damages trust.
- Fix:
  - Add a neutral "Tamamlandı" badge (grey) to past cards and to the detail header, with a one-line note on the detail ("Bu etkinlik 13.06.2026'da sona erdi").
  - When no upcoming events exist, add a short line above the grid: "Şu an planlanmış yeni etkinlik yok; geçmiş etkinliklerimiz aşağıda."
- Suggested command: /impeccable clarify
- Flags: —

### B7 · P2 · The Force ticker is an endless marquee, against K-114's "only a soft fade"
- Dimension: motion
- Heuristic: 3
- Where: `/force` · `ForcePage.tsx:163-183`, `globals.css:439-440`
- Evidence: `d-force-ticker-t0.png` and `d-force-ticker-t3.png` (the strip has moved). The code comment in `force-motion.tsx:8` says "Sayfada tek hareket budur", but the CSS runs `zw-force-marquee 32s linear infinite`.
- What is wrong: the only pause is `:hover`, which does not exist on touch or for keyboard users. The strip repeats words that the chapters already say. It is the one perpetual motion on a page the owner asked to be still.
- Why it matters: the K-114 intent is a plain, light page. Continuous motion also pulls the eye while users read the lineup cards right below it. A strict reading of WCAG 2.2.2 (Pause, Stop, Hide) treats it as a failure for anyone who has not set reduced motion.
- Fix: stop the loop. Either render the ticker as a static red band with the five method words spaced across it, or animate one pass then stop. If it stays animated, add a visible pause control.
- Suggested command: /impeccable quieter
- Flags: aligned with K-114 (restores it); arguably WCAG 2.2.2

### B8 · P2 · Decoration has crept back on the Force page: glows, a torch arc, reflections, ghost words and hover theatrics
- Dimension: colour
- Heuristic: 8
- Where: `/force` · `globals.css:358-362` (floor line, 40 px glow), `:382-390` (`.zw-force-torch`, "torçun ucundaki ark": a white-blue core with an orange halo), `:401-410` (ghost words, halos, `-webkit-box-reflect`), `:393-398` (card glow scaling on hover), `ForcePage.tsx:403-405` (DNA cells flip to black with a red bar on hover)
- Evidence: `force/desktop-01.png` (torch flare and floor glow), `desktop-03.png` (ghost "MIG" behind the checklist), `desktop-05.png` (reflection under ForceArc), `shots/d-force-dna-hover.png` (a non-interactive cell turns black).
- What is wrong:
  - Each effect is static and subtle, but together they rebuild the "spark and glow" aesthetic that K-114 removed.
  - The torch arc is effectively a spark.
  - The DNA hover inverts plain text cells, which signals clickability where there is none.
- Why it matters: the owner explicitly asked for "sade ve hafif". The false hover affordance makes users click dead cells.
- Fix: remove the torch arc, the floor-line glow and the DNA hover inversion. Keep one effect per product, either the halo or the reflection, not both. Keep ghost words only if they do not sit under body text; move them to the photo side.
- Suggested command: /impeccable quieter
- Flags: aligned with K-114

### B9 · P2 · The three document libraries are dead ends, and their subtitles promise actions that do not exist
- Dimension: states
- Heuristic: 10
- Where: `/msds`, `/kaynak-rehberi`, `/parti-sertifikalari` · `DocumentLibrary.tsx:44-45`
- Evidence: `msds/desktop-01.png`, `kaynak-rehberi/desktop-01.png`, `parti-sertifikalari/desktop-01.png`, `sheet-msds-m1.png`. Each shows a dashed box saying "HENÜZ BELGE EKLENMEDİ." under subtitles that read:
  - "…buradan **sorgulayabilirsiniz**";
  - "Ücretsiz dijital kopyayı **edinin veya basılı sürümü sipariş edin**";
  - "…sertifikalarını **indirin**".
- What is wrong: the empty state has no text, no next step and no contact route. The search box is hidden until files exist, so the page says "sorgulayın" and offers nothing to query. The guide page's "basılı sürümü sipariş edin" has no mechanism at all, even once files exist.
- Why it matters: existing owners and corporate buyers (an MSDS for a safety audit, a batch certificate for a quality file) are exactly who PRODUCT.md names as users. A dead end sends them to the phone, which the site aims to prevent.
- Fix:
  - Give the empty state a sentence and an action: "Bu sayfaya belgeler ekleniyor. İhtiyacınız olan belgeyi ürün adı ve parti numarasıyla bize yazın." with buttons "İletişim" and "Servis Talebi" (or a mailto).
  - Rewrite the subtitles so they do not promise actions the page cannot deliver until it can.
- Suggested command: /impeccable onboard
- Flags: the single empty-state finding allowed for this cluster

### B10 · P2 · Page headers follow four different systems across the cluster
- Dimension: consistency
- Heuristic: 4
- Where:
  - (a) `PageHero` grey band with H1 and subtitle: blog, haberler, videolar, documents, legal, blog detail (`PageShell.tsx:35-42`);
  - (b) a white band with H1 and filters: etkinlikler (`EventList.tsx:71-75`);
  - (c) a white band with back link, date, then H1: haber detay (`NewsDetail.tsx:33-52`);
  - (d) a grey band with back link, a mixed-case H1 and a logo: etkinlik detay (`EventDetail.tsx:31-63`);
  - plus Hakkımızda (red eyebrow, no rule, 0.22 em tracking) and Force (eyebrow with a 40 px rule, 0.30 em tracking, `ForcePage.tsx:474`).
- Evidence: `blog/desktop-01.png`, `etkinlikler/desktop-01.png`, `haber-detail/desktop-01.png`, `etkinlik-detail/desktop-01.png`, `hakkimizda/desktop-01.png`, `force/desktop-02.png`.
- What is wrong: siblings in the same "Keşfet / Güncel" group open with different header anatomy. The editorial pages have no eyebrow, while Force and About each have their own. The event detail H1 is mixed case while every other H1 is uppercase (deliberate, to avoid "RİYADH", per the `EventDetail.tsx:43` comment).
- Why it matters: users rely on the header to recognise "I am in the news section". The cluster feels assembled from three kits rather than one site, which is the core of the "same site?" question.
- Fix: define one content-page header. It should be a grey band with an optional back link, an eyebrow naming the section ("HABERLER", "ETKİNLİKLER", "BLOG · TEKNİK REHBER"), the H1, then a meta line (date, place). Use it for every list and detail page. Use the Force eyebrow-with-rule style on Hakkımızda too, or drop the rule on Force, so the two brand pages share one eyebrow.
- Suggested command: /impeccable polish
- Flags: systemic

### B11 · P2 · Event cards use a different interaction model from blog and news cards
- Dimension: consistency
- Heuristic: 4
- Where: `/etkinlikler` · `EventCard.tsx:49` (`hover:shadow-lg` on a non-link `div`), `:92-97` (only the "Detaylar" button is a link)
- Evidence: `etkinlikler/desktop-01.png` and `desktop-02.png`; `shots/d-events-focus-hover.png`. Blog and news cards (`BlogList.tsx:26-30`, `NewsList.tsx:35-39`) are whole-card links with a red title on hover.
- What is wrong:
  - Event cards lift on hover like links but only respond on a small button.
  - The title and logo are not clickable.
  - Nine solid red "Detaylar" buttons make red the loudest thing on the page.
  - The button label is Title Case while brand buttons elsewhere are uppercase.
- Why it matters: users click the logo or title and nothing happens (Jordan). On a phone, the tap target is the button only. Red spent on nine identical secondary actions dilutes the brand accent.
- Fix: make the whole event card a link, like blog and news, with the title turning red on hover. Replace the red button with a text link "Detaylar →", or drop it. Keep red for status badges.
- Suggested command: /impeccable polish
- Flags: —

### B12 · P2 · Editorial detail pages have three different anatomies (back link, meta, ending)
- Dimension: consistency
- Heuristic: 3
- Where:
  - blog detail: no back link at the top, "← Blog" only after the body, no related posts, meta in the hero subtitle (`app/(site)/blog/[slug]/page.tsx:35-52`);
  - news detail: back link at the top, date above the H1, a "Diğer haberler" ending (`NewsDetail.tsx`);
  - event detail: back link at the top, no related events, ends on the gallery (`EventDetail.tsx`).
- Evidence: `blog-detail/desktop-01.png`, `haber-detail/desktop-01.png` and `desktop-03.png`, `etkinlik-detail/desktop-02.png`, `sheet-blog-detail-m1.png` (on mobile the only way back is below the body).
- What is wrong: the same kind of page ends three ways. Two of them end without a next step.
- Why it matters: content pages are where search visitors land (K-83 says search is the main way in). After reading, they need a way onward to a product or a sibling article.
- Fix: one detail template for all three:
  - a back link in the header;
  - meta (category · author · date, or date · place) in one consistent line;
  - the body;
  - a closing "Diğer yazılar / haberler / etkinlikler" row of three uniform cards.
- Suggested command: /impeccable layout
- Flags: systemic

### B13 · P2 · Long-form defaults are small and wide: 15 px body at 77–91 characters per line
- Dimension: typography
- Heuristic: 8
- Where: news, event and blog detail, and the Hakkımızda story · `RichText.tsx:151-158`, defaults `settings.seed.ts:118-125` (body 15 px, `#3d4348`), containers `max-w-3xl` (768 px)
- Evidence: measured characters per line:
  - news body: **91** (15 px);
  - event body: 74–84;
  - Hakkımızda story: 77–88 (15 px, 644 px column);
  - blog body: 84 (18 px lead style).

  Screenshots: `haber-detail/desktop-02.png`, `hakkimizda/desktop-02.png`.
- What is wrong: 15 px Inter at 90 characters is beyond the comfortable 60–75 range, and the size is smaller than the site's own 16–18 px lead and hero text. It reads as fine print.
- Why it matters: owner-written company text (K-160) and news are the cluster's main content. Older tradespeople on a laptop are the readers least tolerant of small, wide grey text.
- Fix: set the default `bodySize` to 17 px (the Görünüm setting stays adjustable) and constrain rich-text blocks to `max-w-[68ch]`. On Hakkımızda, give the story column the same 68ch measure.
- Suggested command: /impeccable typeset
- Flags: admin-adjustable (judged on defaults)

### B14 · P2 · Legal pages ignore their intended measure; lines run to the full 1,344 px
- Dimension: typography
- Heuristic: 8
- Where: `/yasal/*` (11 pages) · `LegalPageView.tsx:29` (`zw-container max-w-4xl`). `.zw-container` in `packages/ui/src/theme.css:71-76` is unlayered CSS, so its `max-width: 1440px` beats Tailwind's layered `max-w-4xl` utility.
- Evidence: measured paragraph width on `/yasal/iade` is **1,344 px**, and the returns notice runs **150 characters on one line**. See `yasal-iade/desktop-01.png` and `sheet-yasal-kvkk-d1.png`. The same `zw-container max-w-*` pattern appears in `app/(site)/servis-talebi/page.tsx:288` and `servis-talebi/durum/page.tsx:65` (outside this cluster, unverified there).
- What is wrong: the developer clearly intended a readable 896 px column, but the cascade silently cancels it.
- Why it matters: legal text is read to check rights (14-day return, KVKK). Full-width lines make re-finding the start of the next line hard. This bug may also affect form pages.
- Fix: wrap the content in an inner `<div className="max-w-[68ch]">` inside `.zw-container`, or move `.zw-container` into `@layer components` so utilities can override it.
- Suggested command: /impeccable typeset
- Flags: systemic (pattern used in 3 files)

### B15 · P2 · Article sub-headings are no bigger than body text and smaller than the gallery heading
- Dimension: typography
- Heuristic: 4
- Where: news, event, blog and legal pages · `RichText.tsx:105-122` (H2 at `headingSize` 18 px Barlow Condensed uppercase), `NewsDetail.tsx:73` and `EventDetail.tsx:73` ("FOTOĞRAFLAR" H2 at 24 px)
- Evidence: measured H2 span is **18 px** while the lead paragraph is **18 px Inter** (`haber-detail/desktop-02.png`: "CUMHURİYETİMİZİN 103. YILINDA…" is visually smaller than the paragraph above it). On `yasal-iade/desktop-01.png`, "CAYMA HAKKI" and "İADE KOŞULLARI" are tiny next to the 18 px disclaimer paragraph.
- What is wrong: 18 px condensed type has a smaller x-height than 18 px Inter, so in-article H2s read as labels, not section heads. Meanwhile the page-level "Fotoğraflar" H2 is 24 px, which inverts the hierarchy.
- Why it matters: scanning a long news story or a legal text depends on finding section starts.
- Fix: set the default `headingSize` to 24 px (with the red accent rule kept) and the gallery and related-content headings to the same 24 px, so all H2s on a page match.
- Suggested command: /impeccable typeset
- Flags: admin-adjustable (judged on defaults)

### B16 · P2 · On a phone, the event's date and venue box comes after the whole body and gallery
- Dimension: responsive
- Heuristic: 6
- Where: `/etkinlikler/[slug]` at 390 px · `EventDetail.tsx:67-128` (the `aside` is second in DOM order and stacks last)
- Evidence: `sheet-etkinlik-detail-m1.png`: the "TARİH / MEKAN" box appears in panel 3, after "Fuar Bilgileri" and the poster.
- What is wrong: the two facts a visitor needs (when and where) are at the bottom on mobile.
- Why it matters: Casey checks an event on the way to a fair. Date, hall and stand should be in the first screen.
- Fix: put the aside first on mobile (`order-first lg:order-none`) or repeat a compact date · venue line under the H1 in the header band.
- Suggested command: /impeccable adapt
- Flags: —

### B17 · P3 · The Force dealer-map markers are 16 px tap targets
- Dimension: accessibility
- Heuristic: 7
- Where: `/force` mobile · `ForceDealerMap.tsx:118` (`h-4 w-4`, a dot of 8–14 px)
- Evidence: measured marker size **16×16** at 390 px; `sheet-force-m4.png` (2nd panel) shows markers 4–10 px apart in the Marmara region.
- What is wrong: markers are too small and too close to hit with a thumb. The `select` and the list are an equivalent route, so this is not a blocker.
- Why it matters: tapping a city on the map is the natural gesture, and misses select the wrong province.
- Fix: give each marker a 32–44 px invisible hit area (`before:absolute before:-inset-3`) while keeping the visual dot. On mobile, consider hiding single-dealer dots behind their province fill and making the province the target.
- Suggested command: /impeccable harden
- Flags: —

### B18 · P3 · Three different container edges at the end of the Force page, and two "Sepete Ekle" colours
- Dimension: consistency
- Heuristic: 4
- Where: `/force` · the content uses `zw-container` (48 px gutter); the dealer map is centred `max-w-6xl` (`ForceDealerMap.tsx:71`, 144 px gutter at 1440); the spec table is `max-w-[1680px] px-6` (`ForcePage.tsx:430`, 24 px gutter). The chapter cart button is red (`CardCartButton accent`, `ForcePage.tsx:366`); the table cart button is black (`ForceSpecTable.tsx:198`).
- Evidence: `force/desktop-09.png`, `desktop-10.png`, `desktop-11.png`, `desktop-12.png`.
- What is wrong: the left edge jumps from 48 to 144 to 24 px across three consecutive sections, and the same primary action changes colour on the same page.
- Why it matters: it is a polish issue, but it is what makes the end of the page feel less composed than its start.
- Fix: put the map and table on `zw-container` (the table can still scroll inside it). Use one cart-button style per page.
- Suggested command: /impeccable polish
- Flags: —

### B19 · P3 · Video covers have no final fallback; a blocked YouTube shows broken-image glyphs
- Dimension: states
- Heuristic: 9
- Where: `/videolar` · `VideoCover.tsx:17-20, 42` (after the last candidate fails, the failing `src` stays)
- Evidence: `videolar/desktop-01.png` and `sheet-videolar-m1.png` show a broken-image icon at the top-left of every cover. Measured `naturalWidth` is 0 for `i.ytimg.com/…/hqdefault.jpg`. In this sandbox YouTube is unreachable, so the trigger is environmental, but in production it would be the same on any network that blocks YouTube (common on corporate and factory networks).
- What is wrong: there is no designed failure state. The play button and title still render, but the card looks broken.
- Why it matters: Riley and corporate buyers on filtered networks see a broken page. Pressing play then shows a blank black frame with no loading or blocked message (`d-video-playing.png`; unverified in production).
- Fix: when every candidate fails, hide the `img` and show a branded poster (the dark card plus the product photo or a category drawing) under the play button.
- Suggested command: /impeccable harden
- Flags: partly unverified (environment)

### B20 · P3 · The Force page's closing reads as an ending, but the page ends on a commerce table; the closing button is off-message
- Dimension: hierarchy
- Heuristic: 2
- Where: `/force` · `ForcePage.tsx:441-467` (FinalCta: "FORCE'U YAKINDAN GÖRÜN." with a "DESTEK VE GARANTİ" button to `/destek`, then the map), `:424-435` (Compare after it)
- Evidence: `force/desktop-09.png` to `desktop-12.png`; `sheet-force-rest.png`.
- What is wrong: the headline invites the visitor to see the machines in person, but the button under it goes to support and warranty. The emotional finale is then followed by a light-grey spec table and the footer. In peak-end terms the last impression is a data grid.
- Why it matters: the brand page's last message should be "here is where to get one". The map already does that, if it is allowed to be the end.
- Fix (owner question): either swap the order so the table comes before the closing and the page ends on the map, or keep the order and make the button a quiet text link under the map. Do not add a dealer button (K-115).
- Suggested command: /impeccable layout
- Flags: conflicts with K-114 (K-114 fixes the closing above the table and specifies the Destek ve Garanti button)

### B21 · P3 · On legal pages the "lead paragraph" styling promotes a disclaimer, and "SİPARİŞLERİM" is not a link
- Dimension: typography
- Heuristic: 6
- Where: `/yasal/*` · `LegalPageView.tsx:30, 37` (RichText with the default `lead=true`; `returnsNotice` is plain bold text)
- Evidence: `yasal-iade/desktop-01.png` and `sheet-yasal-iade-m1.png`. "Bu metin örnek bir taslaktır…" renders at 18 px black, larger than the section headings. The returns notice names "SİPARİŞLERİM menüsü" without linking it.
- What is wrong: legal texts have no lead paragraph, so the first paragraph, whatever it is, becomes the loudest line. The returns instruction makes the user hunt for the orders menu.
- Why it matters: it is a small thing, but the iade page is where a customer with a problem arrives.
- Fix: pass `lead={false}` for legal pages. Link "Siparişlerim" to the orders page and style the notice as an info box. (The sample-text sentence itself is content, but it should not be the first thing a customer reads once real text arrives.)
- Suggested command: /impeccable clarify
- Flags: K-02 adjacent (the "örnek taslak" wording is visible on public pages)

### B22 · P3 · Video cards print the same name twice
- Dimension: layout
- Heuristic: 8
- Where: `/videolar` · `VideoLibrary.tsx:116, 132-142`
- Evidence: `videolar/desktop-01.png`: each card shows the title "Y300 QCW Lazer Kaynak Makinesi", then a product chip "Y300 QCW Lazer Kaynak Makinesi". The five cards are identical except for the cover.
- What is wrong: when a video has no own title, `videoTitle` falls back to the product name, and the card then repeats it in the chip.
- Why it matters: it adds noise and the five videos look like duplicates. (Untitled videos are a content gap; the duplication is a layout choice.)
- Fix: when the title equals the product name, drop the H3 and let the product chip carry the name, or show a duration or ordinal ("Video 1/5") as the title.
- Suggested command: /impeccable distill
- Flags: —

### B23 · P3 · On Hakkımızda, red filled check squares look like checked form checkboxes
- Dimension: accessibility
- Heuristic: 2
- Where: `/hakkimizda` "Çözüm ortaklığı" · `hakkimizda/page.tsx:213-215`
- Evidence: `hakkimizda/desktop-06.png`, `sheet-hakkimizda-m3.png`.
- What is wrong: a 28 px red rounded square with a white tick is the exact visual of a checked checkbox.
- Why it matters: users may try to toggle them. It also clashes with the cluster's other list marker (thin red ticks on Force, red dots in RichText).
- Fix: use the thin red tick without the filled box (as on Force), or a numbered or iconised marker.
- Suggested command: /impeccable polish
- Flags: —

## Persona red flags

- **Casey (distracted mobile user)**
  - The Force page is 14,000 px on a phone.
  - The spec table needs both sideways and vertical scrolling, with names scrolling off (B4).
  - The map markers are 16 px (B17).
  - Event date and venue sit below the gallery (B16).
  - The ticker keeps moving with no way to pause on touch (B7).
- **Jordan (confused first-timer)**
  - "Etkinlik Takvimi" shows only past fairs with no label (B6).
  - Event cards lift on hover, but the title and logo do nothing (B11).
  - The document pages say "sorgulayabilirsiniz" / "sipariş edin" and offer nothing (B9).
  - "Force'u yakından görün" leads to Destek ve Garanti (B20).
- **Riley (stress tester)**
  - At 820 px the cart button text is clipped (B1).
  - Blocked YouTube shows broken images, then a blank player (B19).
  - Clearing all spec-table chips gives a sensible empty message (good).
  - The legal page's `max-w-4xl` silently has no effect (B14).
- **Project persona: workshop usta on a phone comparing ForceMIG 200 and ForceArc 200.**
  - The differentiators (A range, kg, MIG-only items) are diluted among identical chips (B5).
  - The comparison table shows one machine at a time (B4).
  - The red eyebrow labels that name each machine type are hard to read in daylight (B2).
- **Project persona: an existing owner or quality officer needing an MSDS or batch certificate.**
  - All three libraries are empty with no contact route (B9).
  - Footer links promise "MSDS" and "Parti Sertifikaları" but lead to dead ends. This user will phone.

## Minor observations

- At 1280×800 the Force hero's CTA row falls below the fold (`shots/laptop/force-01.png`). `min-h-[calc(100svh-72px)]` lets the content overflow on short laptop screens. Consider a `max-height`-aware welder size.
- "DÖRT YÖNTEM. TEK SERİ." wraps with "TEK" alone at the end of line 1 on a phone (`sheet-force-m1.png`); a `text-balance` would fix it.
- Hakkımızda "Biz kimiz": the text column is vertically centred against a 5:4 photo, leaving about 140 px of empty space above the first paragraph on desktop (`hakkimizda/desktop-02.png`). Top alignment reads more naturally.
- Hakkımızda numbers its offer cards 01–06 and its values 01–05, while K-114 bans sequence numbers on Force. This is acceptable for a different page, but it is another way the two brand pages differ in voice.
- The blog detail shows the excerpt as an 18 px lead and then RichText's own 18 px lead, so there are two lead paragraphs back to back (`blog-detail/desktop-01.png`).
- News letterboxing uses `zw-grey-100` bands. Wide banners leave about 40 px grey bars top and bottom in the list (`haberler/desktop-01.png`). This is acceptable under K-43; a white band would be quieter.
- Event gallery and news gallery images cannot be enlarged, so poster details (stand number, phone) are unreadable at 4:3 thumbnail size.
- In Force chapters, "Teknik Özellikler" in white/55 next to the white "Ürünü İncele" reads as disabled, although it passes contrast (6.2:1).
- Footer column headings ("Destek", "Garanti" …) are about 12 px Barlow bold, tiny next to 15 px links (seen on every page; outside this cluster's components).
- Document rows (from code only; no files exist to render) are well designed: a type badge, product link, lot number, size and date, and a "Görüntüle" or "İndir" button with an error Alert. The 10 px badge text is the only weak point (`DocumentLibrary.tsx:68`). Unverified visually.
- Focus visibility is acceptable across the cluster. Force uses the native white ring on dark backgrounds (`d-force-lineup-focus.png`), and event buttons use a thin native ring. Blog and news cards rely on the browser default, with no brand `zw-focus`.

## Questions to consider

1. If the Force page must stay "sade ve hafif" (K-114), should it really carry 8 quantity steppers and 8 cart buttons? Or should the brand page sell the series and hand off to product pages, keeping cart actions only in the final table?
2. Should the closing "Force'u yakından görün." be the last thing on the page, with the map as the answer, and the spec table moved above it? (This reopens K-114.)
3. Hakkımızda uses light surfaces with ink bands; Force uses dark steel with a white interruption. Which one is the brand's base, and should the other borrow its eyebrow and heading treatment so the two read as one company?
4. Could the editorial section be one "Güncel" system (one card, one header, one detail template) with blog, news and events as filters, rather than three pages built three ways?
5. Until real MSDS and certificate files exist, should those three pages be linked from the footer at all, or should they collapse into one "Belgeler" page with a request form?

## Top five

1. **B1** (P1): fix the clipped "Sepete Ekle" in the Force spec table at tablet widths. It is the most visibly broken thing in the cluster, and it is on a purchase action.
2. **B2** (P1): move small red and translucent labels on dark surfaces to red-400 or white/60+. This is an AA failure on the brand's flagship page, and the fix is a few class changes.
3. **B6** (P2): mark past events and say when none are upcoming. This stops visitors planning trips to fairs that have already closed, a trust issue on a page titled "Takvim".
4. **B9** (P2): give the three empty document libraries a sentence and a contact route. It turns a dead end into an after-sales path for exactly the owners PRODUCT.md names.
5. **B5** (P2, owner question): stop repeating the same chips and photos four times on Force. It shortens the 14,000 px phone scroll and lets each machine's real differentiators show, which is what K-114's "plain and light" asks for.

## Deterministic scan (Assessment B)

Impeccable's bundled detector (engine 0.1.34, 62 rules) scanned the public TSX sources (19 targets, with and without the design system) and 28 rendered pages at 1440 and 390 px through a DevTools port with the welcome overlay and cookie banner dismissed, plus the home page on a first visit. The rendered pages for this area: /force, /hakkimizda, /blog, /haberler, /etkinlikler, /videolar, /yasal/*. The live browser overlay step was skipped because no human-visible browser was attached. The summary below covers the whole public site; counts are page-by-viewport instances.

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
| B1 | P1 | 4 | `/force` at 820 px (any width where the four columns fall below the button's intrinsic width, roughly 768–1100 px) · `components/force/ForceSpecTable.tsx:100`, `:196-198` | "Sepete Ekle" is clipped to "PETE EK" in the Force spec table at tablet widths | raise the per-column minimum to about 210 px whenever the price row is present, so the table scrolls sideways instead of compressing. Alternatively, stack the stepper above a full-width icon-plus-label button and let the heart sit beside the stepper. Never let the label clip: use `whitespace-nowrap` with `min-w-max`. |
| B2 | P1 | 8 | `/force` (all dark sections) and `/hakkimizda` (the vision box) · `ForcePage.tsx:92` (hero eyebrow, `text-zw-red-500`, 11–12 px), `:474` (SectionHead eyebrow, `text-zw-red-600` on dark), `:215` (card method label, 11 px red-500), `:291` (the "ÖNE ÇIKAN ÖZELLİKLERİ" h3, 11 px white/45), `:311` (stat labels, 11 px white/45); `hakkimizda/page.tsx:286` (the "VİZYONUMUZ" label, 12 px white/75 on red) | Small red and translucent-white labels on the dark Force sections fail contrast | On dark surfaces use `zw-red-400` (#D86266, 5.06:1 on ink) for small red text. Keep red-600 for fills and large display type only. Raise small white labels to at least white/60 (about 6.8–7.2:1). On the red vision box, use solid white for the label. |
| B3 | P1 | 6 | `/blog`, `/haberler`, and the "Diğer haberler" cards · `BlogList.tsx:47` and `NewsList.tsx:53` (`text-xs text-zw-grey-400`) | Card metadata (author, date) on blog and news is light grey at 12 px | use `text-zw-grey-500` (4.93:1) or grey-600 for metadata. Keep 12 px only if the colour is fixed, otherwise use 13 px. |
| B4 | P2 | 6 | `/force` at 390 px · `ForceSpecTable.tsx:93-100` | On a phone the Force spec table shows one machine at a time behind a 132 px label column | below 640 px, render each selected machine as a stacked spec card (image, name, then rows as label/value pairs, then price and cart). The existing chips already drive which cards show. Keep the matrix from `sm:` up. |
| B5 | P2 | 8 | `/force` · `ForcePage.tsx:248-357` (Chapter), `:339-353` (feature chips), `:388-418` (Dna) | The Force chapters repeat the same content four times; the brand page becomes a long store aisle | In each chapter, show only the chips that are specific to that machine and let the DNA band carry the shared ones. Alternatively, collapse the chip grid behind a "Tüm özellikler" disclosure. Vary one chapter's composition (for example ForceCut with a cut-capacity visual) so the scroll has a second beat. |
| B6 | P2 | 1 | `/etkinlikler`, `/etkinlikler/win-eurasia-2026` · `EventCard.tsx:66-74` (only "Devam ediyor" or "{n} gün kaldı" badges), `EventDetail.tsx:41-62` | Events never say they are past; the details read in the future tense | Add a neutral "Tamamlandı" badge (grey) to past cards and to the detail header, with a one-line note on the detail ("Bu etkinlik 13.06.2026'da sona erdi"). When no upcoming events exist, add a short line above the grid: "Şu an planlanmış yeni etkinlik yok; geçmiş etkinliklerimiz aşağıda." |
| B7 | P2 | 3 | `/force` · `ForcePage.tsx:163-183`, `globals.css:439-440` | The Force ticker is an endless marquee, against K-114's "only a soft fade" | stop the loop. Either render the ticker as a static red band with the five method words spaced across it, or animate one pass then stop. If it stays animated, add a visible pause control. |
| B8 | P2 | 8 | `/force` · `globals.css:358-362` (floor line, 40 px glow), `:382-390` (`.zw-force-torch`, "torçun ucundaki ark": a white-blue core with an orange halo), `:401-410` (ghost words, halos, `-webkit-box-reflect`), `:393-398` (card glow scaling on hover), `ForcePage.tsx:403-405` (DNA cells flip to black with a red bar on hover) | Decoration has crept back on the Force page: glows, a torch arc, reflections, ghost words and hover theatrics | remove the torch arc, the floor-line glow and the DNA hover inversion. Keep one effect per product, either the halo or the reflection, not both. Keep ghost words only if they do not sit under body text; move them to the photo side. |
| B9 | P2 | 10 | `/msds`, `/kaynak-rehberi`, `/parti-sertifikalari` · `DocumentLibrary.tsx:44-45` | The three document libraries are dead ends, and their subtitles promise actions that do not exist | Give the empty state a sentence and an action: "Bu sayfaya belgeler ekleniyor. İhtiyacınız olan belgeyi ürün adı ve parti numarasıyla bize yazın." with buttons "İletişim" and "Servis Talebi" (or a mailto). Rewrite the subtitles so they do not promise actions the page cannot deliver until it can. |
| B10 | P2 | 4 | (a) `PageHero` grey band with H1 and subtitle: blog, haberler, videolar, documents, legal, blog detail (`PageShell.tsx:35-42`); (b) a white band with H1 and filters: etkinlikler (`EventList.tsx:71-75`); (c) a white band with back link, date, then H1: haber detay (`NewsDetail.tsx:33-52`); (d) a grey band with back link, a mixed-case H1 and a logo: etkinlik detay (`EventDetail.tsx:31-63`); plus Hakkımızda (red eyebrow, no rule, 0.22 em tracking) and Force (eyebrow with a 40 px rule, 0.30 em tracking, `ForcePage.tsx:474`). | Page headers follow four different systems across the cluster | define one content-page header. It should be a grey band with an optional back link, an eyebrow naming the section ("HABERLER", "ETKİNLİKLER", "BLOG · TEKNİK REHBER"), the H1, then a meta line (date, place). Use it for every list and detail page. Use the Force eyebrow-with-rule style on Hakkımızda too, or drop the rule on Force, so the two brand pages share one eyebrow. |
| B11 | P2 | 4 | `/etkinlikler` · `EventCard.tsx:49` (`hover:shadow-lg` on a non-link `div`), `:92-97` (only the "Detaylar" button is a link) | Event cards use a different interaction model from blog and news cards | make the whole event card a link, like blog and news, with the title turning red on hover. Replace the red button with a text link "Detaylar →", or drop it. Keep red for status badges. |
| B12 | P2 | 3 | blog detail: no back link at the top, "← Blog" only after the body, no related posts, meta in the hero subtitle (`app/(site)/blog/[slug]/page.tsx:35-52`); news detail: back link at the top, date above the H1, a "Diğer haberler" ending (`NewsDetail.tsx`); event detail: back link at the top, no related events, ends on the gallery (`EventDetail.tsx`). | Editorial detail pages have three different anatomies (back link, meta, ending) | one detail template for all three: a back link in the header; meta (category · author · date, or date · place) in one consistent line; the body; a closing "Diğer yazılar / haberler / etkinlikler" row of three uniform cards. |
| B13 | P2 | 8 | news, event and blog detail, and the Hakkımızda story · `RichText.tsx:151-158`, defaults `settings.seed.ts:118-125` (body 15 px, `#3d4348`), containers `max-w-3xl` (768 px) | Long-form defaults are small and wide: 15 px body at 77–91 characters per line | set the default `bodySize` to 17 px (the Görünüm setting stays adjustable) and constrain rich-text blocks to `max-w-[68ch]`. On Hakkımızda, give the story column the same 68ch measure. |
| B14 | P2 | 8 | `/yasal/*` (11 pages) · `LegalPageView.tsx:29` (`zw-container max-w-4xl`). `.zw-container` in `packages/ui/src/theme.css:71-76` is unlayered CSS, so its `max-width: 1440px` beats Tailwind's layered `max-w-4xl` utility. | Legal pages ignore their intended measure; lines run to the full 1,344 px | wrap the content in an inner `<div className="max-w-[68ch]">` inside `.zw-container`, or move `.zw-container` into `@layer components` so utilities can override it. |
| B15 | P2 | 4 | news, event, blog and legal pages · `RichText.tsx:105-122` (H2 at `headingSize` 18 px Barlow Condensed uppercase), `NewsDetail.tsx:73` and `EventDetail.tsx:73` ("FOTOĞRAFLAR" H2 at 24 px) | Article sub-headings are no bigger than body text and smaller than the gallery heading | set the default `headingSize` to 24 px (with the red accent rule kept) and the gallery and related-content headings to the same 24 px, so all H2s on a page match. |
| B16 | P2 | 6 | `/etkinlikler/[slug]` at 390 px · `EventDetail.tsx:67-128` (the `aside` is second in DOM order and stacks last) | On a phone, the event's date and venue box comes after the whole body and gallery | put the aside first on mobile (`order-first lg:order-none`) or repeat a compact date · venue line under the H1 in the header band. |
| B17 | P3 | 7 | `/force` mobile · `ForceDealerMap.tsx:118` (`h-4 w-4`, a dot of 8–14 px) | The Force dealer-map markers are 16 px tap targets | give each marker a 32–44 px invisible hit area (`before:absolute before:-inset-3`) while keeping the visual dot. On mobile, consider hiding single-dealer dots behind their province fill and making the province the target. |
| B18 | P3 | 4 | `/force` · the content uses `zw-container` (48 px gutter); the dealer map is centred `max-w-6xl` (`ForceDealerMap.tsx:71`, 144 px gutter at 1440); the spec table is `max-w-[1680px] px-6` (`ForcePage.tsx:430`, 24 px gutter). The chapter cart button is red (`CardCartButton accent`, `ForcePage.tsx:366`); the table cart button is black (`ForceSpecTable.tsx:198`). | Three different container edges at the end of the Force page, and two "Sepete Ekle" colours | put the map and table on `zw-container` (the table can still scroll inside it). Use one cart-button style per page. |
| B19 | P3 | 9 | `/videolar` · `VideoCover.tsx:17-20, 42` (after the last candidate fails, the failing `src` stays) | Video covers have no final fallback; a blocked YouTube shows broken-image glyphs | when every candidate fails, hide the `img` and show a branded poster (the dark card plus the product photo or a category drawing) under the play button. |
| B20 | P3 | 2 | `/force` · `ForcePage.tsx:441-467` (FinalCta: "FORCE'U YAKINDAN GÖRÜN." with a "DESTEK VE GARANTİ" button to `/destek`, then the map), `:424-435` (Compare after it) | The Force page's closing reads as an ending, but the page ends on a commerce table; the closing button is off-message | either swap the order so the table comes before the closing and the page ends on the map, or keep the order and make the button a quiet text link under the map. Do not add a dealer button (K-115). |
| B21 | P3 | 6 | `/yasal/*` · `LegalPageView.tsx:30, 37` (RichText with the default `lead=true`; `returnsNotice` is plain bold text) | On legal pages the "lead paragraph" styling promotes a disclaimer, and "SİPARİŞLERİM" is not a link | pass `lead={false}` for legal pages. Link "Siparişlerim" to the orders page and style the notice as an info box. (The sample-text sentence itself is content, but it should not be the first thing a customer reads once real text arrives.) |
| B22 | P3 | 8 | `/videolar` · `VideoLibrary.tsx:116, 132-142` | Video cards print the same name twice | when the title equals the product name, drop the H3 and let the product chip carry the name, or show a duration or ordinal ("Video 1/5") as the title. |
| B23 | P3 | 2 | `/hakkimizda` "Çözüm ortaklığı" · `hakkimizda/page.tsx:213-215` | On Hakkımızda, red filled check squares look like checked form checkboxes | use the thin red tick without the filled box (as on Force), or a numbered or iconised marker. |
