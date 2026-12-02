---
target: Home page and navigation
p3_count: 12
url: "http://localhost:3000/"
pr: 
title: "Home page and navigation"
total_score: 25
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 5
p2_count: 29
heuristics: [{"n":1,"score":2},{"n":2,"score":3},{"n":3,"score":2},{"n":4,"score":3},{"n":5,"score":3},{"n":6,"score":3},{"n":7,"score":2},{"n":8,"score":2},{"n":9,"score":2},{"n":10,"score":3}]
target_identity: "file:/home/user/zenweldtest/apps/zenweld-web/src/components/home"
timestamp: 2026-12-02T21-46-35Z
slug: src-components-home
---
Method: dual-agent (A: isolated design-review sub-agent · B: isolated detector sub-agent)

> Target: the home page and the global chrome (header, mega menus, mobile drawer, search overlay, footer, cookie banner, welcome overlay, 404); components in src/components/home, src/components/layout and src/components/search. Review run on 2026-12-02 against a local production build in demo mode, at desktop (1440 px) and phone (390 px) plus the extra widths named below. Review only: no site code was changed.
> Finding IDs carry the area letter (H1, H2, …) and match the consolidated report given to the owner. Evidence paths that start with `$S/` are screenshots and scripts from the review session's scratch folder; they were not committed.
> Shortened to fit the 64 KB saved-report limit: screenshot evidence lines of P3 findings removed; screenshot evidence lines removed; dimension and suggested-command lines removed; detail blocks of P3 findings removed (they remain in the All Findings table). The complete reviewer report is kept in the project files folder under `design-review-2026-12-02/`.

# Assessment A: Home page and global chrome

Reviewer scope: `/` (all thirteen sections), header, six mega menus, mobile drawer, search overlay, account dropdown, footer and newsletter, cookie banner, first-visit welcome overlay, 404 (`/boyle-bir-sayfa-yok`). Components read: `app/(site)/{page,layout,not-found}.tsx`, `components/layout/*`, `components/search/SearchOverlay.tsx`, `components/home/*`, `components/product/{ProductCard,ProductMarquee}.tsx`, `components/common/WelderAnimation.tsx`, `packages/ui/src/{theme.css,components/ReviewMarquee.tsx,FlashFrame.tsx,Button.tsx}`, home and mega-menu blocks of `app/globals.css`.

Viewports checked: 1440, 1280, 1024, 820, 390, 360. All baseline slices viewed (desktop 01–13, mobile 01–14, tablet 01, 03, 05–08, all 23 state shots, 404).

Extra states captured (all in `$S/work/A1/`, where `$S` = `$S`): first visit at 390 and 360 px with measurements, cookie settings window, deep landing on `/ekipmanlar`, tab order through the header and through the first-visit layers, focus rings on eleven controls (`focus-montage.png`), mega-menu diagonal pointer travel, product-card hover and focus inside a strip, add-to-cart and quick-add panel, reduced-motion home, mega menus at 1024 px, drawer expanded, search empty, no-result, typo and "teklif", newsletter error, mobile hero slides 2 and 3, hero autoplay under touch.

Not findings (sandbox artefacts): grey map tiles and broken video covers. The session proxy blocks `tile.openstreetmap.org` and `i.ytimg.com`.

## Design specificity verdict

**Authored at the top, template from the middle down.** The first two screens could only belong to a welding brand: the workshop photograph with embers, the brushed-steel and blueprint slide treatments, the laser sweep on the Jasic slide, numbered slide tabs, the outlined series words (FORCE, LAZER), and category cards that name processes the way the trade does ("MIG (GMAW) Gazaltı", "MMA (Stick) Örtülü Elektrot"). The welder illustration in the welcome overlay is the single most characterful asset on the site.

From the Force strip onward the page turns into a stock shop: three identical auto-scrolling card rows, a numbered icon grid ("Neden Zenweld?") that is a SaaS-landing trope, a testimonial conveyor, a six-column link footer, a bare 404. A tool shop or an electronics store could wear sections 4 to 13 unchanged. The marketplace flame effect on discounted cards works against the "formal siz, short factual sentences" voice in PRODUCT.md.

The best asset is spent on an interstitial people close as fast as they can. The pages where it would earn goodwill (404, empty categories, empty search) have nothing.

## Heuristic scores

| # | Heuristic | Score | Key issue | Next point |
|---|---|---|---|---|
| 1 | Visibility of system status | 2 | Header never shows where you are; strips give no position or extent; cookie settings appears to do nothing on first visit. Hero progress tabs and add-to-cart feedback are good. | H12, H13, H6 → 3 |
| 2 | Match between system and real world | 3 | Trade vocabulary is right. Drift in names for the same thing; newsletter button says "Kayıt Ol". | H29, H46, H26 → 4 |
| 3 | User control and freedom | 2 | Six self-moving regions with no pause control; strips cannot be advanced by hand with a mouse; forced overlay on every session; account menu will not close. | H1, H2, H6, H25 → 3 |
| 4 | Consistency and standards | 3 | Tokens and type are coherent. Three carousel patterns, hand-rolled buttons, two focus-ring styles. | H4, H38, H46 → 4 |
| 5 | Error prevention | 3 | Hover menus switch under a moving pointer; Enter in search opens an unrelated article. | H10, H26 → 4 |
| 6 | Recognition rather than recall | 3 | Purchase terms ride a conveyor; products hidden off-screen in strips; quote route absent from the chrome. | H19, H6, H31 → 4 |
| 7 | Flexibility and efficiency | 2 | ⌘K search with typo tolerance is a real accelerator. Keyboard path is 340 tab presses to the dealer finder; mega menus are mouse-only. | H3, H11, H30 → 3 |
| 8 | Aesthetic and minimalist design | 2 | Too much moves, repeats or glows: duplicate cards in view, three look-alike strips, flames, red saturation, a footer two phone screens tall. | H1, H7, H8, H20, H28 → 3 |
| 9 | Error recognition and recovery | 2 | Newsletter error is clear. No-result search and the 404 are dead ends. | H27, H32 → 3 |
| 10 | Help and documentation | 3 | FAQ on the home page and a well-described support menu. Phone number is not tappable; search buries support pages. | H30, H26, H31 → 4 |

**Total 25/40: Acceptable** (significant improvements needed before users are happy).

## Cognitive load

Checklist: 3 of 8 fail, **moderate**.

- **Single focus: fail.** In the first desktop viewport four things move at once (Ken Burns zoom, embers, the progress bar, the trust conveyor). Down the page there are six self-moving regions.
- **One thing at a time: fail** on first visit. A consent decision and a welcome dialog arrive together and overlap (H1).
- **Minimal choices: fail** at the first decision point. On a phone the first screen offers six controls across two stacked layers (close, two overlay buttons hidden under the banner, three cookie buttons). The header carries 7 nav items plus 4 utilities; each strip card carries 6 controls.
- Chunking: borderline pass. Trust strip has 8 items, the footer's legal column 11, a strip card 11 elements.
- Grouping, visual hierarchy, working memory, progressive disclosure: pass. Sections are clearly bounded, section titles are unmissable, the FAQ accordion and quick-add panel disclose on demand.

Decision points with more than four visible options: top navigation (7), category grid (8 + 3, acceptable for a catalog index), strip card (favourite, photo, name, −, +, add), footer (37 links).

## Emotional journey

**First ten seconds on a phone (measured, `work/A1/first-mobile-1-both.png`, `first-small-1-both.png`):**

- 0.0 s: header and hero paint.
- 0.45 s: the page dims and blurs; the welcome dialog fades in. The cookie banner is already there, covering the bottom 42% of a 390×844 screen (51% of 360×740) and both of the dialog's buttons.
- The visitor sees a cartoon welder, the logo, "ZENWELD'E HOŞ GELDİNİZ", half a sentence, then a wall of consent text with three buttons. Two dismissals before any product. If they tap "Tanımlama Bilgisi Ayarları" nothing visible happens (H13).
- After both dismissals: a strong hero. This is the peak.

**Peak:** hero, then "Ne arıyorsunuz?" with real machines. A usta recognises his category within one scroll.

**Valley:** the three product strips. Everything slides, the same machine passes twice, nothing says how many there are. On a phone this is 2,300 px of sideways-moving cards.

**End (peak-end rule):** the page closes on placeholder blog covers, then 150 px of white, then a white footer whose longest column is eleven legal documents. The last impression is paperwork. The two strongest closing elements (quote and dealer cards) sit above the FAQ.

**Reassurance at the high-stakes moment:** the facts that settle a ₺1 million purchase (instalments, free shipping threshold, 14-day return, warranty extension) are on a conveyor that shows one and a half of eight at a time on a phone. Reviews arrive at 80% of page depth.

## What is working

1. **The hero's control strip.** Numbered tabs double as progress bars, so the visitor always knows which slide is on, how long it has left and how many there are (`HomeHero.tsx:110-159`). It pauses on hover and on keyboard focus, swipes on touch, and stops entirely under reduced motion (verified: `work/A1/rm-hero.png`, no advance in 8.5 s). Each of the three looks is tied to its subject rather than decorative.
2. **"Ne arıyorsunuz?"** is the right second screen. Eight process categories with real machine photos, product counts and the abbreviations welders search by. Two columns on a phone keep six categories within a screen and a half.
3. **Add to cart from a card closes the loop.** The button turns green and reads "SEPETE EKLENDİ", the header badge increments, and optioned products open a compact, well-ordered panel (option, discount, price with and without KDV, quantity, one red button) on both desktop and phone (`work/A1/d-card-added.png`, `d-quickadd-or-added.png`, `m-quickadd.png`).
4. **Search is fast and forgiving.** Typing "kanak" still finds kaynak machines; results carry thumbnail, category and price; arrow keys and Enter work; ⌘K/Ctrl+K opens it (`work/A1/d-search-kanak.png`). Reduced-motion handling is consistently written across `globals.css` and `theme.css`, which is rarer than it should be.

Also good: the "Destek ve Garanti" menu treats after-sales as a destination with one-line descriptions per row, which is PRODUCT.md principle 3 made visible.

## Motion inventory

| Motion | Where | Timing | Verdict |
|---|---|---|---|
| Slide cross-fade, text rise, product slide-in | `globals.css:160-222` | 700 ms / 800 ms / 1.1 s, once per slide | Serves. Marks the slide change. |
| Ken Burns on the photo | `globals.css:217-219` | 9 s ease-out, once | Serves, quietly. Never completes (slide lasts 7 s); harmless. |
| Laser sweep | `globals.css:226-228` | 2.6 s, once, desktop only | Serves. The one effect that explains its product. |
| Embers (10–14 particles) | `globals.css:230-240` | 4.6–6.6 s, infinite | Atmosphere. Redundant on the photo slide, which already has sparks. Never stops. |
| Floating product, breathing glow | `globals.css:223-225, 263-266` | 6 s, infinite | Decoration. Low amplitude, tolerable, generic. Never stops. |
| Hero auto-advance | `HomeHero.tsx:124-132` | 7 s per slide (panel range 4–12 s) | Useful, but no pause control on touch (H2). |
| Trust conveyor | `globals.css:301-310` | 48 s loop, infinite | Works against the user: hides seven of eight facts on a phone (H19). |
| Product strips ×3 | `ProductMarquee.tsx:58-73` | 24 px/s, infinite | Works against the user: moves the things they need to read and click (H2, H3, H6). |
| Review conveyor | `packages/ui/.../ReviewMarquee.tsx:99-104` | 22 px/s, infinite | Ambient and tolerable for testimonials; still moves paragraphs while they are read. |
| Flash-discount flames and flowing frame | `theme.css:245-331` | 2.4 s per flame, 5 s frame, infinite | Noise. Reads as smudges; competes with the price (H20). |
| Mega-menu reveal, content rise, backdrop blur | `globals.css:40-63` | 420 ms + 380 ms (90 ms delay), 14 px blur | Too slow and too heavy for hover navigation (H10, H45). |
| Welder animation | `theme.css:128-210` | loops 0.5–4 s, infinite while open | Delightful craft in the wrong place. Arc opacity steps about seven times per 1.4 s on a small area (unverified against flash thresholds). |

Never stops while on screen: embers, float, glow, trust conveyor, three product strips, review conveyor, flames, welder.

## Findings

### H1 · P1 · First visit on a phone: two stacked interruptions, and the banner hides the dialog's own buttons
- Heuristic: 3, 8
- Where: every public route except `/hesabim/*` · `components/layout/WelcomeOverlay.tsx:31-38, 70` · `components/layout/CookieBanner.tsx:61` · `app/(site)/layout.tsx:50, 58`
- What is wrong: The welcome dialog (z-index 400) opens 450 ms after load on any landing page and again in every new tab or session (`sessionStorage`). The cookie banner (z-index 500) sits on top of it and covers "Keşfetmeye Başla" and "Bayi Bul" completely. The visitor must make two dismissals before seeing content. The dialog says nothing the hero does not say, and its primary button sends a visitor who landed on a product page from Google away to `/ekipmanlar`.
- Why it matters: PRODUCT.md assumes most visitors arrive from search on a phone and makes speed a standing priority (K-83). The first interaction with the brand is closing things, and a returning owner who only wants to register a warranty is greeted like a stranger each session.
- Fix: Remove the dialog as a blocking layer. If the owner wants the welcome moment, show it once per browser (`localStorage`), only on `/`, only after cookie consent is resolved, and never over a deep landing. Better: move the welder illustration into the 404, empty-category and empty-search states and let the hero do the welcoming.
- Flags: systemic (all public pages)

### H2 · P1 · Six self-moving regions, none with a pause control that touch or keyboard users can reach
- Heuristic: 3
- Where: `/` · `components/home/HomeHero.tsx:75-78` · `components/home/TrustStrip.tsx:30` and `app/globals.css:305-310` · `components/product/ProductMarquee.tsx:108-111` · `packages/ui/src/components/ReviewMarquee.tsx:139-150`
- What is wrong: The hero, the trust conveyor, three product strips and the review conveyor start by themselves and run indefinitely. The only pause is mouse hover (plus keyboard focus in the hero, and a finger held down on the strips). There is no pause button anywhere. A phone user cannot stop the hero; nobody can stop the trust strip without a mouse.
- Why it matters: People read specs and prices on these cards. Content that moves for more than five seconds without a way to pause, stop or hide it fails WCAG 2.2.2 (Level A), and it is tiring for anyone reading at their own pace.
- Fix: Add one visible pause/play button to the hero control strip. Make the trust strip static (H19). Convert the product strips to user-driven carousels (H6). If the review conveyor stays, give it a pause button and pause it on focus.
- Flags: systemic

### H3 · P1 · The three product strips cost a keyboard user 306 tab stops and the focused card slides away
- Heuristic: 7
- Where: `/` · `components/product/ProductMarquee.tsx:23, 102-103, 117-121`
- What is wrong: To loop seamlessly, each strip prints its list twice, and short lists are first padded to eight. Every copy is focusable and is read by screen readers (no `aria-hidden` or `inert` on duplicates). Each card has six stops (favourite, photo, name, −, quantity, +, add). Focus does not pause the scroll, so the focused control drifts and eventually jumps when the loop resets.
- Why it matters: A keyboard or switch user must press Tab several hundred times to get from the hero to the dealer map, FAQ or footer, hearing each discounted product four times.
- Fix: Render each product once. Stop auto-scroll when focus enters the strip. Give the strip a labelled region with previous/next buttons, and let one tab stop per card (the card link) be enough until the user chooses to enter the card's controls.
- Flags: none

### H4 · P1 · The shared focus ring vanishes on red surfaces and is under 3:1 on dark ones
- Heuristic: 4
- Where: every page using `.zw-focus` · `packages/ui/src/theme.css:106-109` · on home: `HomeSections.tsx:166, 212, 314`, `HomeHero.tsx:171, 276, 284`, `CategoryShowcase.tsx:112`
- What is wrong: The ring is always brand red with a 2 px offset. On a red card it is red on red. On steel sections it falls below the 3:1 needed for a focus indicator. The site's own helper produces a worse result than the browser default in exactly the sections that carry the main calls to action.
- Why it matters: A keyboard user loses their place on the quote, product-finder and dealer-application buttons. WCAG 2.4.7 and 1.4.11.
- Fix: Make the ring adapt to its surface: ink on light, white on dark and on red. A two-tone ring (white inner, ink outer) works everywhere with one rule.
- Flags: systemic

### H5 · P1 · Tertiary text in `zw-grey-400` reads at 2.84:1
- Heuristic: 8
- Where: `packages/ui/src/components/ReviewMarquee.tsx:173` (product name under each review) · `components/layout/MegaMenu.tsx:168` (category counts) · `components/layout/Header.tsx:150` (shortcut hint) · `components/search/SearchOverlay.tsx:106` (placeholder)
- What is wrong: 12 px text set in the 400 grey fails 4.5:1. The neighbouring 500 grey (#6B7178) passes on white at 4.93:1 but drops to 4.40:1 on the grey-100 category cards ("1 ürün", `CategoryShowcase.tsx:83`).
- Why it matters: Rated P1 under the brief's AA rule. Practical impact is modest (the text is secondary), but the review's product name is the part that makes a testimonial relevant to a buyer, and it is the faintest text on the card.
- Fix: Retire grey-400 for text; use grey-500 on white and grey-600 on grey-100/grey-50. Keep grey-400 for icons and dividers.
- Flags: systemic

### H6 · P2 · Product strips give no way to move them and no sign of how much there is
- Heuristic: 6
- Where: `/` Force, Jasic, Hot Sale · `components/product/ProductMarquee.tsx:105-123`
- What is wrong: There are no arrows, dots, counter or scrollbar (`zw-no-scrollbar`). Hovering pauses the strip, so a mouse user who points at the row to read it can no longer see anything new; the only way forward is to move the pointer away and wait about 11 s per card at 24 px/s. The first card is routinely half cut off on the left (`desktop-04.png`, `mobile-05.png`). With reduced motion on, 5 of 10 Force products are simply off-screen with no affordance.
- Why it matters: Half of the Force range and whichever discounts happen to be off-screen are invisible unless the visitor waits. A buyer comparing two machines cannot bring them side by side.
- Fix: Replace the conveyor with a snap-scrolling row: previous/next buttons at the heading (next to "Tümünü Gör"), a "3 / 10" counter or a thin progress line, cards aligned to the container edge at rest, free swipe on touch. No auto-scroll.
- Flags: none

### H7 · P2 · The same product appears twice in one viewport, and heads two strips
- Heuristic: 8
- Where: `/` · `components/product/ProductMarquee.tsx:23, 102-103`
- What is wrong: A strip with four products is padded to eight and doubled to sixteen. At 1440 px five and a half cards fit, so the visitor sees the first product again before the row has shown anything new. It reads as filler, and the "flash discount" loses urgency when it is in view twice.
- Why it matters: It makes a 35-product catalog look like a 4-product one and undermines "say only what is true".
- Fix: Show each product once. When a strip has fewer cards than fit, lay them out as a static row (left-aligned, or four across) with no scrolling at all.
- Flags: none

### H8 · P2 · Three look-alike product strips back to back fill a quarter of the page
- Heuristic: 8
- Where: `/` sections 4–6 · `components/home/HomeSections.tsx:36-146`
- What is wrong: Force, Jasic and Hot Sale use the same card, the same row, the same motion and the same heading block. Only the background changes (steel, white, grey). The order is fixed by K-47, but nothing requires the three to look the same.
- Why it matters: After the first strip the visitor has learned the pattern and scrolls past the next two; the laser range (the highest-value products) gets the same treatment as a clearance row.
- Fix: Keep the order, vary the form. Force: one featured machine large on the steel background with three or four smaller cards beside it. Jasic: three process tiles (kaynak, temizleme, markalama) that reuse the blueprint look from the hero, since four laser products do not need a scroller. Hot Sale: the one true scrolling row, with discount as the organising fact.
- Flags: none (order untouched; K-47 respected)

### H9 · P2 · A home-page teaser card carries eleven elements
- Heuristic: 8
- Where: `/` strips · `components/product/ProductCard.tsx:49-128, 251-264`
- What is wrong: In 250 px a card holds badge, favourite, photo, product code, name, three bullets, price, struck price, KDV line, quantity stepper and add button. The stepper has the same visual weight as the price. Price rows do not line up between in-stock and out-of-stock cards (y 583 vs 627 in the same row).
- Why it matters: For machines priced around ₺1 million the question on the home page is "which one", not "how many". The quantity box is the least-used control and takes a full row on every card.
- Fix: On home strips, drop the product code and the stepper, keep one "Sepete Ekle" button (quantity can be set in the quick-add panel or the cart), and pin the price row to a fixed position.
- Flags: conflicts with K-126 (quantity box on all product cards)

### H10 · P2 · Mega menus switch under a moving pointer and blur the page on any pass-over
- Heuristic: 5
- Where: all pages, ≥1024 px · `components/layout/Header.tsx:71, 97, 123, 132` · `components/layout/MegaMenu.tsx:131, 159` · `app/globals.css:40-63`
- What is wrong: Menus open and switch on `mouseenter` with no delay and no tolerance for diagonal travel, and close the instant the pointer leaves the header. Because "Tümünü Gör" is in the same place in every menu, the visitor clicks into the wrong section without noticing. Crossing the nav on the way to the search box triggers a 14 px blur of the whole page and a 420 ms reveal.
- Why it matters: The three-pane menu is built around moving right from group to category to product. That is exactly the movement that breaks it.
- Fix: Add hover intent: open after about 120 ms of rest, keep the current item while the pointer travels toward the open panel (a "safe triangle"), and close after about 250 ms outside. Make the group column switch on click or on a short dwell. Shorten the reveal to 150–200 ms and replace the blur with a plain scrim.
- Flags: none

### H11 · P2 · Mega menus are mouse-only; the one that opens from the keyboard puts its contents four stops away
- Heuristic: 7
- Where: all pages · `components/layout/Header.tsx:119-138, 251-258`
- What is wrong: Five of the six menus are links that open only on hover. "Keşfet" is a button, but the panel is rendered after the utility icons in the DOM. No item exposes an expanded/collapsed state.
- Why it matters: Keyboard users get a different, poorer site: section landing pages instead of the product previews, and for "Keşfet" a panel that seems empty.
- Fix: Give every menu item a disclosure button (or split link + chevron button), render the panel directly after its trigger in focus order, expose `aria-expanded`, and close on Escape with focus returned to the trigger.
- Flags: none

### H12 · P2 · The header never shows which section you are in
- Heuristic: 1
- Where: all pages · `components/layout/Header.tsx:104-108`
- What is wrong: The only highlighted state is "menu open". There is no current-section style.
- Why it matters: A visitor who lands on a category from Google has only the small breadcrumb to tell them where they are in a four-level catalog.
- Fix: Mark the current section in the nav (ink text plus a 2 px ink or red underline) and the current item in the drawer. Do not use the red reserved for FORCE.
- Flags: systemic

### H13 · P2 · "Tanımlama Bilgisi Ayarları" opens behind the welcome dialog, so the button looks dead
- Heuristic: 1
- Where: first visit, all pages · `components/layout/CookieBanner.tsx:79, 93` · `packages/ui/src/components/Modal.tsx`
- What is wrong: On a first visit the settings window's z-index is below the welcome dialog's 400. The window itself is empty by decision (K-49), which is a separate matter; the defect is that pressing the button produces no visible response.
- Why it matters: The reject and settings paths of a consent banner must work as visibly as accept. A button that does nothing reads as a dark pattern even when it is an accident.
- Fix: Resolved by H1 (no dialog during consent). Independently, put modals opened from the banner above every other layer, and scope Escape to the top-most layer only.
- Flags: none (the empty window is K-49)

### H14 · P2 · The cookie banner takes 42–51% of a phone screen
- Heuristic: 8
- Where: first visit, all pages · `components/layout/CookieBanner.tsx:63-89` · `packages/i18n/src/tr.ts:1105`
- What is wrong: A 44-word paragraph in 14 px text, then three full-width stacked buttons. The title says "Tanımlama Bilgileri" while the link says "Çerez Politikası".
- Why it matters: Half the first screen of every first visit is legal text about cookies the site does not yet set (K-49).
- Fix: Cut the copy to one sentence with the policy link. On phones put reject and accept side by side at equal size with settings as a text link beneath. Target under 180 px. Use one word for cookies throughout.
- Flags: none (three choices kept, K-49)

### H15 · P2 · Navigation advertises an empty catalog
- Heuristic: 8
- Where: all pages · `components/layout/MegaMenu.tsx:168-171, 251-253` · `components/layout/MobileDrawer.tsx:78-87` · `components/home/CategoryShowcase.tsx:120-122`
- What is wrong: The missing products are a known content gap. The design problem is that the layout has no state for it: three of four catalog menus open a full three-pane panel to show zeros and an apology, and the home page counts categories ("28 kategori") where it counts products elsewhere.
- Why it matters: A first-time visitor hovering three menus in a row concludes the shop is unfinished.
- Fix: When a section has no products, collapse its menu to a single column of groups with no counts and no product pane, hide zero counts everywhere, and reword the home cards to describe what the section is rather than how many categories it has.
- Flags: this is my one empty-state finding

### H16 · P2 · At 1024 px the mega menu's product pane wraps names one word per line
- Heuristic: 8
- Where: 1024–1279 px · `components/layout/MegaMenu.tsx:103-109, 217`
- What is wrong: Fixed 230 px and 260 px columns leave about 440 px for a three-column product grid.
- Fix: Below 1280 px use two product columns and narrow the first two panes (200/220 px), or stack thumbnail above name.
- Flags: none

### H17 · P2 · Güvenlik, Aksesuarlar and Dolgu Metalleri cards clip between 768 and 1023 px
- Heuristic: 8
- Where: `/` · `components/home/CategoryShowcase.tsx:107-124`
- What is wrong: Three columns start at `md`, but each card needs a 96 px image, a 24 px title and an arrow in about 240 px.
- Fix: Keep one column until `lg`, or stack image above text in the three-column range.
- Flags: none

### H18 · P2 · The quote card's heading jumps to the right edge between 640 and 1023 px
- Heuristic: 4
- Where: `/` · `components/home/HomeSections.tsx:310`
- What is wrong: `self-end` is meant for the desktop subgrid row; in the single-column flex layout it aligns the heading to the right.
- Fix: Apply the end alignment only at `lg`.
- Flags: none

### H19 · P2 · Purchase terms ride a conveyor
- Heuristic: 6
- Where: `/` · `components/home/TrustStrip.tsx:17-35` · `app/globals.css:301-310`
- What is wrong: Eight facts scroll past at a 48 s loop. On a phone a visitor must watch for most of a minute to learn about instalments, free shipping and the return period. One item is a 35-character payment list set in 26 px display type ("Havale & Kredi Kartı & Vadeli & Çek"), far longer than the others. The strip moves directly under a hero that is also moving.
- Why it matters: These are the answers to "can I afford it and can I send it back". They should be readable at a glance, not caught in passing.
- Fix: Keep the wording (K-47 fixes the texts, not the motion). Show four items as a static row on desktop and a 2×2 grid on phones, chosen for the buyer (instalments, shipping, return, warranty extension), with the rest on the relevant pages.
- Flags: none (texts unchanged; K-47 respected)

### H20 · P2 · Flash-discount flames read as red smudges and never stop
- Heuristic: 8
- Where: `/` Force and Hot Sale strips (and any card grid) · `packages/ui/src/theme.css:245-331` · `packages/ui/src/components/FlashFrame.tsx:10-41`
- What is wrong: Blurred red ovals rise around the card every 2.4 s while the frame gradient flows on a 5 s loop. In any single moment the effect looks like a rendering fault or a stain. On the dark Force section it becomes a pulsing glow next to five other moving things.
- Why it matters: The card already has a labelled red badge and a red price box. A fire effect is a marketplace gimmick on a site whose voice is formal and factual, and it pulls the eye from the price it is meant to sell.
- Fix: Keep the red frame and the "Flaş İndirim %25" badge, static. If an accent is wanted, one short shimmer across the badge when the card first enters the viewport.
- Flags: none (the 25% flash treatment itself stays)

### H21 · P2 · "Neden Zenweld?" tiles look clickable and two are labelled as actions
- Heuristic: 4
- Where: `/` · `components/home/HomeSections.tsx:180-206`
- What is wrong: Each tile darkens and its icon turns solid red on hover, but only the sixth (red) tile is a link. Tile 4 is titled "Garanti Sorgula" (an imperative borrowed from the nav) and tile 5 "Yetkili Bayi ve Servis Ağı" (the name of a page). Neither goes anywhere. The 01–05 numerals imply a sequence that does not exist.
- Why it matters: An owner who wants to check a warranty will click "Garanti Sorgula" and nothing happens.
- Fix: Either make tiles 4 and 5 real links to `/garanti` and the dealer page with an arrow, or rename them as reasons ("24 + 12 ay garanti", "29+ yetkili nokta") and remove the hover state and numerals from all non-link tiles.
- Flags: none (lorem text is a known gap and not part of this finding)

### H22 · P2 · On a phone the video strip squeezes a full product card into 143 px
- Heuristic: 8
- Where: `/` · `components/home/HomeVideos.tsx:167, 286-316`
- What is wrong: Video and card share the width 40/40, so the video is small and the card is cramped. Because all five videos belong to one product, the identical card with the identical price and button appears five times as the strip turns.
- Why it matters: The video is the content; the card repeats what the visitor has already seen and shrinks the thing they came to watch.
- Fix: On phones make the video about 70% of the width and put a single-line product bar under it (thumbnail, name, price, one button). When every video in a tab shares one product, show that product once beside or below the strip.
- Flags: partly conflicts with K-125 (video and card attached; "product row under the video" was removed by the owner)

### H23 · P2 · Mobile drawer: small rows, no Escape, page scrolls behind, nothing but links
- Heuristic: 3
- Where: <1024 px · `components/layout/MobileDrawer.tsx:15-23, 68, 83`
- What is wrong: The structure is sound (one accordion level, groups as sub-headings, "Tümünü Gör" first, so there is no deep drilling and no back button to get lost with). The execution is tight: the group links are the smallest text on the site, the drawer appears without any transition, and it has no search, phone number, dealer or account shortcut.
- Why it matters: PRODUCT.md's main user is a tradesperson on a phone, often with rough or gloved hands.
- Fix: 48 px rows, group headings as 44 px rows in 14 px type, a 44 px close button, Escape and scroll lock, a 200 ms slide. Add a pinned footer row with Ara, Bayi Bul and the phone number.
- Flags: none (no Teklif Al added, K-26 respected)

### H24 · P2 · Touch targets under 44 px across the chrome
- Heuristic: 7
- Where: all pages on touch · `Header.tsx:76, 160, 169, 184` · `ProductCard.tsx:54` · `HomeVideos.tsx:240` · `Footer.tsx:43, 72`
- What is wrong: Most icon controls are sized for a mouse. The project already lists 44×44 as an open item.
- Fix: Give every icon button a 44 px hit area (padding, not a bigger glyph); 12 px between footer links on phones; 44 px social buttons.
- Flags: systemic

### H25 · P2 · The account menu does not close and its icon has no label
- Heuristic: 3
- Where: all pages · `components/layout/Header.tsx:181-247`
- What is wrong: The dropdown closes only by pressing the icon again or navigating. It can sit open over the hero or over a mega menu. The person icon has no tooltip (dealer and cart have one) and no text until 1536 px.
- Fix: Close on outside click, Escape and focus leaving. For signed-out visitors, replace the dropdown with a visible "Giriş Yap" text link from 1280 px up.
- Flags: none

### H26 · P2 · Search lists results by type, so the page you typed the name of comes last
- Heuristic: 5
- Where: search overlay · `components/search/SearchOverlay.tsx:47-50, 76-79, 149` · `lib/search/search-client.ts:48-49`
- What is wrong: Groups are always ordered products, categories, articles, pages, regardless of match quality, and page entries show search keywords as if they were copy.
- Why it matters: Owners searching "garanti" or "servis" and corporate buyers searching "teklif" are the users PRODUCT.md says should finish without phoning.
- Fix: Put an exact or prefix title match first as a "best match" row. Order groups by their best score. Give page entries real titles and one-line descriptions (the mega-menu descriptions already exist).
- Flags: none

### H27 · P2 · Search's empty and no-result states are dead ends; on phones the sheet stops short
- Heuristic: 9
- Where: search overlay · `components/search/SearchOverlay.tsx:93-95, 118-147`
- What is wrong: Before typing, the panel shows one sentence about typo tolerance. With no results it says "kategorilere göz atın" and offers no categories. On a phone the white sheet ends after 170 px and the animated hero keeps playing underneath through the scrim. With results, "Tümünü Gör (24)" is only reachable by scrolling to the end of the list (`$S/work/A1/d-search-bottom.png`).
- Fix: Full-height sheet on phones. Empty state: the eight equipment categories as chips plus three shortcuts (Garanti Kaydı, Servis Talebi, Bayi Bul). No-result state: the same chips. Pin "Tümünü Gör" to the bottom edge of the panel.
- Flags: none

### H28 · P2 · Eleven legal links as a sixth column make the footer two phone screens tall
- Heuristic: 8
- Where: all pages · `components/layout/Footer.tsx:33-52, 135-140`
- What is wrong: Legal documents get the same weight as support and warranty and three times the space. The grey legal strip that exists for this purpose holds only the copyright line. "Garanti Koşulları" appears in two columns. One column is titled "Diğer".
- Fix: Move the legal documents into the bottom strip as a compact wrapped row (or a single "Politikalar ve Yasal" link to an index). Fold "Diğer" into named groups (Araçlar, Belgeler). On phones collapse columns into accordions, with Destek open.
- Flags: none (the 11 texts and their addresses stay, K-45)

### H29 · P2 · The newsletter form has no heading and its button says "Kayıt Ol"
- Heuristic: 2
- Where: all pages · `components/layout/Footer.tsx:87-109` · `packages/i18n/src/tr.ts:590-591`
- What is wrong: An e-mail field with a placeholder and a black "KAYIT OL" button, right-aligned, with no label or benefit. "Kayıt ol" also means "register"; the site's membership action is "Üye Ol". Only the consent line underneath reveals that this is a bulletin. The field's focus state is a 1 px border colour change. The error and success messages are clear.
- Fix: Add a short heading ("Kampanya ve yeni ürün duyuruları") and a visible label; rename the button "Abone Ol"; give the field the standard focus ring.
- Flags: none

### H30 · P2 · The footer phone number and e-mail are not links
- Heuristic: 7
- Where: all pages · `components/layout/Footer.tsx:57-60`
- What is wrong: "+90 212 549 61 86 · info@zenweld.com" is plain grey text.
- Why it matters: A usta on a phone who wants to call cannot tap the number.
- Fix: Make both links, on separate lines, each with a 44 px tap height.
- Flags: none

### H31 · P2 · The quote route is almost absent from the chrome
- Heuristic: 6
- Where: all pages · `components/layout/Header.tsx`, `Footer.tsx`, menu data in `lib/menu`
- What is wrong: PRODUCT.md names corporate buyers as the second user group and Teklif Al as their route to deferred payment and cheques. From any page other than the home page there is no visible path to it, and search hides it (H26).
- Fix: Add "Teklif Al" to the footer's Kurumsal column and to the "Destek ve Garanti" or "Keşfet" menu on desktop, with the description "Vadeli ve çekle ödeme için".
- Flags: check against K-26 (it bans the button on product pages and in the mobile menu; desktop menu and footer are not mentioned)

### H32 · P2 · The 404 page offers one way out
- Heuristic: 9
- Where: unknown routes · `app/(site)/not-found.tsx:5-17`
- What is wrong: "404", a sentence and "Ana sayfaya dön". No search, no categories, no support links. The button is ink where the site's primary is red, and is hand-styled. Old-site links will land here after launch (`docs/SEO.md` covers redirects, but misses happen).
- Fix: Add an inline search field, the eight equipment categories as links, and Garanti/Servis/Bayi shortcuts. This is the natural home for the welder illustration.
- Flags: none

### H33 · P2 · Home dealer strip: instructions mention a list that is not there, and pins pile up on phones
- Heuristic: 2
- Where: `/` · `components/dealers/DealerFinder.tsx:220, 300` · `packages/i18n/src/tr.ts:348, 356` · `components/dealers/DealerMap.tsx:50`
- What is wrong: The home variant has no list, so "veya listeden" is wrong, and two hints say the same thing. At phone width the pins for western Turkey overlap into one mass with no clustering. Map dragging is left on for touch, so a thumb that lands on the 380 px map pans the map instead of scrolling the page (unverified by touch test; inferred from Leaflet defaults, only wheel zoom is disabled).
- Fix: One hint, worded for the map only. Cluster pins below a zoom threshold. On touch require two fingers to pan, or show the city select first and the map after a choice.
- Flags: unverified (scroll trap); map tiles could not be judged in this environment

### H34 · P2 · On first visit keyboard focus is not managed across the two layers
- Heuristic: 3
- Where: first visit · `components/layout/WelcomeOverlay.tsx:67-135` · `app/(site)/layout.tsx:50-58`
- What is wrong: The dialog claims `aria-modal` but neither receives nor contains focus. The consent buttons, which every first-time visitor must use, are the last thing a keyboard reaches.
- Fix: Resolved largely by H1. Otherwise: move focus into the dialog, trap it, style links as buttons instead of nesting, and render the cookie banner first in the document.
- Flags: none

## Persona red flags

**Casey (distracted, one-handed, on a phone).** Two layers to dismiss before content, with the dialog's buttons under the banner (H1). The hero changes while being read and cannot be paused (H2). Strip cards slide under the thumb; the first card is half off-screen (H6). Favourite, stepper and header icons are 29–36 px (H24). The map can catch a scrolling thumb (H33, unverified). The phone number cannot be tapped (H30). The welcome dialog returns in every new tab.

**Jordan (first-timer).** Header icons for dealer, cart and account have no text (H25). "KAYIT OL" under an unlabelled e-mail field reads as "create an account" (H29). "Neden Zenweld?" tiles react to hover but do nothing (H21). Three of four catalog menus open onto zeros (H15). Nothing in the header says which section they are in (H12).

**Riley (stress tester).** Cookie settings on first visit: no visible response; Escape closes two layers (H13). Search for nonsense: "browse the categories" with no categories (H27). Search for "teklif": Enter opens an article about shielding gas (H26). Wrong URL: one link home (H32). At 820 px: "AKSESUARLA" and a right-aligned heading (H17, H18). Reduced motion: strips freeze with half their content unreachable by mouse (H6).

**Sam (keyboard, low vision).** 340 Tab presses from the top of the home page to the dealer finder, with each discounted product announced four times (H3). Focus disappears on the red quote and finder buttons (H4). Mega menus do not open from the keyboard (H11). No pause for moving content (H2). No skip link (already on the project's list).

**Usta Mehmet, fabrication workshop, phone in one hand, arriving from a Google search for a MIG machine.** If he lands on a category page he first gets "Zenweld'e Hoş Geldiniz" and a button that takes him away from his result (H1). On the home page he finds "MIG (GMAW) Gazaltı Kaynak Makineleri, 9 ürün" within two scrolls, which is right. Searching "mig" gives ten rows that all begin "Ultimate 2…5 MTC MIG Gazalt…" with the same subtitle; the model number is the only difference and price is identical, so he cannot tell 250 A from 355 A without opening each (`$S/shots/home-chrome/states/search-mobile-mig.png`). Whether he can pay in instalments is on the conveyor (H19).

**Ayşe Hanım, purchasing at a steel-construction firm, desktop.** She needs a quote with deferred payment and an invoice in the company name. The header, six menus and footer never say "Teklif Al" or "Kurumsal" (H31). Search for "teklif" puts the page last (H26). On the home page her card is at 82% depth; the hero's laser slide carries the button but only from the fifteenth second. The account icon offers "Giriş Yap / Üye Ol" with no hint that corporate membership exists.

## Minor observations

- Price rows in a strip do not share a baseline when one card is out of stock (no stepper), `$S/work/A1/d-hover-product-card.png`.
- The page ends with about 150 px of white between the blog list and the footer rule (`desktop-12.png`); `Footer.tsx:31` adds `mt-16` on top of the section padding.
- Input and search-box borders are grey-300 on white (1.6:1). Icons and placeholders identify the controls, so this is cosmetic, but the outlines are faint on a bright phone outdoors.
- The vertical outlined "FORCE" on hero slide 2 is cut by the product photo and the viewport edge (`hero-desktop-t3.png`); it reads as a cage round the machine more than as a word.
- On the 1024 px header the dealer pin disappears (`home-1024-top.png`); the route remains under "Destek ve Garanti", which is acceptable.
- The drawer and the search overlay appear with no transition while the mega menu takes 420 ms; the chrome has two different tempos.
- "Tüm videolar →" is a small red text link while every other section uses the uppercase "TÜMÜNÜ GÖR →" pattern at the heading; the videos heading is also the only centred one.
- Search results show price but not stock; "STOKTA YOK" items look identical to available ones in the list.
- Hero text is legible on all three slides at 1440, 1280, 1024, 820 and 390 px; the gradients do their job. On phones slide 3's second button sits 10 px from the product photo (`$S/work/A1/m-hero-slide3.png`): tight but clear.
- No skip link; the first Tab stop is the logo.

## Questions to consider

1. What does the welcome dialog tell a visitor that the hero does not, and would anyone miss it if it appeared only on the 404 page?
2. If the three strips could not move, would there still be three of them, or would Force and Jasic become one composed feature each?
3. Should a ₺1 million machine be sold with a quantity stepper and animated flames, or with one clear price and one clear reason?
4. Which four of the eight trust facts would the owner print on the box? Those are the four that should stand still.
5. FORCE is red, condensed and first in the nav. Is it a section of the site, or the brand's second logo? If it is navigation, it should be able to look "current" like the others; if it is a badge, it could sit beside the logo and leave the nav to six equal items.
6. Is the quote route deliberately quiet, or did K-26 (product pages and mobile menu) get applied more widely than intended?
7. What should the last screen of the home page make someone feel? Today it is a list of policies.

## Top five

1. **H1** Remove or demote the first-visit dialog: every phone visitor reaches content one tap sooner, and deep landings from search stop being interrupted.
2. **H6** (with H3 and H7) Rebuild the product strips as user-driven rows with each product once: fixes discoverability, removes 200+ tab stops and the duplicate cards in one change.
3. **H2** Add a pause control to the hero and stop the trust and product conveyors: clears the Level A failure and calms the first screen.
4. **H10** Give the mega menus hover intent and a lighter reveal: desktop visitors stop landing in the wrong section.
5. **H4** Make the focus ring adapt to red and dark surfaces: the quote, finder and dealer-application buttons become reachable by keyboard with one CSS rule.

## Deterministic scan (Assessment B)

Impeccable's bundled detector (engine 0.1.34, 62 rules) scanned the public TSX sources (19 targets, with and without the design system) and 28 rendered pages at 1440 and 390 px through a DevTools port with the welcome overlay and cookie banner dismissed, plus the home page on a first visit. The rendered pages for this area: / (home). The live browser overlay step was skipped because no human-visible browser was attached. The summary below covers the whole public site; counts are page-by-viewport instances.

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
| H1 | P1 | 3, 8 | every public route except `/hesabim/*` · `components/layout/WelcomeOverlay.tsx:31-38, 70` · `components/layout/CookieBanner.tsx:61` · `app/(site)/layout.tsx:50, 58` | First visit on a phone: two stacked interruptions, and the banner hides the dialog's own buttons | Remove the dialog as a blocking layer. If the owner wants the welcome moment, show it once per browser (`localStorage`), only on `/`, only after cookie consent is resolved, and never over a deep landing. Better: move the welder illustration into the 404, empty-category and empty-search states and let the hero do the welcoming. |
| H2 | P1 | 3 | `/` · `components/home/HomeHero.tsx:75-78` · `components/home/TrustStrip.tsx:30` and `app/globals.css:305-310` · `components/product/ProductMarquee.tsx:108-111` · `packages/ui/src/components/ReviewMarquee.tsx:139-150` | Six self-moving regions, none with a pause control that touch or keyboard users can reach | Add one visible pause/play button to the hero control strip. Make the trust strip static (H19). Convert the product strips to user-driven carousels (H6). If the review conveyor stays, give it a pause button and pause it on focus. |
| H3 | P1 | 7 | `/` · `components/product/ProductMarquee.tsx:23, 102-103, 117-121` | The three product strips cost a keyboard user 306 tab stops and the focused card slides away | Render each product once. Stop auto-scroll when focus enters the strip. Give the strip a labelled region with previous/next buttons, and let one tab stop per card (the card link) be enough until the user chooses to enter the card's controls. |
| H4 | P1 | 4 | every page using `.zw-focus` · `packages/ui/src/theme.css:106-109` · on home: `HomeSections.tsx:166, 212, 314`, `HomeHero.tsx:171, 276, 284`, `CategoryShowcase.tsx:112` | The shared focus ring vanishes on red surfaces and is under 3:1 on dark ones | Make the ring adapt to its surface: ink on light, white on dark and on red. A two-tone ring (white inner, ink outer) works everywhere with one rule. |
| H5 | P1 | 8 | `packages/ui/src/components/ReviewMarquee.tsx:173` (product name under each review) · `components/layout/MegaMenu.tsx:168` (category counts) · `components/layout/Header.tsx:150` (shortcut hint) · `components/search/SearchOverlay.tsx:106` (placeholder) | Tertiary text in `zw-grey-400` reads at 2.84:1 | Retire grey-400 for text; use grey-500 on white and grey-600 on grey-100/grey-50. Keep grey-400 for icons and dividers. |
| H6 | P2 | 6 | `/` Force, Jasic, Hot Sale · `components/product/ProductMarquee.tsx:105-123` | Product strips give no way to move them and no sign of how much there is | Replace the conveyor with a snap-scrolling row: previous/next buttons at the heading (next to "Tümünü Gör"), a "3 / 10" counter or a thin progress line, cards aligned to the container edge at rest, free swipe on touch. No auto-scroll. |
| H7 | P2 | 8 | `/` · `components/product/ProductMarquee.tsx:23, 102-103` | The same product appears twice in one viewport, and heads two strips | Show each product once. When a strip has fewer cards than fit, lay them out as a static row (left-aligned, or four across) with no scrolling at all. |
| H8 | P2 | 8 | `/` sections 4–6 · `components/home/HomeSections.tsx:36-146` | Three look-alike product strips back to back fill a quarter of the page | Keep the order, vary the form. Force: one featured machine large on the steel background with three or four smaller cards beside it. Jasic: three process tiles (kaynak, temizleme, markalama) that reuse the blueprint look from the hero, since four laser products do not need a scroller. Hot Sale: the one true scrolling row, with discount as the organising fact. |
| H9 | P2 | 8 | `/` strips · `components/product/ProductCard.tsx:49-128, 251-264` | A home-page teaser card carries eleven elements | On home strips, drop the product code and the stepper, keep one "Sepete Ekle" button (quantity can be set in the quick-add panel or the cart), and pin the price row to a fixed position. |
| H10 | P2 | 5 | all pages, ≥1024 px · `components/layout/Header.tsx:71, 97, 123, 132` · `components/layout/MegaMenu.tsx:131, 159` · `app/globals.css:40-63` | Mega menus switch under a moving pointer and blur the page on any pass-over | Add hover intent: open after about 120 ms of rest, keep the current item while the pointer travels toward the open panel (a "safe triangle"), and close after about 250 ms outside. Make the group column switch on click or on a short dwell. Shorten the reveal to 150–200 ms and replace the blur with a plain scrim. |
| H11 | P2 | 7 | all pages · `components/layout/Header.tsx:119-138, 251-258` | Mega menus are mouse-only; the one that opens from the keyboard puts its contents four stops away | Give every menu item a disclosure button (or split link + chevron button), render the panel directly after its trigger in focus order, expose `aria-expanded`, and close on Escape with focus returned to the trigger. |
| H12 | P2 | 1 | all pages · `components/layout/Header.tsx:104-108` | The header never shows which section you are in | Mark the current section in the nav (ink text plus a 2 px ink or red underline) and the current item in the drawer. Do not use the red reserved for FORCE. |
| H13 | P2 | 1 | first visit, all pages · `components/layout/CookieBanner.tsx:79, 93` · `packages/ui/src/components/Modal.tsx` | "Tanımlama Bilgisi Ayarları" opens behind the welcome dialog, so the button looks dead | Resolved by H1 (no dialog during consent). Independently, put modals opened from the banner above every other layer, and scope Escape to the top-most layer only. |
| H14 | P2 | 8 | first visit, all pages · `components/layout/CookieBanner.tsx:63-89` · `packages/i18n/src/tr.ts:1105` | The cookie banner takes 42–51% of a phone screen | Cut the copy to one sentence with the policy link. On phones put reject and accept side by side at equal size with settings as a text link beneath. Target under 180 px. Use one word for cookies throughout. |
| H15 | P2 | 8 | all pages · `components/layout/MegaMenu.tsx:168-171, 251-253` · `components/layout/MobileDrawer.tsx:78-87` · `components/home/CategoryShowcase.tsx:120-122` | Navigation advertises an empty catalog | When a section has no products, collapse its menu to a single column of groups with no counts and no product pane, hide zero counts everywhere, and reword the home cards to describe what the section is rather than how many categories it has. |
| H16 | P2 | 8 | 1024–1279 px · `components/layout/MegaMenu.tsx:103-109, 217` | At 1024 px the mega menu's product pane wraps names one word per line | Below 1280 px use two product columns and narrow the first two panes (200/220 px), or stack thumbnail above name. |
| H17 | P2 | 8 | `/` · `components/home/CategoryShowcase.tsx:107-124` | Güvenlik, Aksesuarlar and Dolgu Metalleri cards clip between 768 and 1023 px | Keep one column until `lg`, or stack image above text in the three-column range. |
| H18 | P2 | 4 | `/` · `components/home/HomeSections.tsx:310` | The quote card's heading jumps to the right edge between 640 and 1023 px | Apply the end alignment only at `lg`. |
| H19 | P2 | 6 | `/` · `components/home/TrustStrip.tsx:17-35` · `app/globals.css:301-310` | Purchase terms ride a conveyor | Keep the wording (K-47 fixes the texts, not the motion). Show four items as a static row on desktop and a 2×2 grid on phones, chosen for the buyer (instalments, shipping, return, warranty extension), with the rest on the relevant pages. |
| H20 | P2 | 8 | `/` Force and Hot Sale strips (and any card grid) · `packages/ui/src/theme.css:245-331` · `packages/ui/src/components/FlashFrame.tsx:10-41` | Flash-discount flames read as red smudges and never stop | Keep the red frame and the "Flaş İndirim %25" badge, static. If an accent is wanted, one short shimmer across the badge when the card first enters the viewport. |
| H21 | P2 | 4 | `/` · `components/home/HomeSections.tsx:180-206` | "Neden Zenweld?" tiles look clickable and two are labelled as actions | Either make tiles 4 and 5 real links to `/garanti` and the dealer page with an arrow, or rename them as reasons ("24 + 12 ay garanti", "29+ yetkili nokta") and remove the hover state and numerals from all non-link tiles. |
| H22 | P2 | 8 | `/` · `components/home/HomeVideos.tsx:167, 286-316` | On a phone the video strip squeezes a full product card into 143 px | On phones make the video about 70% of the width and put a single-line product bar under it (thumbnail, name, price, one button). When every video in a tab shares one product, show that product once beside or below the strip. |
| H23 | P2 | 3 | <1024 px · `components/layout/MobileDrawer.tsx:15-23, 68, 83` | Mobile drawer: small rows, no Escape, page scrolls behind, nothing but links | 48 px rows, group headings as 44 px rows in 14 px type, a 44 px close button, Escape and scroll lock, a 200 ms slide. Add a pinned footer row with Ara, Bayi Bul and the phone number. |
| H24 | P2 | 7 | all pages on touch · `Header.tsx:76, 160, 169, 184` · `ProductCard.tsx:54` · `HomeVideos.tsx:240` · `Footer.tsx:43, 72` | Touch targets under 44 px across the chrome | Give every icon button a 44 px hit area (padding, not a bigger glyph); 12 px between footer links on phones; 44 px social buttons. |
| H25 | P2 | 3 | all pages · `components/layout/Header.tsx:181-247` | The account menu does not close and its icon has no label | Close on outside click, Escape and focus leaving. For signed-out visitors, replace the dropdown with a visible "Giriş Yap" text link from 1280 px up. |
| H26 | P2 | 5 | search overlay · `components/search/SearchOverlay.tsx:47-50, 76-79, 149` · `lib/search/search-client.ts:48-49` | Search lists results by type, so the page you typed the name of comes last | Put an exact or prefix title match first as a "best match" row. Order groups by their best score. Give page entries real titles and one-line descriptions (the mega-menu descriptions already exist). |
| H27 | P2 | 9 | search overlay · `components/search/SearchOverlay.tsx:93-95, 118-147` | Search's empty and no-result states are dead ends; on phones the sheet stops short | Full-height sheet on phones. Empty state: the eight equipment categories as chips plus three shortcuts (Garanti Kaydı, Servis Talebi, Bayi Bul). No-result state: the same chips. Pin "Tümünü Gör" to the bottom edge of the panel. |
| H28 | P2 | 8 | all pages · `components/layout/Footer.tsx:33-52, 135-140` | Eleven legal links as a sixth column make the footer two phone screens tall | Move the legal documents into the bottom strip as a compact wrapped row (or a single "Politikalar ve Yasal" link to an index). Fold "Diğer" into named groups (Araçlar, Belgeler). On phones collapse columns into accordions, with Destek open. |
| H29 | P2 | 2 | all pages · `components/layout/Footer.tsx:87-109` · `packages/i18n/src/tr.ts:590-591` | The newsletter form has no heading and its button says "Kayıt Ol" | Add a short heading ("Kampanya ve yeni ürün duyuruları") and a visible label; rename the button "Abone Ol"; give the field the standard focus ring. |
| H30 | P2 | 7 | all pages · `components/layout/Footer.tsx:57-60` | The footer phone number and e-mail are not links | Make both links, on separate lines, each with a 44 px tap height. |
| H31 | P2 | 6 | all pages · `components/layout/Header.tsx`, `Footer.tsx`, menu data in `lib/menu` | The quote route is almost absent from the chrome | Add "Teklif Al" to the footer's Kurumsal column and to the "Destek ve Garanti" or "Keşfet" menu on desktop, with the description "Vadeli ve çekle ödeme için". |
| H32 | P2 | 9 | unknown routes · `app/(site)/not-found.tsx:5-17` | The 404 page offers one way out | Add an inline search field, the eight equipment categories as links, and Garanti/Servis/Bayi shortcuts. This is the natural home for the welder illustration. |
| H33 | P2 | 2 | `/` · `components/dealers/DealerFinder.tsx:220, 300` · `packages/i18n/src/tr.ts:348, 356` · `components/dealers/DealerMap.tsx:50` | Home dealer strip: instructions mention a list that is not there, and pins pile up on phones | One hint, worded for the map only. Cluster pins below a zoom threshold. On touch require two fingers to pan, or show the city select first and the map after a choice. |
| H34 | P2 | 3 | first visit · `components/layout/WelcomeOverlay.tsx:67-135` · `app/(site)/layout.tsx:50-58` | On first visit keyboard focus is not managed across the two layers | Resolved largely by H1. Otherwise: move focus into the dialog, trap it, style links as buttons instead of nesting, and render the cookie banner first in the document. |
| H35 | P3 | 8 | `/` · `components/product/ProductCard.tsx:77, 163` · `components/home/HomeSections.tsx:156` | Red saturates the Hot Sale strip and the band beneath it | Sale price as red text on white (or ink text with a red "%15" tag), not a filled box; keep one filled red element per card. Let the finder band be the only solid red block in this stretch. |
| H36 | P3 | 8 | all wrapped display headings · `components/home/CategoryShowcase.tsx:158` · `HomeHero.tsx:241` · `HomeSections.tsx:162, 214, 310` | Display line-height of 0.95 lets Turkish capitals' dots touch the line above | Line-height 1.02–1.05 for multi-line uppercase headings; keep 0.95 only for single-line settings. |
| H37 | P3 | 8 | all pages · `components/layout/Footer.tsx:37` · `packages/ui/src/theme.css:65-68` | Footer column headings are weaker than the links under them | Set these headings in Inter 13 px semibold uppercase with tracking (the style already used for mega-menu column labels), or in the display face at 18 px. |
| H38 | P3 | 4 | `/`, 404, footer · `HomeHero.tsx:276`, `HomeSections.tsx:166, 314`, `Footer.tsx:105`, `not-found.tsx:13`, `ProductCard.tsx:224` versus `packages/ui/src/components/Button.tsx` | Buttons are hand-rolled per section | Three sizes, one rule for primary (red) versus neutral (ink), and route links-as-buttons through the shared component. |
| H39 | P3 | 4 | `/` · `HomeSections.tsx:52, 235`, `CategoryShowcase.tsx:81`, `ReviewMarquee.tsx:36` | Three light backgrounds that are almost the same | One light grey for section bands, white for cards on it. Use steel and white as the two real alternates. |
| H40 | P3 | 8 | `/` Force and Jasic strips · `components/home/HomeSections.tsx:127-134` · `app/globals.css:283-291` | Outlined series words run through "Tümünü Gör" | Anchor the word left of the action or drop its right edge off-canvas; fade the strokes behind the heading row. |
| H41 | P3 | 4 | `/` slide 3 · `components/home/HomeHero.tsx:249-259` | Hero chips look like buttons | Make them links to those categories, or restyle as plain text separated by dots. |
| H42 | P3 | 6 | `/` <640 px · `components/home/HomeHero.tsx:135` | On phones the hero tabs are three unlabelled bars | Show "1 / 3" beside the bars, or let the active bar carry its label. |
| H43 | P3 | 2 | ≥1280 px · `components/layout/Header.tsx:150-152` | The shortcut hint reads ⌘K on every platform | Show "Ctrl K" unless the platform is macOS. |
| H44 | P3 | 4 | first visit · `components/layout/WelcomeOverlay.tsx:124-129` | The welcome dialog's secondary button renders solid white | Add an "outline on dark" variant to the shared Button. |
| H45 | P3 | 8 | ≥1024 px · `components/layout/MegaMenu.tsx:34-48, 217` · `app/globals.css:40-51` | Mega-menu panels change height by up to 240 px between neighbours and leave most of the product pane empty | One fixed panel height for the four catalog menus. Size product previews to the count (one product: a wide card with a larger photo). Remove the content delay when switching between open menus. |
| H46 | P3 | 4 | chrome and home · `packages/i18n/src/tr.ts:79-82, 1104-1110` · `lib/search/search-client.ts:49` | The same destination has several names | One name per destination, used in menu, footer, search and buttons. Name the catch-all groups by content. |
