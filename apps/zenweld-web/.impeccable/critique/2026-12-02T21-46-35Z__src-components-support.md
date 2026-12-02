---
target: Support, warranty, dealers and forms
p3_count: 7
url: "http://localhost:3000/destek"
pr: 
title: "Support, warranty, dealers and forms"
total_score: 23
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 3
p2_count: 23
heuristics: [{"n":1,"score":2},{"n":2,"score":3},{"n":3,"score":3},{"n":4,"score":2},{"n":5,"score":2},{"n":6,"score":2},{"n":7,"score":2},{"n":8,"score":3},{"n":9,"score":2},{"n":10,"score":2}]
target_identity: "file:/home/user/zenweldtest/apps/zenweld-web/src/components/support"
timestamp: 2026-12-02T21-46-35Z
slug: src-components-support
---
Method: dual-agent (A: isolated design-review sub-agent · B: isolated detector sub-agent)

> Target: support hub, FAQ, warranty, service request, dealer network, sales representatives, quote, dealership application and contact; components in src/components/{support,warranty,dealers,service,quote}. Review run on 2026-12-02 against a local production build in demo mode, at desktop (1440 px) and phone (390 px) plus the extra widths named below. Review only: no site code was changed.
> Finding IDs carry the area letter (D1, D2, …) and match the consolidated report given to the owner. Evidence paths that start with `$S/` are screenshots and scripts from the review session's scratch folder; they were not committed.
> Shortened to fit the 64 KB saved-report limit: screenshot evidence lines of P3 findings removed; screenshot evidence lines removed. The complete reviewer report is kept in the project files folder under `design-review-2026-12-02/`.

# Assessment A: Support, warranty, service, dealer network and conversion forms

Reviewer scope: `/destek`, `/sss`, `/garanti`, `/garanti/kayit`, `/garanti/sorgulama`, `/garanti/kosullar`, `/servis-talebi`, `/servis-talebi/durum`, `/yetkili-bayi-ve-servis-agi`, `/satis-temsilcilerimiz`, `/teklif-al`, `/bayilik-basvurusu`, `/iletisim`. Components read: `components/support/SupportHub.tsx`, `components/warranty/{WarrantyPage,WarrantyChooser,WarrantyRegister,WarrantyCheck}.tsx`, `components/dealers/{DealerFinder,DealerMap,DealerActions}.tsx`, `components/common/{PageShell,Breadcrumbs,BotTrap}.tsx`, `components/legal/LegalLink.tsx`, the page files of every route above, the "DESTEK VE GARANTI SAYFASI" block of `app/globals.css` (lines 77-150), `packages/ui/src/components/{Field,Button,Accordion,Misc}.tsx`, `packages/ui/src/theme.css`.
Viewports: all baseline slices at 1440 and 390 for all 13 pages; own captures at 1440, 1280, 820 and 390.
Extra states captured (all under `$S/work/A4/`, `$S` = `$S`): empty and one-bad-field submits of warranty registration, service request, quote, dealership and contact (`shots/{d,m}-*-empty.png`, `*-onebad.png`, `*-nofile.png`, `*-noconsent.png`, `*-bademail.png`); completed warranty registration, warranty lookup (found and not found), service request, service status (right and wrong phone digits), quote (all 4 steps), dealership and contact (`*-success*.png`, `*-after.png`, `*-found.png`); mobile landing position after warranty submit (`m-kayit-landing-after-submit.png`); FAQ chip filter and accordion (`d-sss-garanti.png`); keyboard focus through warranty registration, FAQ and dealer list (`d-kayit-tab{1,2,3,6}.png`, `d-sss-focus-*.png`, `d-bayi-tab.png`); dealer finder by city, selected card and marker tooltip at 1440/1280/820/390 (`{desktop,laptop,tablet}-bayi-*.png`, `m-bayi-*.png`). Montages in `work/A4/montage/`. Measurements (first-input position, band height, tap-target size, computed container width, colours) were taken with Playwright in `work/A4/s3.mjs`.

Environment note: the sandbox cannot reach `tile.openstreetmap.org` or Google Maps, so every map in the screenshots is a grey box. I do not count the grey maps as a defect (see D30 for the missing failure state only).

## Design specificity verdict

**Mostly generic.** Apart from the `/destek` hero (a real Evomig 205 P photo fading into a frosted grey field), nothing in this cluster could not be worn unchanged by an insurance company or a furniture shop: a pale grey title band, an uppercase Barlow Condensed title, then a white form with small uppercase grey labels. Barlow Condensed and the red accent give a faint industrial accent, but there is no welding-specific content where it would help most: no photo or drawing of where the serial label sits on a ZENWELD machine, no machine imagery on the service form, no map styling, nothing from the workshop. The one place that is genuinely ZENWELD-specific in behaviour (serial number first, model filled from the SAP sale, warranty state shown inside the service form) is invisible as design; it reads as just another text field.

## Heuristic scores

| # | Heuristic | Score 0-4 | Key issue | Next point (finding IDs that would earn +1) |
|---|---|---|---|---|
| 1 | Visibility of system status | 2 | Warranty success on a phone lands the user in the footer; service errors appear 1,800 px from the field; status lookup and quote stepper are good | D1, D2, D11 -> 3 |
| 2 | Match between system and real world | 3 | Turkish trade language is right; the serial is described only in words; "Makine türü" and "Ürün kategorisi" name the same thing | D15, D19 -> 4 |
| 3 | User control and freedom | 3 | Quote has Önceki, service success has "Yeni Talep Oluştur", filters reset; warranty and contact successes offer no way to start again | D11 -> 4 |
| 4 | Consistency and standards | 2 | Three page-header patterns, five success patterns, three error patterns, four button treatments, three ways to enter a city | D4, D10, D11, D12, D19, D27 -> 3 |
| 5 | Error prevention | 2 | Native `required`, digit filters and date `max` exist; invoice fields are demanded before the serial is known; city is free text in three forms | D16, D19, D20 -> 3 |
| 6 | Recognition rather than recall | 2 | No picture of the serial label; service status page is linked from nowhere in the nav; FAQ answers name pages without linking them; rep regions must be known | D15, D21, D23, D24 -> 3 |
| 7 | Flexibility and efficiency of use | 2 | Member prefill and "Konumumu Kullan" are good accelerators; no per-category FAQ links, no copy for request numbers, long single-page service form | D20, D11 -> 3 |
| 8 | Aesthetic and minimalist design | 3 | Clean and quiet; wasted right half on desktop forms, duplicate titles on service form, red used as label colour on rep cards | D9, D28, D29 -> 4 |
| 9 | Help users recognize, diagnose, recover from errors | 2 | Service form says "Lütfen zorunlu alanları doldurun." without naming the field; native bubbles in the browser's language; file error shown far from the file field | D2, D4, D16 -> 3 |
| 10 | Help and documentation | 2 | FAQ exists (9 questions, chips) but is a dead end; no contextual help at the serial field; no "what happens next" on warranty | D15, D22, D23 -> 3 |

**Total 23 / 40, band: Acceptable** (significant improvements needed before users are happy).

## Cognitive load

Checklist against the main task screens (service request, warranty registration, quote, support hub):

- Single focus: **pass** on the forms; **fail** on `/destek` (eight equal cards, no lead action).
- Chunking: **fail**. The service form is 14 required inputs plus 4 reason boxes and a consent box in two groups, the first of which has no heading (`servis-talebi/page.tsx:309-501`). Warranty registration has 12 inputs with one fieldset.
- Grouping: partial. Bayilik groups well (two carded sections); warranty and service do not.
- Visual hierarchy: pass on forms; fail on `/destek` and `/satis-temsilcilerimiz` (every card identical, red on every card).
- One thing at a time: **fail** for service (everything on one 3,669 px page on mobile) and for warranty (invoice block shown before the serial is checked); **pass** for Teklif Al (four-step wizard).
- Minimal choices: **fail** on `/destek` (8 cards), `/satis-temsilcilerimiz` (8 region chips), FAQ (5 chips is borderline).
- Working memory: **fail**. The status page asks for the request number, which the success screen shows only inside a sentence in grey body text, with no copy affordance and no email in demo.
- Progressive disclosure: **fail** for warranty registration (`needsInvoice = !lookup?.direct`, true while nothing is typed, `WarrantyRegister.tsx:251`).

Five failures: **high cognitive load** on the service and warranty forms; low on the two lookup forms and the quote wizard. Decision points with more than four visible options: `/destek` (8), sales-rep chips (8), dealer card actions plus badges (up to 3 buttons and 3 badges per card, 29 cards).

## Emotional journey

- **Owner with a broken machine** arrives anxious. `/destek` greets them with a calm, attractive hero but no action and no phone number; the eight cards start below the fold on a phone (`m-destek-first.png`). The service form is long and, if they miss a field, tells them about one field at a time at the very bottom (`d-servis-empty.png`). The peak is good: a clear "SERVİS TALEBİNİZ ALINDI" with a request number and what happens next (`d-servis-success.png`). The end is a valley: days later, wanting to check status, they will not find "Servis Talebi Durumu" in the hub, the menu or the footer (D13).
- **Owner registering a warranty next to the machine** gets the biggest reward the brand offers (24 + 12 = 36 months) presented as fine print at the bottom (D14). They are asked for invoice number, date, seller VKN and a file before the site knows whether it needs them (D20). On a phone, after pressing "Garanti Kaydı Oluştur", they land in the legal-links footer and see no confirmation (D1). Peak-end rule: the last thing they see is a wall of policy links.
- **Purchasing officer asking for a quote** has the best journey in the cluster: stepper, product picker with photos, summary, and a success screen with "TKL-2026-0049" and "en geç 1 iş günü içinde" (`d-teklif.png`). Only the Lorem ipsum placeholder in the message box (D17) and a "Geri" button that actually goes to the home page spoil it.
- **Prospective dealer** gets a tidy two-card form and a "BAŞVURUNUZ ALINDI" card, but no timeframe.

## What is working

1. **Serial-number-first with live lookup.** On both warranty registration and service request the serial is the first field, the model fills itself from the sale record, and the service form shows the warranty state inline with an option to attach the invoice and open a warranty in the same step (`d-servis-serial.png`, `servis-talebi/page.tsx:93-127, 314-354`). This is the right model for an owner holding the machine; it removes two dropdowns for most people.
2. **Teklif Al wizard.** Four labelled steps, a visual product picker by group and type, quantity stepper, summary, and a success screen that gives a reference number and a concrete response time (`d-teklif.png`). It is the reference pattern the other long forms should follow.
3. **Service status result card.** Code, status badge ("SERVİSE ATANDI"), model, serial, reason, location, complaint and a collapsible history, readable at 390 px (`d-durum-found.png`, `m-states2.png`).
4. **Shared form plumbing.** Every form uses the same `FormRow` label style, the same KVKK notice component and a `LegalLink` that opens legal texts in a new tab so the half-filled form is not lost (`LegalLink.tsx:13-24`). The support hero motion runs once, eases out, and is fully disabled under `prefers-reduced-motion` (`globals.css:140-150`).

## Findings

### D1 · P1 · Warranty success lands a phone user in the footer
- Dimension: states
- Heuristic: 1
- Where: `/garanti/kayit` · `components/warranty/WarrantyRegister.tsx:271-296`, `components/warranty/WarrantyChooser.tsx:117-125`
- What is wrong: On success the form (≈2,000 px) is replaced by a short success block but the scroll position is not changed, so the browser clamps to the bottom of the now-short page. The user sees footer links, no tick, no message. Even scrolled to the top, the success sits under the 197 px band and the two 115 px chooser cards. The service form already handles this (`servis-talebi/page.tsx:176, 233` calls `window.scrollTo({ top: 0 })`); warranty does not.
- Why it matters: This is the end of the owner's most important after-sales task, done on a phone next to the machine. No visible confirmation invites a second attempt (which then fails as "Bu seri numarası daha önce kaydedilmiş") or a phone call.
- Fix: On success, move focus to the success heading and scroll it into view; better, render the success in place of the chooser and form (as service and quote do), keep the serial number and dates visible, and add "Başka bir makine kaydet".
- Suggested command: /impeccable harden
- Flags: —

### D2 · P1 · Service form errors: one generic message, at the bottom, one field at a time
- Dimension: states
- Heuristic: 9
- Where: `/servis-talebi` · `app/(site)/servis-talebi/page.tsx:150-161, 309, 496`; `packages/ui/src/components/Field.tsx:78-96` (the unused `error` prop)
- What is wrong: The form is `noValidate` and `submit` returns on the first failed rule, so the user learns about errors one at a time. The generic message does not say which of 14 fields is empty, no field is outlined, focus does not move, and the message is not announced (`Alert` has no `role="alert"`, `Misc.tsx:63-78`). `FormRow` already supports an inline `error` slot that no form in the cluster uses.
- Why it matters: The longest form in the cluster, filled by someone with a broken machine, on a phone. Hunting for the empty field in a 3,669 px page is exactly the moment people give up and call.
- Fix: Validate all rules at once; pass each message to its `FormRow error`; give the field a red border; show a short summary at the top of the form listing the problems as links; move focus to the first invalid field; give `Alert` `role="alert"`.
- Suggested command: /impeccable harden
- Flags: —

### D3 · P1 · Dealer map on a phone: tapping a marker shows nothing
- Dimension: responsive
- Heuristic: 1
- Where: `/yetkili-bayi-ve-servis-agi` at < 1024 px · `components/dealers/DealerFinder.tsx:240-310`, `components/dealers/DealerMap.tsx:433, 469-474`
- What is wrong: Below `lg` the list (max 560 px, internal scroll) stacks above the map. Tapping a marker turns it black and zooms the map, but the highlighted card is off screen above, inside another scroll container. The hover tooltip does not exist on touch. The `variant="home"` branch already renders a selected-dealer card with actions under the map (`DealerFinder.tsx:206-237`); the full page does not.
- Why it matters: "What a phone user sees first" is a list sorted alphabetically by city starting with Adana; the map is the natural way to find "the one near me" and on a phone it is a dead end. Most visitors are on phones (PRODUCT.md, assumption).
- Fix: On marker tap show the selected dealer card directly under (or over, as a bottom sheet) the map with name, distance, hours, phone and the three actions; on desktop also scroll the list card into view. Reuse the home-variant panel.
- Suggested command: /impeccable adapt
- Flags: —

### D4 · P2 · Three different error systems across the cluster
- Dimension: consistency
- Heuristic: 4, 9
- Where: `/garanti/kayit`, `/garanti/sorgulama`, `/bayilik-basvurusu`, `/iletisim`, `/servis-talebi/durum` (browser bubbles); `/servis-talebi` and warranty file errors (Alert above submit); `/teklif-al` (Alert at top) · `WarrantyRegister.tsx:470`, `teklif-al/page.tsx:209`, `bayilik-basvurusu/page.tsx:97-178`, `iletisim/page.tsx:77-96`
- What is wrong: Four forms rely on the browser's native `required` bubble, which shows one field at a time, disappears after a few seconds, and is written in the browser's UI language (English in an English browser on a Turkish page). Two forms use a red Alert above the submit button, one uses a red Alert at the top. Nothing is ever marked on the field itself.
- Why it matters: The same user moving from warranty to service to contact meets three behaviours for the same mistake. Native bubbles are also invisible to many screen readers after they fade.
- Fix: One validation pattern for every form in the cluster: inline message under the field via `FormRow error`, red field border, a summary Alert at the top with `role="alert"`, focus to the first error. Keep native `required` only as a no-JS fallback.
- Suggested command: /impeccable harden
- Flags: systemic

### D5 · P2 · Dealer list is a nested scroll box on every width
- Dimension: layout
- Heuristic: 8
- Where: `/yetkili-bayi-ve-servis-agi` · `DealerFinder.tsx:247`
- What is wrong: `max-h-[560px] overflow-y-auto` gives the 29 cards an inner scrollbar. On desktop the cut lands mid-card; on a phone a vertical scroll area inside a vertical page is a scroll trap: a swipe either scrolls the list or the page depending on where the thumb lands.
- Why it matters: Casey (one-handed phone user) loses the page scroll; the cut card on desktop looks broken.
- Fix: On mobile, let the list flow with the page and put the map first in a fixed-height block (or a "Liste / Harita" toggle). On desktop, make the map sticky and let the list scroll with the page, or size the box to whole cards.
- Suggested command: /impeccable layout
- Flags: —

### D6 · P2 · Dealer call/WhatsApp/directions buttons are 30 px tall
- Dimension: responsive
- Heuristic: 7
- Where: `/yetkili-bayi-ve-servis-agi`, product pages and Force map using the same component · `components/dealers/DealerActions.tsx:494-496`
- What is wrong: `px-2.5 py-1.5 text-xs` makes the three primary actions of a dealer card smaller than the 44 × 44 px target PRODUCT.md lists as an open item, and they sit 8 px apart.
- Why it matters: "Ara" is the single most valuable tap on this page for a tradesperson on a phone. The sales-rep page uses 40 px full-width buttons for the same action (`satis-temsilcilerimiz/page.tsx:117-131`).
- Fix: At least 44 px tall on touch; make "Ara" the filled primary and the other two secondary; consider a full-width row like the sales-rep cards.
- Suggested command: /impeccable adapt
- Flags: systemic (component is shared)

### D7 · P2 · Dealer phone numbers are never shown
- Dimension: copy
- Heuristic: 6
- Where: `/yetkili-bayi-ve-servis-agi` · `DealerFinder.tsx:258-290`, `DealerActions.tsx:500-502`
- What is wrong: The number lives only inside a `tel:` link labelled "Ara". On a desktop, clicking it does nothing useful (or opens a dialer app); the user cannot read the number to dial from a desk phone or copy it.
- Why it matters: Purchasing officers and workshop owners often phone from a landline at a desk.
- Fix: Print the phone number on the card next to the hours, as text that is also the `tel:` link; keep "Ara" as the touch button.
- Suggested command: /impeccable clarify
- Flags: —

### D8 · P2 · Dealer cards are buttons containing links
- Dimension: accessibility
- Heuristic: 4
- Where: `/yetkili-bayi-ve-servis-agi` · `DealerFinder.tsx:249-291` (`<button>` wrapping `DealerActions` `<a>` elements)
- What is wrong: Interactive content nested inside a `button` is invalid; screen readers announce the whole card as one button and may not expose the inner links; `stopPropagation` hacks keep mouse clicks working.
- Why it matters: Sam (keyboard and screen reader) cannot reliably reach "Yol Tarifi" for a dealer.
- Fix: Make the card an `article`; put a "Haritada göster" button (or make the dealer name the select control) and keep the action links as siblings.
- Suggested command: /impeccable harden
- Flags: —

### D9 · P2 · `zw-container max-w-*` is ignored: service forms stretch to 1,344 px
- Dimension: layout
- Heuristic: 8
- Where: `/servis-talebi`, `/servis-talebi/durum`, legal pages including `/garanti/kosullar` · `servis-talebi/page.tsx:288`, `servis-talebi/durum/page.tsx:65`, `components/legal/LegalPageView.tsx:29`; cause `packages/ui/src/theme.css:71-76`
- What is wrong: `.zw-container` is unlayered CSS and beats the Tailwind `max-w-*` utility, so the intended 768 px / 672 px columns never apply. The service form is therefore 2.3 times wider than the warranty form (576 px) right next to it in the menu.
- Why it matters: Line length of inputs and textareas becomes unreadable on desktop; the two sibling forms look like they come from different sites.
- Fix: Wrap the content in an inner `div` with `max-w-3xl` (as `/teklif-al` does) or give `.zw-container` a lower cascade layer.
- Suggested command: /impeccable layout
- Flags: systemic

### D10 · P2 · Five different success patterns
- Dimension: consistency
- Heuristic: 4
- Where: warranty `WarrantyRegister.tsx:271-296` (inline under the chooser, emerald tick, band kept); service `servis-talebi/page.tsx:239-281` (full page, band removed); quote `teklif-al/page.tsx:73-98` (full page); dealership `bayilik-basvurusu/page.tsx:85-95` (bordered card, **red** outline tick); contact `iletisim/page.tsx:64-75` (small green Alert in the 380 px column)
- What is wrong: The same moment (your request is in) looks five ways: different icon colour, container, position, and content. Only service and quote give a reference number; only quote gives a response time; contact gives neither and simply hides the form.
- Why it matters: The end of the journey is what users remember. Inconsistent endings make the cheaper ones (contact, dealership) feel like nothing happened.
- Fix: One success component: tick in a consistent state colour, title, reference number in large mono type with a copy button, "what happens next and when" line, primary next action, secondary "start another". Use it on all five forms.
- Suggested command: /impeccable polish
- Flags: systemic

### D11 · P2 · Request numbers are buried in grey body text
- Dimension: hierarchy
- Heuristic: 6
- Where: `/servis-talebi` success, `/teklif-al` success · `servis-talebi/page.tsx:247`, `teklif-al/page.tsx:83-85`
- What is wrong: The status page requires this exact code later; it is presented as part of a sentence with no emphasis, no copy button, and two near-identical sentences ("En yakın yetkili servisimiz sizinle iletişime geçecektir" and "servis üstlenince sizinle iletişime geçecek") compete with it.
- Why it matters: Working-memory load for the status lookup; in demo mode no e-mail is sent, so the screen is the only record.
- Fix: Show the code on its own line in large display type with a copy button and "Bu numarayı not edin; durum sorgusunda gerekir"; delete the duplicate sentence.
- Suggested command: /impeccable clarify
- Flags: —

### D12 · P2 · Page header band: three patterns, no identity, and it costs the first screen on mobile
- Dimension: consistency
- Heuristic: 4, 8
- Where: `components/common/PageShell.tsx:35-42` used by `/sss`, `/garanti*`, `/servis-talebi*`, `/satis-temsilcilerimiz`, `/bayilik-basvurusu`, `/iletisim`; plain h1 in `/teklif-al` (`teklif-al/page.tsx:185`) and `/yetkili-bayi-ve-servis-agi` (`DealerFinder.tsx:127-134`); image hero on `/destek`
- What is wrong: The band carries only a title and an optional subtitle; its height changes with the subtitle; three pages skip it; `/destek` uses a fourth pattern. It offers no breadcrumb, no context icon, no quick action, and no visual link to the brand beyond the font. Subtitles repeat ("Size nasıl yardımcı olabiliriz?" on `/sss`, `/iletisim`, and as the `/destek` H2; the generic warranty subtitle on all three warranty routes).
- Why it matters: On a phone the band plus a heading pushes the first input to y≈316-705 px (D13). As a system it signals "template".
- Fix: One compact header for task pages: breadcrumb (Destek › Garanti › Kayıt), title, one useful line (what you need: "Seri numarası ve fatura"), and at most one contextual link (e.g. "Talep durumunu sorgula"); 120 px or less on mobile; a deliberate brand touch (a red rule, a machine silhouette) rather than #F8F9FA.
- Suggested command: /impeccable layout
- Flags: systemic

### D13 · P2 · Warranty forms start at the bottom of the first phone screen
- Dimension: responsive
- Heuristic: 8
- Where: `/garanti/kayit`, `/garanti/sorgulama` · `WarrantyPage.tsx:23-28`, `WarrantyChooser.tsx:79-115`
- What is wrong: On the action routes the band (197 px), the "NE YAPMAK İSTİYORSUNUZ?" label and two 115 px chooser cards come before the serial field. The user already chose by following "Garanti Kaydı" in the menu.
- Why it matters: The owner standing next to the machine with a phone sees a choice they already made instead of the field they came to fill.
- Fix: On `/garanti/kayit` and `/garanti/sorgulama` collapse the chooser into a 44 px two-segment switch under a compact header; keep the large cards only on `/garanti`.
- Suggested command: /impeccable adapt
- Flags: —

### D14 · P2 · The 36-month offer is hidden as fine print
- Dimension: hierarchy
- Heuristic: 2
- Where: `/garanti`, `/garanti/kayit` · `WarrantyRegister.tsx:460-465`, `WarrantyChooser.tsx:63-115`
- What is wrong: The reason to register online (K-139: 24 months plus 12 with online registration) appears only as an unchecked checkbox at the end of a long form, styled like a consent line. The `/garanti` landing says only "Makinenizi online kaydederek garantinizi uzatın".
- Why it matters: It is the main motivation for the task; an owner who does not see it has no reason to finish a 12-field form with an invoice upload.
- Fix: State "24 ay garanti + online kayıtla 12 ay ek = 36 ay" on `/garanti` and at the top of the registration form; present the extension as a highlighted option card near the top (still unchecked, per K-48), and repeat the resulting end date in the success state.
- Suggested command: /impeccable bolder
- Flags: K-48 (keep it unchecked; change only its prominence)

### D15 · P2 · Serial number help is a sentence; no picture, no format
- Dimension: copy
- Heuristic: 6, 10
- Where: `/garanti/kayit`, `/servis-talebi`, `/garanti/sorgulama` · `WarrantyRegister.tsx:338-340`, `servis-talebi/page.tsx:311-313`, `WarrantyCheck.tsx:72-83`; copy `packages/i18n/src/tr.ts:545`
- What is wrong: "Makinenin arka etiketinde yazar." is the only help. Registration and service fields have no placeholder or format; lookup has one. There is no image of the rating plate, no mention of the box label or invoice as alternatives.
- Why it matters: The serial is the key to both flows; a wrong or partial serial produces "kayıtlarımızda yok" and forces the long manual path.
- Fix: Add a "Seri numarası nerede?" disclosure with a small photo or line drawing of the rear label for each machine family, the format (ZW…-YYYY-NNNNNN), and "kutu etiketinde de yazar"; use the same placeholder on all three fields.
- Suggested command: /impeccable onboard
- Flags: —

### D16 · P2 · Invoice upload is a bare native file input
- Dimension: states
- Heuristic: 9
- Where: `/garanti/kayit`, and the invoice blocks in `/garanti/sorgulama` and `/servis-talebi` · `WarrantyRegister.tsx:443-450`, `WarrantyCheck.tsx:265-268`, `servis-talebi/page.tsx:344-347`
- What is wrong: The browser control is put inside the text-input styling, its wording follows the browser language, there is no "take a photo" hint, no thumbnail or file chip with remove, and the file has no `required` so the error comes from a bottom Alert rather than the field.
- Why it matters: Photographing the invoice with the phone is the step most likely to fail (size, format); the user needs to see what was attached.
- Fix: A styled drop zone / button ("Fatura fotoğrafı çek veya dosya seç", `capture` hint on mobile), a chip showing file name, size and a thumbnail with "Kaldır", inline error under the control.
- Suggested command: /impeccable harden
- Flags: systemic (three copies)

### D17 · P2 · Lorem ipsum placeholder in the quote message box
- Dimension: copy
- Heuristic: 2
- Where: `/teklif-al` step 3 · `app/(site)/teklif-al/page.tsx:370`
- What is wrong: A purchasing officer sees Latin filler as the hint in the only free-text field of the quote.
- Why it matters: It reads as unfinished at the moment of committing to a B2B contact; it also wastes the one place to prompt useful detail.
- Fix: A real hint, e.g. "Teslim yeri ve tarihi, kullanım alanı, fatura bilgisi gibi eklemek istedikleriniz".
- Suggested command: /impeccable clarify
- Flags: —

### D18 · P2 · Public sample serial and full owner name on the lookup
- Dimension: copy
- Heuristic: 2
- Where: `/garanti/sorgulama` · `WarrantyCheck.tsx:75` (hard-coded hint), `WarrantyCheck.tsx:132-135` (Kayıt Sahibi)
- What is wrong: The hint is hard-coded, not tied to demo mode, so it will ship to production pointing at either a dead or a real customer's serial; the result shows the registrant's full name to anyone who types a serial.
- Why it matters: "Örnek sorgulama" wording is close to the K-02 rule against demo language; showing a full name on a public lookup is a KVKK-sensitive design choice.
- Fix: Remove the example line (or show it only in demo mode) and use a neutral placeholder; mask the owner name (A*** Y***).
- Suggested command: /impeccable harden
- Flags: relates to K-02

### D19 · P2 · The same data is asked differently on every form
- Dimension: consistency
- Heuristic: 4, 5
- Where: city: free text in `WarrantyRegister.tsx:404-406`, `teklif-al/page.tsx:253-255`, `bayilik-basvurusu/page.tsx:111-113`; 81-province select in `servis-talebi/page.tsx:442-451`. Product: "Ürün Kategorisi" (warranty) vs "Makine Türü" (service). Company: "Firma Unvanı" (`tr.ts:310`) vs "Firma Ünvanı" (`tr.ts:366`). Phones: service requires both "Telefon" and "Yetkili Kişi GSM" (`servis-talebi/page.tsx:458-466`)
- What is wrong: Same concept, different control, label or spelling; city typos are possible on three forms but impossible on one; the service form asks for two required phone numbers.
- Why it matters: Inconsistent patterns prevent learning; free-text cities produce unroutable records for a dealer network organised by province.
- Fix: One field vocabulary for the cluster: "İl" select (81 provinces) everywhere, one product label, "Firma Ünvanı", one required mobile phone with an optional landline.
- Suggested command: /impeccable polish
- Flags: systemic

### D20 · P2 · Invoice fields demanded before the serial is known; service form not chunked
- Dimension: layout
- Heuristic: 5, 7
- Where: `/garanti/kayit` · `WarrantyRegister.tsx:251, 422-452`; `/servis-talebi` · `servis-talebi/page.tsx:309-501`
- What is wrong: `needsInvoice = !lookup?.direct` is true before anything is typed, so every visitor sees four required invoice fields and a file upload, although people who bought directly from ZENWELD need none. The service form shows 14 required inputs, four reason boxes and consent on one page with two groups.
- Why it matters: Both forms look much longer and harder than they are; the user cannot tell what applies to them.
- Fix: Warranty: reveal the invoice section only after the serial lookup returns a dealer sale or no record, with a one-line reason. Service: three labelled sections or a three-step wizard like Teklif Al (Makine › Sorun › İletişim), prefilled for members.
- Suggested command: /impeccable distill
- Flags: —

### D21 · P2 · Service status page is not linked from the hub, menu or footer
- Dimension: hierarchy
- Heuristic: 6
- Where: `/destek`, header mega menu, footer · `lib/menu.ts` (`supportWarrantyColumns`, no `/servis-talebi/durum` link); only links: `servis-talebi/page.tsx:302-307` and the success screen
- What is wrong: A customer returning days later to check a request has to open the service request form and spot a small red link in the second line.
- Why it matters: Status tracking without phoning is a stated success measure in PRODUCT.md.
- Fix: Add "Servis Talebi Durumu" to the support menu column, the hub and the footer; on `/servis-talebi` show it as a visible secondary button.
- Suggested command: /impeccable clarify
- Flags: —

### D22 · P2 · Support hub: no action in the hero, eight equal cards in menu order
- Dimension: hierarchy
- Heuristic: 8
- Where: `/destek` · `components/support/SupportHub.tsx:33-89`
- What is wrong: The hero is a headline and one sentence; the eight cards repeat the menu in menu order, so "İletişim" comes first and "Garanti Kaydı" fifth; all have identical weight; no phone number or hours anywhere on the page. Card arrows wrap to the right of two-line labels on mobile.
- Why it matters: People arrive here with a problem; the most frequent tasks (service request, warranty registration, status) should be reachable in one glance, with a human fallback.
- Fix: Put two or three primary task buttons in the hero (Servis Talebi, Garanti Kaydı, Talep Durumu) and the support phone line with hours; group the rest into "Garanti" and "Bilgi" rows with lower weight.
- Suggested command: /impeccable layout
- Flags: —

### D23 · P2 · FAQ is a dead end
- Dimension: copy
- Heuristic: 10
- Where: `/sss` · `app/(site)/sss/page.tsx:42-55`
- What is wrong: Answers name pages by breadcrumb but do not link them; there is no search; there is no closing "Cevabı bulamadınız mı?" block with contact routes; nine questions in total.
- Why it matters: Help should move the user to the task; here it sends them back to the menu.
- Fix: Allow links in answers (to Garanti Kaydı, Servis Talebi, Teklif Al), add an end block with phone, WhatsApp and contact form, and deep-linkable chips (`/sss?konu=garanti`).
- Suggested command: /impeccable onboard
- Flags: —

### D24 · P2 · Sales reps: regions you must already know, a role mixed in as a region
- Dimension: layout
- Heuristic: 6
- Where: `/satis-temsilcilerimiz` · `satis-temsilcilerimiz/page.tsx:48-65, 93-98`
- What is wrong: A visitor from Konya or Kocaeli has to guess which region chip covers them; one chip is a job role, not a region; eleven identical cards each carry the region in red, so red is noise; on mobile each card is ~245 px.
- Why it matters: The purchasing officer wants "my rep" in one step.
- Fix: An "İliniz" select that maps provinces to reps (same 81-province list as the service form) and shows that rep first; list the after-sales specialist separately; on mobile use compact rows (name, region, Ara, WhatsApp); region in grey.
- Suggested command: /impeccable distill
- Flags: —

### D25 · P2 · Contact page puts the form before the phone numbers on mobile, with no hours or routing
- Dimension: hierarchy
- Heuristic: 6
- Where: `/iletisim` · `iletisim/page.tsx:62-117`
- What is wrong: On a phone the first screen is a four-field form; office phones and addresses come after it. No working hours, no expected response time, and "Konu" is free text rather than a choice that could send service and warranty questions to the right form.
- Why it matters: Many people on a contact page want to call; a subject select would deflect service requests that currently arrive as unstructured e-mail.
- Fix: On mobile show the two offices (with tap-to-call) first or as a compact strip above the form; add hours; make "Konu" a select (Satış / Servis / Garanti / Bayilik / Diğer) that offers a link to the dedicated form when chosen; reuse the shared success component (D10).
- Suggested command: /impeccable layout
- Flags: —

### D26 · P2 · Input borders are 1.6:1 against white
- Dimension: accessibility
- Heuristic: 4
- Where: every form · `packages/ui/src/components/Field.tsx:22-23`
- What is wrong: Field boundaries fall below the 3:1 non-text contrast guideline; placeholders like "ZW250-2026-000000" and "SRV-2026-0001" are faint.
- Why it matters: Owners fill these forms on a phone in a bright workshop; faint boxes make it hard to see where to tap.
- Fix: Border `zw-grey-500` (#6B7178, 4.9:1) or 400 at minimum; placeholders at `zw-grey-500`.
- Suggested command: /impeccable polish
- Flags: systemic

### D27 · P3 · Submit buttons differ in size, width and wording
- Dimension: consistency
- Heuristic: 4
- Where: full-width 56 px on warranty (`WarrantyRegister.tsx:472`), auto-width 56 px on service, contact and dealership (with a handshake icon only on dealership, `bayilik-basvurusu/page.tsx:175`), 44 px on status (`durum/page.tsx:214`) versus 56 px on warranty lookup (`WarrantyCheck.tsx:84`); "GÖNDER" on dealership and contact versus task-specific verbs elsewhere; quote success "GERİ" links to `/` (`teklif-al/page.tsx:87-89`)
- What is wrong: The two lookup forms ("SORGULA") use different button sizes; primary submits change width per page; "Geri" does not go back.
- Why it matters: Minor, but it is the last control before conversion.
- Fix: One primary submit spec (56 px, full width on mobile, auto on desktop), task verbs ("Başvuruyu Gönder", "Mesajı Gönder"), "Ana Sayfaya Dön" instead of "Geri".
- Suggested command: /impeccable polish
- Flags: systemic

### D28 · P3 · Service form intro: duplicate titles, exclamation, two link styles
- Dimension: copy
- Heuristic: 8
- Where: `/servis-talebi` · `servis-talebi/page.tsx:286-307, 422-426`
- What is wrong: H1 "SERVİS TALEBİ" in the band is followed by H2 "SERVİS TALEP FORMU"; "“Garanti Koşulları” için lütfen buraya tıklayınız!" uses an exclamation mark and a "buraya" link (black underlined), the next line's "Talep Durumu" link is red and not underlined; the first group of fields has no heading while the second has a wrench icon heading.
- Why it matters: Brand voice says almost no exclamation marks; "buraya" is a poor link name; mixed link styles look accidental.
- Fix: Drop the H2; one line "Daha önce talep açtıysanız: Talep durumunu sorgulayın" as a secondary button; link "Garanti koşulları" by name; give every field group a heading (Makine, Sorun, İletişim).
- Suggested command: /impeccable clarify
- Flags: —

### D29 · P3 · FAQ layout leaves the right 40 % empty; chips are 32 px
- Dimension: layout
- Heuristic: 8
- Where: `/sss` · `sss/page.tsx:47-56`
- What is wrong: The empty column could carry the support contacts or the top three tasks; chips are below touch size and style focus differently from the accordion.
- Why it matters: Polish; the right column is the cheapest place to fix D23.
- Fix: Use the right column for a sticky "Hâlâ yardım lazım mı?" card; chips 40 px tall, `aria-pressed`, `zw-focus`.
- Suggested command: /impeccable layout
- Flags: —

### D30 · P3 · Leaflet map wears default chrome and has no failure state
- Dimension: colour
- Heuristic: 8
- Where: `/yetkili-bayi-ve-servis-agi` · `DealerMap.tsx:365-374, 406-432`
- What is wrong: Default OSM tiles and controls sit next to the brand UI; selection uses a colour swap to black instead of a size/halo change; if tiles fail (as here) the user sees a grey box with red pins and no message (unverified for real users).
- Why it matters: The dealer map is named in PRODUCT.md as a redesign candidate; this is the brand's most specific capability.
- Fix: A muted tile style, brand-styled zoom controls, a selected state with a larger red pin and white halo, numbered pins matching list order, and a "Harita yüklenemedi; listeyi kullanın" fallback.
- Suggested command: /impeccable colorize
- Flags: unverified (tile failure is a sandbox artefact)

### D31 · P3 · Dealership application: off-axis title, placeholder dashes, no timeframe
- Dimension: layout
- Heuristic: 8
- Where: `/bayilik-basvurusu` · `bayilik-basvurusu/page.tsx:82-97, 117-142, 85-95`
- What is wrong: Title and form sit on different axes; selects show "—" instead of "Seçin"; success says replies come via info@zenweld.com but not when; the success tick is red, unlike every other success.
- Why it matters: Minor trust and polish issue for a business partner.
- Fix: Align the header with the form column; "Seçin" placeholders; "İki iş günü içinde dönüş yapacağız"; shared success component.
- Suggested command: /impeccable polish
- Flags: —

### D32 · P3 · Support hero glow loops forever behind a full-width backdrop blur
- Dimension: motion
- Heuristic: 8
- Where: `/destek` · `app/globals.css:90-108, 130-146`
- What is wrong: The breathing glow is barely perceptible but keeps a compositing layer busy for as long as the page is open, and the backdrop blur is expensive on low-end phones. Text legibility over the frost is fine; the zoom-in is one-shot and respects reduced motion.
- Why it matters: Principle 4 (speed is a feature); decoration with no perceivable payoff.
- Fix: Stop the glow after two cycles or make it static; replace the backdrop blur with a pre-blurred gradient image on mobile.
- Suggested command: /impeccable optimize
- Flags: —

### D33 · P3 · Nested support routes have no breadcrumb or way back to Destek
- Dimension: hierarchy
- Heuristic: 3
- Where: `/garanti/kayit`, `/garanti/sorgulama`, `/garanti/kosullar`, `/servis-talebi/durum` · `PageShell.tsx` (no breadcrumb slot); `Breadcrumbs.tsx` exists but is used only in the catalog
- What is wrong: The user cannot see where they are in Destek › Garanti › Kayıt or step up one level.
- Why it matters: Low; header menu covers it, but the support area is deep.
- Fix: Add `Breadcrumbs` to the compact header proposed in D12.
- Suggested command: /impeccable layout
- Flags: systemic

## Persona red flags

**Jordan (confused first-timer).** "Seri numarası" with no picture (D15); four required invoice fields that may not apply (D20); "Choose File No file chosen" (D16); FAQ that names pages without links (D23); after warranty submit on a phone, no confirmation in view (D1).

**Sam (keyboard and screen reader).** Errors announced nowhere: `Alert` has no live role and native bubbles fade (D2, D4); dealer cards are buttons containing links (D8); FAQ chips and warranty chooser have no `zw-focus` style and no `aria-pressed` on the chips (D29); visible focus on inputs is fine (red border plus ring, `d-kayit-tab3.png`).

**Casey (one-handed phone user).** 30 px dealer action buttons (D6); a nested scroll list above the map (D5); tapping a marker shows nothing (D3); first warranty field at the bottom of the screen (D13); 3,669 px service form with errors at the bottom (D2, D20); interruption mid-form loses everything (no draft saving on any form; unverified beyond code reading, no storage of form state in `servis-talebi/page.tsx` or `WarrantyRegister.tsx`).

**Usta Hakan, workshop owner registering a new MIG machine on his phone next to it** (from PRODUCT.md Users: existing owners). Wants: type serial, snap invoice, done. Meets: chooser cards before the field, invoice block before the serial is checked, a native file picker with no camera prompt, the 36-month reward as fine print, then the footer. Red flags: D13, D20, D16, D14, D1.

**Selin, purchasing officer at an İzmir steel-construction firm** (Corporate buyers). Wants a quote with vadeli payment and a contact person. Teklif Al serves her well; red flags are the Lorem ipsum hint (D17), the picker defaulting to the 7-model laser group before the 33-model welding group (`d-teklif-step2.png`), and on `/satis-temsilcilerimiz` not knowing which region chip is hers (D24).

## Minor observations

- The warranty chooser cards are `button`s that navigate (`WarrantyChooser.tsx:88-112`); links would give middle-click and correct semantics.
- `/garanti` landing is two cards and nothing else: no durations, no link to Koşullar or Servis Talebi (`shots/support/garanti/desktop-01.png`).
- "Makineniz kayıtlarımızda; modeli aşağıdan seçin." appears in success green although the user still has to act (`d-kayit-serial-found.png`); info tone would fit.
- The service consent checkbox is a raw 13 px `input` (`servis-talebi/page.tsx:473-492`) while every other checkbox uses the 16 px `Checkbox` primitive.
- The warranty lookup heading and "UZATILMIŞ GARANTİ" badge squeeze into two lines each at 390 px (`m-states2.png`, frame 1).
- Native date inputs show "mm/dd/yyyy" in an English browser; a Turkish browser will show gg.aa.yyyy (environment, not a site defect).
- Service status error "Talep numarası ve telefon eşleşmedi." gives no recovery hint (where to find the number, whom to call).
- Contact copy "Harita üzerine tıklayarak yol tarifi alabilirsiniz" is not what clicking an embedded map does; the "Yol tarifi al" bar below is the real action.
- `/garanti/kosullar` opens with "Bu metin örnek bir taslaktır…" in 18 px, the largest text on the page (content gap, noted only because its size makes it the lead).
- Quote stepper labels wrap to two lines at 390 px ("1. FİRMA / BİLGİLERİ").
- Display uppercase handles Turkish well: dotted İ in "GARANTİ", "SERVİS", "İLETİŞİM" renders correctly in Barlow Condensed.

## Questions to consider

1. Should warranty registration and service request share one entry ("Makinem için işlem yap": type serial once, then choose register / service / status), since both start from the serial and the service form already opens warranties?
2. Should the public warranty lookup show the owner's name at all, or only model, dates and status?
3. If a phone call is what anxious owners want, why does no page in the support cluster show a support phone number and hours above the fold?
4. Is the dealer map worth its weight on a phone, or would "Konumumu kullan" plus a distance-sorted list (map behind a toggle) serve the usta better?
5. Could the Teklif Al wizard pattern become the house style for every long form (service, dealership), so the cluster feels like one product?

## Top five

1. **D1** – scroll and focus to the warranty success: removes the single worst ending in the cluster for phone users.
2. **D2 + D4** – one inline validation pattern for every form: turns the most frustrating moment (a long form that will not submit) into a one-pass fix.
3. **D3** – show the tapped dealer under the map on mobile: makes the dealer map usable as a finder on the device most visitors use.
4. **D20** – reveal invoice fields only when needed and chunk the service form: both forms instantly look half as long.
5. **D14** – put "36 ay" up front on warranty pages: gives owners the reason to complete registration at all.

## Deterministic scan (Assessment B)

Impeccable's bundled detector (engine 0.1.34, 62 rules) scanned the public TSX sources (19 targets, with and without the design system) and 28 rendered pages at 1440 and 390 px through a DevTools port with the welcome overlay and cookie banner dismissed, plus the home page on a first visit. The rendered pages for this area: /destek, /sss, /garanti/kayit, /servis-talebi, /yetkili-bayi-ve-servis-agi, /teklif-al, /iletisim. The live browser overlay step was skipped because no human-visible browser was attached. The summary below covers the whole public site; counts are page-by-viewport instances.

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
| D1 | P1 | 1 | `/garanti/kayit` · `components/warranty/WarrantyRegister.tsx:271-296`, `components/warranty/WarrantyChooser.tsx:117-125` | Warranty success lands a phone user in the footer | On success, move focus to the success heading and scroll it into view; better, render the success in place of the chooser and form (as service and quote do), keep the serial number and dates visible, and add "Başka bir makine kaydet". |
| D2 | P1 | 9 | `/servis-talebi` · `app/(site)/servis-talebi/page.tsx:150-161, 309, 496`; `packages/ui/src/components/Field.tsx:78-96` (the unused `error` prop) | Service form errors: one generic message, at the bottom, one field at a time | Validate all rules at once; pass each message to its `FormRow error`; give the field a red border; show a short summary at the top of the form listing the problems as links; move focus to the first invalid field; give `Alert` `role="alert"`. |
| D3 | P1 | 1 | `/yetkili-bayi-ve-servis-agi` at < 1024 px · `components/dealers/DealerFinder.tsx:240-310`, `components/dealers/DealerMap.tsx:433, 469-474` | Dealer map on a phone: tapping a marker shows nothing | On marker tap show the selected dealer card directly under (or over, as a bottom sheet) the map with name, distance, hours, phone and the three actions; on desktop also scroll the list card into view. Reuse the home-variant panel. |
| D4 | P2 | 4, 9 | `/garanti/kayit`, `/garanti/sorgulama`, `/bayilik-basvurusu`, `/iletisim`, `/servis-talebi/durum` (browser bubbles); `/servis-talebi` and warranty file errors (Alert above submit); `/teklif-al` (Alert at top) · `WarrantyRegister.tsx:470`, `teklif-al/page.tsx:209`, `bayilik-basvurusu/page.tsx:97-178`, `iletisim/page.tsx:77-96` | Three different error systems across the cluster | One validation pattern for every form in the cluster: inline message under the field via `FormRow error`, red field border, a summary Alert at the top with `role="alert"`, focus to the first error. Keep native `required` only as a no-JS fallback. |
| D5 | P2 | 8 | `/yetkili-bayi-ve-servis-agi` · `DealerFinder.tsx:247` | Dealer list is a nested scroll box on every width | On mobile, let the list flow with the page and put the map first in a fixed-height block (or a "Liste / Harita" toggle). On desktop, make the map sticky and let the list scroll with the page, or size the box to whole cards. |
| D6 | P2 | 7 | `/yetkili-bayi-ve-servis-agi`, product pages and Force map using the same component · `components/dealers/DealerActions.tsx:494-496` | Dealer call/WhatsApp/directions buttons are 30 px tall | At least 44 px tall on touch; make "Ara" the filled primary and the other two secondary; consider a full-width row like the sales-rep cards. |
| D7 | P2 | 6 | `/yetkili-bayi-ve-servis-agi` · `DealerFinder.tsx:258-290`, `DealerActions.tsx:500-502` | Dealer phone numbers are never shown | Print the phone number on the card next to the hours, as text that is also the `tel:` link; keep "Ara" as the touch button. |
| D8 | P2 | 4 | `/yetkili-bayi-ve-servis-agi` · `DealerFinder.tsx:249-291` (`<button>` wrapping `DealerActions` `<a>` elements) | Dealer cards are buttons containing links | Make the card an `article`; put a "Haritada göster" button (or make the dealer name the select control) and keep the action links as siblings. |
| D9 | P2 | 8 | `/servis-talebi`, `/servis-talebi/durum`, legal pages including `/garanti/kosullar` · `servis-talebi/page.tsx:288`, `servis-talebi/durum/page.tsx:65`, `components/legal/LegalPageView.tsx:29`; cause `packages/ui/src/theme.css:71-76` | `zw-container max-w-*` is ignored: service forms stretch to 1,344 px | Wrap the content in an inner `div` with `max-w-3xl` (as `/teklif-al` does) or give `.zw-container` a lower cascade layer. |
| D10 | P2 | 4 | warranty `WarrantyRegister.tsx:271-296` (inline under the chooser, emerald tick, band kept); service `servis-talebi/page.tsx:239-281` (full page, band removed); quote `teklif-al/page.tsx:73-98` (full page); dealership `bayilik-basvurusu/page.tsx:85-95` (bordered card, **red** outline tick); contact `iletisim/page.tsx:64-75` (small green Alert in the 380 px column) | Five different success patterns | One success component: tick in a consistent state colour, title, reference number in large mono type with a copy button, "what happens next and when" line, primary next action, secondary "start another". Use it on all five forms. |
| D11 | P2 | 6 | `/servis-talebi` success, `/teklif-al` success · `servis-talebi/page.tsx:247`, `teklif-al/page.tsx:83-85` | Request numbers are buried in grey body text | Show the code on its own line in large display type with a copy button and "Bu numarayı not edin; durum sorgusunda gerekir"; delete the duplicate sentence. |
| D12 | P2 | 4, 8 | `components/common/PageShell.tsx:35-42` used by `/sss`, `/garanti*`, `/servis-talebi*`, `/satis-temsilcilerimiz`, `/bayilik-basvurusu`, `/iletisim`; plain h1 in `/teklif-al` (`teklif-al/page.tsx:185`) and `/yetkili-bayi-ve-servis-agi` (`DealerFinder.tsx:127-134`); image hero on `/destek` | Page header band: three patterns, no identity, and it costs the first screen on mobile | One compact header for task pages: breadcrumb (Destek › Garanti › Kayıt), title, one useful line (what you need: "Seri numarası ve fatura"), and at most one contextual link (e.g. "Talep durumunu sorgula"); 120 px or less on mobile; a deliberate brand touch (a red rule, a machine silhouette) rather than #F8F9FA. |
| D13 | P2 | 8 | `/garanti/kayit`, `/garanti/sorgulama` · `WarrantyPage.tsx:23-28`, `WarrantyChooser.tsx:79-115` | Warranty forms start at the bottom of the first phone screen | On `/garanti/kayit` and `/garanti/sorgulama` collapse the chooser into a 44 px two-segment switch under a compact header; keep the large cards only on `/garanti`. |
| D14 | P2 | 2 | `/garanti`, `/garanti/kayit` · `WarrantyRegister.tsx:460-465`, `WarrantyChooser.tsx:63-115` | The 36-month offer is hidden as fine print | State "24 ay garanti + online kayıtla 12 ay ek = 36 ay" on `/garanti` and at the top of the registration form; present the extension as a highlighted option card near the top (still unchecked, per K-48), and repeat the resulting end date in the success state. |
| D15 | P2 | 6, 10 | `/garanti/kayit`, `/servis-talebi`, `/garanti/sorgulama` · `WarrantyRegister.tsx:338-340`, `servis-talebi/page.tsx:311-313`, `WarrantyCheck.tsx:72-83`; copy `packages/i18n/src/tr.ts:545` | Serial number help is a sentence; no picture, no format | Add a "Seri numarası nerede?" disclosure with a small photo or line drawing of the rear label for each machine family, the format (ZW…-YYYY-NNNNNN), and "kutu etiketinde de yazar"; use the same placeholder on all three fields. |
| D16 | P2 | 9 | `/garanti/kayit`, and the invoice blocks in `/garanti/sorgulama` and `/servis-talebi` · `WarrantyRegister.tsx:443-450`, `WarrantyCheck.tsx:265-268`, `servis-talebi/page.tsx:344-347` | Invoice upload is a bare native file input | A styled drop zone / button ("Fatura fotoğrafı çek veya dosya seç", `capture` hint on mobile), a chip showing file name, size and a thumbnail with "Kaldır", inline error under the control. |
| D17 | P2 | 2 | `/teklif-al` step 3 · `app/(site)/teklif-al/page.tsx:370` | Lorem ipsum placeholder in the quote message box | A real hint, e.g. "Teslim yeri ve tarihi, kullanım alanı, fatura bilgisi gibi eklemek istedikleriniz". |
| D18 | P2 | 2 | `/garanti/sorgulama` · `WarrantyCheck.tsx:75` (hard-coded hint), `WarrantyCheck.tsx:132-135` (Kayıt Sahibi) | Public sample serial and full owner name on the lookup | Remove the example line (or show it only in demo mode) and use a neutral placeholder; mask the owner name (A*** Y***). |
| D19 | P2 | 4, 5 | city: free text in `WarrantyRegister.tsx:404-406`, `teklif-al/page.tsx:253-255`, `bayilik-basvurusu/page.tsx:111-113`; 81-province select in `servis-talebi/page.tsx:442-451`. Product: "Ürün Kategorisi" (warranty) vs "Makine Türü" (service). Company: "Firma Unvanı" (`tr.ts:310`) vs "Firma Ünvanı" (`tr.ts:366`). Phones: service requires both "Telefon" and "Yetkili Kişi GSM" (`servis-talebi/page.tsx:458-466`) | The same data is asked differently on every form | One field vocabulary for the cluster: "İl" select (81 provinces) everywhere, one product label, "Firma Ünvanı", one required mobile phone with an optional landline. |
| D20 | P2 | 5, 7 | `/garanti/kayit` · `WarrantyRegister.tsx:251, 422-452`; `/servis-talebi` · `servis-talebi/page.tsx:309-501` | Invoice fields demanded before the serial is known; service form not chunked | Warranty: reveal the invoice section only after the serial lookup returns a dealer sale or no record, with a one-line reason. Service: three labelled sections or a three-step wizard like Teklif Al (Makine › Sorun › İletişim), prefilled for members. |
| D21 | P2 | 6 | `/destek`, header mega menu, footer · `lib/menu.ts` (`supportWarrantyColumns`, no `/servis-talebi/durum` link); only links: `servis-talebi/page.tsx:302-307` and the success screen | Service status page is not linked from the hub, menu or footer | Add "Servis Talebi Durumu" to the support menu column, the hub and the footer; on `/servis-talebi` show it as a visible secondary button. |
| D22 | P2 | 8 | `/destek` · `components/support/SupportHub.tsx:33-89` | Support hub: no action in the hero, eight equal cards in menu order | Put two or three primary task buttons in the hero (Servis Talebi, Garanti Kaydı, Talep Durumu) and the support phone line with hours; group the rest into "Garanti" and "Bilgi" rows with lower weight. |
| D23 | P2 | 10 | `/sss` · `app/(site)/sss/page.tsx:42-55` | FAQ is a dead end | Allow links in answers (to Garanti Kaydı, Servis Talebi, Teklif Al), add an end block with phone, WhatsApp and contact form, and deep-linkable chips (`/sss?konu=garanti`). |
| D24 | P2 | 6 | `/satis-temsilcilerimiz` · `satis-temsilcilerimiz/page.tsx:48-65, 93-98` | Sales reps: regions you must already know, a role mixed in as a region | An "İliniz" select that maps provinces to reps (same 81-province list as the service form) and shows that rep first; list the after-sales specialist separately; on mobile use compact rows (name, region, Ara, WhatsApp); region in grey. |
| D25 | P2 | 6 | `/iletisim` · `iletisim/page.tsx:62-117` | Contact page puts the form before the phone numbers on mobile, with no hours or routing | On mobile show the two offices (with tap-to-call) first or as a compact strip above the form; add hours; make "Konu" a select (Satış / Servis / Garanti / Bayilik / Diğer) that offers a link to the dedicated form when chosen; reuse the shared success component (D10). |
| D26 | P2 | 4 | every form · `packages/ui/src/components/Field.tsx:22-23` | Input borders are 1.6:1 against white | Border `zw-grey-500` (#6B7178, 4.9:1) or 400 at minimum; placeholders at `zw-grey-500`. |
| D27 | P3 | 4 | full-width 56 px on warranty (`WarrantyRegister.tsx:472`), auto-width 56 px on service, contact and dealership (with a handshake icon only on dealership, `bayilik-basvurusu/page.tsx:175`), 44 px on status (`durum/page.tsx:214`) versus 56 px on warranty lookup (`WarrantyCheck.tsx:84`); "GÖNDER" on dealership and contact versus task-specific verbs elsewhere; quote success "GERİ" links to `/` (`teklif-al/page.tsx:87-89`) | Submit buttons differ in size, width and wording | One primary submit spec (56 px, full width on mobile, auto on desktop), task verbs ("Başvuruyu Gönder", "Mesajı Gönder"), "Ana Sayfaya Dön" instead of "Geri". |
| D28 | P3 | 8 | `/servis-talebi` · `servis-talebi/page.tsx:286-307, 422-426` | Service form intro: duplicate titles, exclamation, two link styles | Drop the H2; one line "Daha önce talep açtıysanız: Talep durumunu sorgulayın" as a secondary button; link "Garanti koşulları" by name; give every field group a heading (Makine, Sorun, İletişim). |
| D29 | P3 | 8 | `/sss` · `sss/page.tsx:47-56` | FAQ layout leaves the right 40 % empty; chips are 32 px | Use the right column for a sticky "Hâlâ yardım lazım mı?" card; chips 40 px tall, `aria-pressed`, `zw-focus`. |
| D30 | P3 | 8 | `/yetkili-bayi-ve-servis-agi` · `DealerMap.tsx:365-374, 406-432` | Leaflet map wears default chrome and has no failure state | A muted tile style, brand-styled zoom controls, a selected state with a larger red pin and white halo, numbered pins matching list order, and a "Harita yüklenemedi; listeyi kullanın" fallback. |
| D31 | P3 | 8 | `/bayilik-basvurusu` · `bayilik-basvurusu/page.tsx:82-97, 117-142, 85-95` | Dealership application: off-axis title, placeholder dashes, no timeframe | Align the header with the form column; "Seçin" placeholders; "İki iş günü içinde dönüş yapacağız"; shared success component. |
| D32 | P3 | 8 | `/destek` · `app/globals.css:90-108, 130-146` | Support hero glow loops forever behind a full-width backdrop blur | Stop the glow after two cycles or make it static; replace the backdrop blur with a pre-blurred gradient image on mobile. |
| D33 | P3 | 3 | `/garanti/kayit`, `/garanti/sorgulama`, `/garanti/kosullar`, `/servis-talebi/durum` · `PageShell.tsx` (no breadcrumb slot); `Breadcrumbs.tsx` exists but is used only in the catalog | Nested support routes have no breadcrumb or way back to Destek | Add `Breadcrumbs` to the compact header proposed in D12. |
