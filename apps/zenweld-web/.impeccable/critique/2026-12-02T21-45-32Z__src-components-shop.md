---
target: Cart, checkout and account
p3_count: 12
url: "http://localhost:3000/sepet"
pr: 
title: "Cart, checkout and account"
total_score: 24
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 6
p2_count: 15
heuristics: [{"n":1,"score":2},{"n":2,"score":3},{"n":3,"score":2},{"n":4,"score":2},{"n":5,"score":3},{"n":6,"score":3},{"n":7,"score":2},{"n":8,"score":3},{"n":9,"score":2},{"n":10,"score":2}]
target_identity: "file:/home/user/zenweldtest/apps/zenweld-web/src/components/shop"
timestamp: 2026-12-02T21-45-32Z
slug: src-components-shop
---
Method: dual-agent (A: isolated design-review sub-agent · B: isolated detector sub-agent)

> Target: cart, checkout, sign-in, registration, password reset and the member account; components in src/components/shop and src/components/account and the routes under src/app/(site)/{sepet,odeme,giris,kayit,hesabim}. Review run on 2026-12-02 against a local production build in demo mode, at desktop (1440 px) and phone (390 px) plus the extra widths named below. Review only: no site code was changed.
> Finding IDs carry the area letter (S1, S2, …) and match the consolidated report given to the owner. Evidence paths that start with `$S/` are screenshots and scripts from the review session's scratch folder; they were not committed.

# Assessment A: Cart, checkout, sign-in and member account

Reviewer scope: `/sepet` (empty, with item, logged out, logged in), `/odeme` (logged out wall; full flow as Bireysel member through to confirmation; Kurumsal member defaults), `/giris`, `/kayit` (Bireysel and Kurumsal), `/sifremi-unuttum`, `/sifre-sifirla`, `/hesabim` and all sections (`siparislerim` + order detail for a "Hazırlanıyor" and a "Teslim Edildi" order, `tekliflerim`, `servis-taleplerim`, `favorilerim`, `garantilerim`, `adreslerim`, `profil`, `mesajlarim`). Components read: `app/(site)/{sepet,odeme,giris,kayit,sifremi-unuttum,hesabim/**}`, `components/shop/{OrderSummary,OrderParts,CouponField,CardPayment,AddressFields,BankAccounts,ReturnRequestBox}`, `components/account/AccountShell.tsx`, `components/product/QuantityStepper.tsx`, `packages/ui/src/components/{Field,Button,Modal,Misc}.tsx`, `packages/ui/src/theme.css`.
Viewports: 1440 and 390 (all baseline slices), 820 tablet (account, cart, checkout), 360 (cart tap targets).
Extra states captured in `$S/work/A3/`: login empty / invalid e-mail / wrong password; register empty, Kurumsal, password mismatch; forgot-password sent; reset without token; cart quantity focus, invalid coupon, after remove, logged-in cart; checkout empty submit (desktop + mobile), keyboard tab sequence, Kurumsal invoice toggle, Havale/EFT with bank accounts, legal modal open, card filled with instalment table (card number blurred in all captures), missing consent, 3D Secure processing, confirmation (desktop + mobile), Kurumsal member checkout, new-address form, delivered order detail, tablet account/checkout/cart. The return-request form itself could not be shown: the only seeded delivered order is past the 14-day window, so it is reviewed from code only.

## Design specificity verdict

Competent but generic. Strip the logo and Barlow Condensed and this cart, account area and login could belong to any Turkish Shopify-style store: dashed-border empty states, a grey summary card, a dark-pill account nav, a 3×2 grid of counter tiles. What is genuinely authored for this market is the commerce plumbing, not the design: T.C. kimlik no / vergi dairesi / vergi no invoices, a Kurumsal member whose invoice defaults to corporate, a bank-by-bank instalment table with "Vade farksız" rows, Havale/EFT with copyable IBANs, and the Ön Bilgilendirme / Mesafeli Satış modal. Nothing in the cluster connects to what makes Zenweld different (warranty registration after a machine purchase, the dealer network, quotes for corporate buyers): the order confirmation does not mention warranty registration, and the cart offers no route to a quote. The flow is serviceable; it does not feel like a welding-equipment brand's checkout.

## Heuristic scores

| # | Heuristic | Score 0-4 | Key issue | Next point |
|---|---|---|---|---|
| 1 | Visibility of system status | 2 | Add-to-cart, coupon, instalment and order timeline feedback are good, but checkout and register validation give no visible or located feedback; register errors appear off-screen | S1, S3, S12 -> 3 |
| 2 | Match between system and real world | 3 | Turkish invoice and payment conventions are right; small wording slips ("Ödeme Bekleniyor" shown as a completed step, login hint shown to logged-in members) | S26, S22 -> 4 |
| 3 | User control and freedom | 2 | A new customer who registers from the checkout wall is dropped in the account dashboard; cart line removal is one tap with no undo | S4, S13 -> 3 |
| 4 | Consistency and standards | 2 | Four different error presentations, red used for selected/focus/error/valid alike, CTAs and empty-state actions differ per account section, autocomplete present on some forms only | S8, S10, S11, S17 -> 3 |
| 5 | Error prevention | 3 | Numeric input modes, digit filters, card and expiry formatting, stock and coupon blocks are good; register phone is free text, remove has no guard | S10, S13 -> 4 |
| 6 | Recognition rather than recall | 3 | Saved addresses, prefilled invoice and Kurumsal defaults help; account sections have no heading, so on mobile the user must recall where they are | S15, S2 -> 4 |
| 7 | Flexibility and efficiency | 2 | Card autofill and IBAN copy exist; register form has no autocomplete tokens, no password reveal, the checkout wall adds a step | S10, S29, S4 -> 3 |
| 8 | Aesthetic and minimalist design | 3 | Clean surfaces; but mobile account pages lead with a 600 px nav wall, checkout keeps the full mega-nav and six-column footer | S2, S31 -> 4 |
| 9 | Recognise, diagnose, recover from errors | 2 | "Lütfen zorunlu alanları doldurun." names no field, errors arrive one at a time, the message stays after the fix | S1, S12, S3 -> 3 |
| 10 | Help and documentation | 2 | No contextual help where buyers hesitate: why T.C. kimlik no is needed, what Kurumsal membership gives, who to call mid-checkout | S19, S7 -> 3 |

Total **24 / 40 (60 %), Acceptable**: a working flow that needs significant improvement in validation, mobile account layout and flow continuity before buyers are comfortable.

## Cognitive load

Checklist failures (3 of 8, moderate):
- **Single focus: fail.** Checkout carries the full header (7 nav items, search, 3 icons) and the 6-column footer with 14 legal links (`odeme` desktop-03, mobile-04/05).
- **Minimal choices: fail.** The account nav shows 9 items plus Çıkış Yap at every level; on mobile and 820 px they are a full list before any content (`hesabim-siparislerim/mobile-01.png`, `work/A3/tablet-hesabim.png`). The dashboard adds six more equal-weight tiles.
- **Working memory: fail.** On mobile the checkout error appears next to the pay button about 1,800 px below the field it refers to (T.C. kimlik no at y=702, pay button at y=2508 of a 4,175 px page; `work/A3/mobile-odeme-empty-submit.png`). The buyer must remember the message, scroll up and hunt for the field.
- Passes: chunking (three numbered sections), grouping, visual hierarchy within each section, one decision at a time (instalments only appear once a card is typed), progressive disclosure (new-address and invoice-address fields appear on demand).

Decision points with more than four visible options: account nav (10), dashboard tiles (6), instalment table (6 rows; acceptable because it is a scannable table with totals).

## Emotional journey

- **Entry (positive):** "Sepete Ekle" gives an immediate green "Sepete eklendi · Sepete Git →" strip and a header badge (`add-to-cart/*-after-add.png`). Confidence is high.
- **First valley:** "Ödemeye Geç" lands on a login wall, not a login form. A first-time buyer taps "Üye Ol", fills a 9-field form, and lands in "Hesabım" with zero counters and no route back to the purchase (S4). This is the riskiest moment in the funnel and it is where the design lets go of the buyer.
- **Peak:** the instalment table. Monthly amount, total per option, "Vade farksız" chips, the vade farkı line added to the summary and the amount on the button ("₺1.253.999 Öde") make the money decision legible (`work/A3/desktop-odeme-filled-02.png`).
- **Second valley:** pressing Öde with something missing gives one generic red line in the summary, no field highlighted, and on mobile nowhere near the problem (S1). A buyer about to commit a large sum gets a scolding instead of guidance.
- **Reassurance at the moment of payment is thin:** a single 12 px grey lock line under the card fields ("Kart bilgileriniz Zenweld'de saklanmaz…"), nothing next to the button itself about 3D Secure, the 14-day return right, or invoice delivery.
- **End (weak):** the confirmation is a green strip inside the account shell. On mobile it starts at y=715, under the nine-item nav (`work/A3/mobile-odeme-confirmation-01.png`). There is no "what happens next", no e-mail note, no warranty-registration prompt. Under the peak-end rule the last impression is the account menu.

## What is working

1. **Corporate invoicing is handled with care.** The Kurumsal demo member lands on checkout with "Kurumsal" preselected and firma ünvanı, vergi dairesi and vergi no prefilled (`work/A3/desktop-odeme-kurumsal.png`, `odeme/page.tsx:163-170`). T.C. and vergi no fields use `inputMode="numeric"`, strip non-digits and cap length (`odeme/page.tsx:416-420, 433-438`). This is exactly what the purchasing-officer user needs.
2. **The instalment table is the best-designed element in the cluster.** Bank programme detected from the card, a row per option with monthly × count and total, a green "Vade farksız" chip, the selected row tinted, and the summary and button update to the real charged amount (`CardPayment.tsx:123-161`, `OrderSummary.tsx:56-66`).
3. **Inline, local feedback where it exists is good.** The invalid coupon message sits right under the field ("Bu kupon kodu geçerli değil.", `work/A3/desktop-sepet-coupon-invalid.png`). The wrong-password alert is plain and in place (`work/A3/mobile-giris-wrong-password.png`). The forgot-password success copy is honest and does not leak account existence (`work/A3/mobile-sifremi-unuttum-sent.png`).
4. **The order detail is a useful after-sales page.** A dated status timeline, carrier and tracking number with Kopyala, IBANs with copy for unpaid transfers, and the two legal documents re-openable (`work/A3/desktop-order-delivered-01.png`, `siparislerim/[code]/page.tsx:75-118`).

## Findings

### S1 · P1 · Checkout validation names no field and points nowhere
- Dimension: states
- Heuristic: 9 (also 1)
- Where: `/odeme` · `app/(site)/odeme/page.tsx:234-259` (validate), `:535-539` (single Alert in the summary)
- Evidence: `work/A3/desktop-odeme-empty-submit.png`, `work/A3/mobile-odeme-empty-submit.png`; `t.checkout.required` = "Lütfen zorunlu alanları doldurun." (`packages/i18n/src/tr.ts:973`)
- What is wrong: `validate()` returns the first problem only, as one string, shown in one Alert inside the order summary. No input gets an error state (FormRow's `error` prop is never used here), nothing scrolls or focuses, and five of the checks share the same generic text that names no field. Each press of Öde reveals the next problem.
- Why it matters: this is the moment a buyer commits ₺1M+. On mobile the message is ~1,800 px from the field. Users who cannot find the problem abandon or phone the shop.
- Fix: validate all fields on submit, pass a per-field message to each `FormRow error`, give the input a red border plus `aria-invalid`, show a short summary at the top of the first failing section listing the problems as links, and scroll/focus the first invalid field. Validate T.C., vergi no, card number and expiry on blur.
- Suggested command: /impeccable harden
- Flags: none

### S2 · P1 · On phones and tablets every account page starts with a 600 px menu
- Dimension: responsive
- Heuristic: 8 (also 6)
- Where: `/hesabim/**`, and the order confirmation · `components/account/AccountShell.tsx:68-97`
- Evidence: `shots/shop/hesabim-siparislerim/mobile-01.png` (first order at y≈690), `work/A3/mobile-odeme-confirmation-01.png` ("Siparişiniz alındı" at y≈715), `work/A3/tablet-hesabim.png` (full-width 820 px list)
- What is wrong: below `lg` the 240 px sidebar becomes a full-width vertical list of nine links plus Çıkış Yap, rendered above the content on every section, including order detail and the post-payment confirmation. At 820 px the list spans the whole width.
- Why it matters: the mobile usta checking an order or service status sees only the menu on the first screen of every page, and the purchase confirmation is pushed below the fold.
- Fix: below `lg`, collapse the nav into a horizontally scrollable chip/tab bar (or a "Bölüm: Siparişlerim ▾" select) under the page title, and on order detail and confirmation show only a back link. Keep the sidebar from `lg` up.
- Suggested command: /impeccable adapt
- Flags: none

### S3 · P1 · Register errors appear off-screen; submit seems to do nothing
- Dimension: states
- Heuristic: 1 (also 9)
- Where: `/kayit` · `app/(site)/kayit/page.tsx:60-67` (password mismatch, terms), `:144` (Alert at top of form)
- Evidence: `work/A3/desktop-kayit-password-mismatch.png` (button pressed, no message on screen; the Alert is ~700 px above)
- What is wrong: password mismatch and the unticked Kullanım Koşulları checkbox set an Alert rendered above the first field. The user is at the button, so nothing visibly changes. The checkbox gets no error state.
- Why it matters: forgetting the terms box is the most common registration slip, and it happens to every buyer forced to register before paying.
- Fix: render these errors next to their control (under Şifre (Tekrar), under the terms checkbox) and scroll/focus it. If a top summary stays, scroll it into view and move focus to it.
- Suggested command: /impeccable harden
- Flags: none

### S4 · P1 · Registering from checkout abandons the purchase
- Dimension: hierarchy (flow)
- Heuristic: 3
- Where: `/odeme` logged out → `/kayit` · `app/(site)/odeme/page.tsx:123` (`/kayit` without `next`), `app/(site)/kayit/page.tsx:104` (`router.push("/hesabim")`), `app/(site)/giris/page.tsx:98` (login page's "Üye Ol" also drops `next`)
- Evidence: `shots/shop/odeme-logged-out/desktop-01.png`, code above
- What is wrong: "Giriş Yap" on the wall carries `?next=/odeme` but "Üye Ol" does not, and registration always lands on the account dashboard. A first-time buyer ends up on "Hesabım" with zero counters and must find the cart icon again.
- Why it matters: every first online purchase goes through registration (members-only checkout). This is the highest-value drop-off point in the store.
- Fix: pass `next` through both "Üye Ol" links and honour it after registration (same `siteInternal` guard as login). Better: from "Ödemeye Geç", go straight to `/giris?next=/odeme` with a visible "Hesabınız yok mu? Üye olun, sepetiniz korunur" option, skipping the wall.
- Suggested command: /impeccable onboard
- Flags: none

### S5 · P1 · Legal document modal does not take or keep keyboard focus
- Dimension: accessibility
- Heuristic: 4
- Where: `/odeme` and order detail · `packages/ui/src/components/Modal.tsx:22-66`
- Evidence: `work/A3/desktop-odeme-modal.png`; script output: after opening, focus stays on the "Ön Bilgilendirme Formu" link behind the overlay, and three Tabs land on "Siparişi Tamamla" behind the dialog
- What is wrong: no initial focus into the dialog, no focus trap, no focus return, and the dialog has no `aria-labelledby` pointing at its title. Escape does work.
- Why it matters: keyboard and screen-reader users cannot read the contract they are asked to accept, and can trigger payment while the modal covers the screen (WCAG 2.4.3).
- Fix: on open, focus the close button or dialog container; trap Tab within it; restore focus to the opener on close; label the dialog with the title id. Consider native `<dialog>` with `showModal()`, which handles most of this.
- Suggested command: /impeccable harden
- Flags: systemic (shared Modal used site-wide)

### S6 · P1 · Quantity field has no visible focus
- Dimension: accessibility
- Heuristic: 4
- Where: `/sepet`, product page, product cards · `components/product/QuantityStepper.tsx:54` (`focus:outline-none`, no replacement)
- Evidence: `work/A3/desktop-sepet-qty-focus.png` (input focused after ArrowUp; no indicator)
- What is wrong: the number input removes its outline and adds no ring, so a keyboard user cannot see they are in it (WCAG 2.4.7).
- Fix: add `focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-zw-ink` (or the `zw-focus` utility) to the input, and `zw-focus` to the − / + buttons so they match the site's focus style.
- Suggested command: /impeccable polish
- Flags: systemic (stepper is shared)

### S7 · P2 · Mobile checkout hides the total and the pay button three screens down
- Dimension: layout
- Heuristic: 6
- Where: `/odeme` at 390 px · `app/(site)/odeme/page.tsx:354, 500` (summary stacks after all steps)
- Evidence: `shots/shop/odeme/mobile-01..03.png`; measured page height 4,175 px, pay button at y=2,508
- What is wrong: on mobile the order summary (items, total, consent, Öde) comes after the three steps and the note field. Nothing at the top says what is being bought or for how much, and there is no persistent total.
- Why it matters: the one-handed phone buyer scrolls through card fields without seeing the amount, and the consent box and button are far below the fields they relate to.
- Fix: below `lg`, add a collapsed summary bar at the top ("1 ürün · ₺1.199.999 ▾" expanding to lines) and a sticky bottom bar with the live total and the Öde button that scrolls to consent if unticked. Keep the full summary where it is.
- Suggested command: /impeccable adapt
- Flags: none

### S8 · P2 · Four different error patterns in one cluster
- Dimension: consistency
- Heuristic: 4
- Where: `/giris`, `/kayit` (native browser bubbles via `required`), `/kayit` and `/giris` server errors (Alert above form), `/odeme` (Alert above the button in the aside), cart coupon (inline red text) · `giris/page.tsx:59-79`, `kayit/page.tsx:144-233`, `odeme/page.tsx:535`, `CouponField.tsx:95`
- Evidence: `work/A3/desktop-giris-empty-submit.png` (native bubble, English in this browser), `work/A3/mobile-giris-wrong-password.png`, `work/A3/desktop-odeme-empty-submit.png`, `work/A3/desktop-sepet-coupon-invalid.png`
- What is wrong: required/format errors come from the browser (wording and language depend on the browser, one at a time, vanish on scroll); logic errors use an Alert in a different place per page; only the coupon uses the inline pattern that FormRow already supports.
- Why it matters: users cannot learn where to look; the native bubble does not follow the site's voice and is not shown in Turkish on a non-Turkish-locale browser.
- Fix: use `noValidate` on site forms and one pattern everywhere: inline message under the field via `FormRow error` + red input border, plus an optional summary at the top that is scrolled into view.
- Suggested command: /impeccable harden
- Flags: systemic

### S9 · P2 · Invalid fields scroll under the sticky header
- Dimension: responsive
- Heuristic: 1
- Where: `/kayit` (and every form relying on native validation) · no `scroll-padding-top` in `packages/ui/src/theme.css` or `src/app/globals.css`
- Evidence: `work/A3/mobile-kayit-empty-submit.png` (the "Ad" field is hidden under the 72 px header; the bubble overlaps the logo)
- What is wrong: when the browser scrolls to the first invalid field it aligns it to the top of the viewport, behind the sticky header.
- Fix: `html { scroll-padding-top: 88px }` (header height plus a gap); the same fixes anchor links and any scroll-to-error added for S1/S3.
- Suggested command: /impeccable polish
- Flags: systemic

### S10 · P2 · Registration form has no autofill hints; phone opens the text keyboard
- Dimension: accessibility
- Heuristic: 7
- Where: `/kayit` · `app/(site)/kayit/page.tsx:147-234`
- Evidence: script output: every register input has empty `autocomplete` and `inputMode`; Telefon is `type="text"`; Vergi No has no numeric mode. Login (`giris/page.tsx:66,77`) and card fields (`CardPayment.tsx:62-98`) do set them.
- What is wrong: no `given-name`, `family-name`, `email`, `tel`, `address-level2`, `organization`, `new-password`; phone is not `type="tel"`.
- Why it matters: on a phone the buyer types everything by hand, with a letter keyboard for the phone number, just before paying. Password managers will not offer to generate or save the new password.
- Fix: add the tokens above, `type="tel"` + `inputMode="tel"` for Telefon, `inputMode="numeric"` + `maxLength={10}` for Vergi No.
- Suggested command: /impeccable harden
- Flags: none

### S11 · P2 · Brand red means "selected", "focused", "error" and "done" at once
- Dimension: colour
- Heuristic: 4
- Where: checkout choice tiles (`odeme/page.tsx:587-589`), register type tiles (`kayit/page.tsx:119-123`), input focus (`Field.tsx:23`), danger Alert (`Misc.tsx:74`), timeline completed steps (`OrderParts.tsx:68-78`), required stars, legal links
- Evidence: `work/A3/desktop-odeme-tab-06.png` and `work/A3/desktop-odeme-stale-error.png` (focused T.C. input with red ring next to red "selected" tiles and a red-tinted error box), `shots/shop/order-detail/desktop-01.png`
- What is wrong: a selected address tile (red border, red-50 fill) looks the same as an error box (red border, red-50 fill); a focused field looks like an invalid one. Red stops carrying meaning.
- Why it matters: in a form that already has weak error signalling (S1), buyers cannot tell an error from a selection at a glance.
- Fix: reserve red for errors and the single primary action. Use ink (zw-ink border, white or grey-50 fill, check icon) for selected tiles, a neutral dark ring for input focus, and ink or green for completed timeline steps.
- Suggested command: /impeccable colorize
- Flags: systemic

### S12 · P2 · Checkout error message stays after the problem is fixed
- Dimension: states
- Heuristic: 9
- Where: `/odeme` · `app/(site)/odeme/page.tsx:102, 303-306` (error cleared only on submit or consent change, `:521`)
- Evidence: `work/A3/desktop-odeme-stale-error.png` (a valid T.C. number has been typed; the summary still says "Geçerli bir T.C. kimlik numarası girin.", and the focused field's red ring looks like an error state too)
- What is wrong: the error persists while the user corrects the field, so it reads as if the correction failed.
- Fix: clear a field's error on change (per-field errors from S1 make this natural); re-validate that field on blur.
- Suggested command: /impeccable harden
- Flags: none

### S13 · P2 · Removing a cart line is instant and irreversible
- Dimension: states
- Heuristic: 3
- Where: `/sepet` · `app/(site)/sepet/page.tsx:100-108`
- Evidence: `work/A3/mobile-sepet-after-remove.png` (one tap → "Sepetiniz boş")
- What is wrong: the trash icon sits 8 px from the "+" button and removes the line with no confirmation and no undo, while address delete in the same account does confirm (`hesabim/adreslerim/page.tsx:91`).
- Why it matters: a mis-tap on a phone empties a cart holding a configured machine; the user has to find the product and options again.
- Fix: after removal keep a row "ForceMIG 200 sepetten çıkarıldı · Geri al" for ~8 seconds (no modal needed).
- Suggested command: /impeccable harden
- Flags: none

### S14 · P2 · Cart controls are below comfortable touch size
- Dimension: responsive
- Heuristic: 5
- Where: `/sepet` at 360/390 px · `QuantityStepper.tsx:25,32`, `sepet/page.tsx:105`
- Evidence: measured at 360 px: Azalt 40×38, Artır 40×38, Kaldır 34×34 (`work/A3/small-sepet.png`)
- What is wrong: stepper buttons and the remove icon are under 44×44 and adjacent to each other.
- Fix: use the `lg` stepper height (h-11 minimum) in the cart on small screens and give the remove control a 44×44 hit area, separated from the stepper (or move it to a text link under the title, "Kaldır").
- Suggested command: /impeccable adapt
- Flags: none

### S15 · P2 · Account sections have no heading of their own
- Dimension: hierarchy
- Heuristic: 6
- Where: all `/hesabim/*` · `AccountShell.tsx:60-66` (h1 is always "Hesabım"); section pages render content directly
- Evidence: `shots/shop/hesabim-siparislerim/desktop-01.png`, `hesabim-profil/desktop-01.png` (Profil starts with bare fields while "Şifre Değiştir" further down has a heading)
- What is wrong: the only indication of the current section is the dark pill in the nav. Profil's first block is unlabeled.
- Why it matters: once scrolled (and on mobile, where the nav is above, S2) the user loses their place; screen-reader users get the same h1 on every page.
- Fix: give each section an h2 with the section name and, where it applies, its primary action on the same line ("Siparişlerim", "Servis Taleplerim · Yeni Talep"). Add "Kişisel Bilgiler" above the profile fields. Mark the active nav link `aria-current="page"`.
- Suggested command: /impeccable layout
- Flags: none

### S16 · P2 · The account dashboard is six counters and nothing to do
- Dimension: hierarchy
- Heuristic: 8
- Where: `/hesabim` · `app/(site)/hesabim/page.tsx:25-47`
- Evidence: `shots/shop/hesabim/desktop-01.png` (0, 2, 0, 1, 5, 2)
- What is wrong: equal-weight tiles with a big number and a label repeat the nav. The member's open items ("SIP-2026-00003 Hazırlanıyor", "SRV-2026-0034 Servise atandı", a message awaiting reply, an unpaid transfer) are not surfaced.
- Why it matters: owners come to check status; they have to open each section to find it.
- Fix: replace the tiles with "Devam eden işler": the latest order with its status and timeline step, open service requests with status, unread replies, unpaid transfers with due date; then quick actions (Garanti Kaydı, Servis Talebi). Keep counts as small labels in the nav.
- Suggested command: /impeccable distill
- Flags: none

### S17 · P2 · Empty states and page actions differ section by section
- Dimension: consistency
- Heuristic: 4
- Where: `hesabim/tekliflerim/page.tsx:35`, `hesabim/favorilerim/page.tsx:18` (no action); `hesabim/servis-taleplerim/page.tsx` (action only when empty); `garantilerim`, `adreslerim` (top-right primary button always)
- Evidence: `shots/shop/hesabim-tekliflerim/desktop-01.png`, `hesabim-favorilerim/desktop-01.png`, `hesabim-servis-taleplerim/desktop-01.png`, `hesabim-garantilerim/desktop-01.png`
- What is wrong: "Henüz teklif talebiniz yok." and "Henüz favori ürününüz yok." are dead ends; a member with five service requests has no "Yeni servis talebi" button, while Garantilerim and Adreslerim do.
- Fix: one rule: every section has its create action top-right (when one exists) and every empty state has one sentence plus a button (Teklif Al, Ürünlere göz atın, Servis talebi oluştur).
- Suggested command: /impeccable onboard
- Flags: the Tekliflerim empty-state link to Teklif Al does not conflict with K-26 (which covers product pages and the mobile menu), but confirm with the owner

### S18 · P2 · Order confirmation is a strip inside the account page, with no next steps
- Dimension: hierarchy
- Heuristic: 1
- Where: `/hesabim/siparislerim/[code]?yeni=1` · `app/(site)/hesabim/siparislerim/[code]/page.tsx:55-65`
- Evidence: `work/A3/desktop-odeme-confirmation-01.png`, `work/A3/mobile-odeme-confirmation-01.png`
- What is wrong: after paying, the buyer gets a green banner under "← Siparişlerime dön", framed by the account shell. No order total in the banner, no word about a confirmation e-mail or e-invoice, no prompt to register the machine's warranty when it arrives (the 12-month extension is a Zenweld differentiator, K-139), no "Alışverişe devam et".
- Why it matters: this is the "end" of the purchase; it is where trust is confirmed and the after-sales relationship starts.
- Fix: a dedicated confirmation layout (no account nav): large "Siparişiniz alındı", order number and total, payment summary, what happens next in three dated steps, "Makineniz teslim edilince garanti kaydı yaparak süreyi 12 ay uzatın" with a link, and two actions (Sipariş detayı, Alışverişe devam et).
- Suggested command: /impeccable delight
- Flags: none

### S19 · P2 · "Bireysel" versus "Kurumsal" is not explained at registration
- Dimension: copy
- Heuristic: 10
- Where: `/kayit` · `app/(site)/kayit/page.tsx:113-141`
- Evidence: `shots/shop/kayit/desktop-01.png`, `work/A3/desktop-kayit-kurumsal.png`
- What is wrong: two large tiles carry only an icon and a word. Nothing says what Kurumsal gives (invoices in the company name, quotes, deferred-payment requests per K-25/K-03). The dealer-application link sits between the choice and the form, competing with it.
- Why it matters: a sole-trader usta does not know which to pick; a purchasing officer is not told the benefit that would make them register.
- Fix: add one line under each tile ("Faturalar adınıza kesilir" / "Faturalar firma adına; teklif ve vadeli ödeme talebi"). Move the Bayilik Başvurusu line below the submit button with the other secondary links. Add `aria-pressed` to the tiles.
- Suggested command: /impeccable clarify
- Flags: none

### S20 · P2 · Corporate buyers get no route to a quote from the cart or checkout
- Dimension: hierarchy
- Heuristic: 7
- Where: `/sepet`, `/odeme` · `sepet/page.tsx:116-139`, `odeme/page.tsx:459-497`
- Evidence: `shots/shop/sepet-logged-in/desktop-01.png`, `work/A3/desktop-odeme-kurumsal.png`
- What is wrong: PRODUCT.md says corporate buyers use Teklif Al for cheque or deferred payment (K-25, K-03). The cart and checkout offer only card or transfer, with no "Bu sepet için teklif isteyin" for a Kurumsal member.
- Why it matters: a purchasing officer who cannot pay by card or transfer reaches a dead end at the last step.
- Fix: for Kurumsal members, a secondary link under the summary: "Çek veya vadeli ödeme mi istiyorsunuz? Bu sepet için teklif isteyin" that pre-fills Teklif Al with the cart lines.
- Suggested command: /impeccable shape
- Flags: conflicts with K-26? K-26 bans Teklif Al on product pages and in the mobile menu, not in the cart; ask the owner

### S21 · P2 · Little reassurance at the moment of payment
- Dimension: hierarchy
- Heuristic: 10
- Where: `/odeme` · `CardPayment.tsx:174-177`, summary aside `odeme/page.tsx:514-547`
- Evidence: `work/A3/desktop-odeme-filled-02.png`
- What is wrong: the only trust cue is a 12 px grey lock line inside the card section. Next to the Öde button there is nothing about 3D Secure, the 14-day return right, invoice delivery or a phone number, although the brand's trust strip already has those facts.
- Fix: under the button, a compact three-item row in 12–13 px ink: "3D Secure ile güvenli ödeme · 14 gün cayma hakkı · Destek: 0212 549 61 86". Keep it plain, no badges.
- Suggested command: /impeccable clarify
- Flags: none

### S22 · P3 · Logged-in cart still says login will be required
- Dimension: copy
- Heuristic: 2
- Where: `/sepet` · `app/(site)/sepet/page.tsx:132`
- Evidence: `shots/shop/sepet-logged-in/desktop-01.png`; script: the hint renders for a logged-in member
- Fix: render "Ödeme adımında üye girişi istenir." only when `!user`.
- Suggested command: /impeccable clarify
- Flags: none

### S23 · P3 · Card titles on the order page are 12 px condensed capitals
- Dimension: typography
- Heuristic: 8
- Where: order detail and return box · `siparislerim/[code]/page.tsx:216`, `ReturnRequestBox.tsx:75`; the global `h3 { font-family: var(--font-display) }` (`packages/ui/src/theme.css:65`) turns `text-xs uppercase` into 12 px Barlow Condensed
- Evidence: `shots/shop/order-detail/desktop-01.png`, `mobile-02.png` ("SİPARİŞ DURUMU", "ÜRÜNLER", "ÖDEME")
- What is wrong: condensed display type at 12 px in grey is the least legible combination; the dotted İ is cramped.
- Fix: these are labels, not headings: use Inter 12–13 px semibold with tracking (the Field label style), or raise them to a real 16–18 px display heading.
- Suggested command: /impeccable typeset
- Flags: systemic

### S24 · P3 · "Taksit Seçenekleri" heading breaks the heading pattern
- Dimension: typography
- Heuristic: 4
- Where: `CardPayment.tsx:108`
- Evidence: `shots/shop/odeme/desktop-02.png`
- What is wrong: a mixed-case 14 px Barlow h3 sits between uppercase Inter field labels and uppercase Barlow section titles; it reads as a third, accidental style.
- Fix: style it as a field label (Field `labelClass`) since it labels the radio group, and make the group a `fieldset`/`legend`.
- Suggested command: /impeccable typeset
- Flags: none

### S25 · P3 · Order cards in the list have no visible "open" affordance
- Dimension: states
- Heuristic: 6
- Where: `/hesabim/siparislerim` · `siparislerim/page.tsx:38-71`; `t.orders.viewDetails` ("Detayları Gör") exists but is unused
- Evidence: `shots/shop/hesabim-siparislerim/desktop-01.png`
- Fix: add "Detayları Gör →" at the bottom-left of each card (the empty span at `:65`), or a chevron on the right.
- Suggested command: /impeccable polish
- Flags: none

### S26 · P3 · Timeline shows "Ödeme Bekleniyor" as a completed step
- Dimension: copy
- Heuristic: 2
- Where: order detail for transfer orders · `OrderParts.tsx:31-36, 85`
- Evidence: `shots/shop/order-detail/desktop-01.png` (red check under "Ödeme Bekleniyor")
- Fix: label the step by its completed form once passed ("Ödeme Alındı") and keep "Ödeme Bekleniyor" only while current.
- Suggested command: /impeccable clarify
- Flags: none

### S27 · P3 · Valid warranty end date is shown in red
- Dimension: colour
- Heuristic: 4
- Where: `/hesabim/garantilerim` · `app/(site)/hesabim/garantilerim/page.tsx:77`
- Evidence: `shots/shop/hesabim-garantilerim/desktop-01.png` ("20.04.2029" in red)
- Fix: ink or green for a valid warranty; red only when it is about to expire or has expired.
- Suggested command: /impeccable colorize
- Flags: none

### S28 · P3 · Status badge colours follow no common logic
- Dimension: consistency
- Heuristic: 4
- Where: `OrderParts.tsx:9-15`, service and message badges (`components/service/CustomerRequest.tsx`)
- Evidence: `shots/shop/hesabim-servis-taleplerim/desktop-01.png` ("SERVİSE ATANDI" amber, "SERVİS ÜSTLENDİ" solid black, "İŞLEMDE" grey), `hesabim-siparislerim/desktop-01.png` ("HAZIRLANIYOR" grey)
- Fix: one scale across orders, services, returns and messages: amber = waiting for you, grey outline = in progress with us, green = done, red = rejected/cancelled. No solid black badge for a normal state.
- Suggested command: /impeccable colorize
- Flags: none

### S29 · P3 · No password reveal on any password field
- Dimension: states
- Heuristic: 7
- Where: `/giris`, `/kayit`, `/sifre-sifirla`, `/hesabim/profil`
- Evidence: `shots/shop/giris/mobile-01.png`, `kayit/mobile-02.png`
- Fix: a "Göster" toggle button inside the field (44 px hit area, `aria-pressed`); then the "Şifre (Tekrar)" field on register can be dropped.
- Suggested command: /impeccable harden
- Flags: none

### S30 · P3 · Empty cart is a dead end with no title
- Dimension: layout
- Heuristic: 3
- Where: `/sepet` empty · `sepet/page.tsx:22-36`
- Evidence: `shots/shop/sepet-empty/desktop-01.png`
- What is wrong: no "Sepetim" heading, and "Alışverişe Devam Et" goes to the home page rather than the catalog; no recently viewed or favourites.
- Fix: keep the page title, send the button to `/ekipmanlar` (or the last category viewed), and for members show favourites if any.
- Suggested command: /impeccable onboard
- Flags: none

### S31 · P3 · Checkout keeps the full site chrome
- Dimension: hierarchy
- Heuristic: 8
- Where: `/odeme` · `app/(site)/odeme/layout.tsx` (inherits site header and footer)
- Evidence: `shots/shop/odeme/desktop-01.png`, `desktop-03.png`, `mobile-04.png`
- What is wrong: mega-nav, search and a 6-column footer with 14 legal links surround the payment form.
- Fix: a reduced checkout header (logo, "Güvenli ödeme" label, phone number, back to cart) and a one-line footer with the legal links that matter here.
- Suggested command: /impeccable distill
- Flags: none

### S32 · P3 · The 3D Secure wait is shown only on the button
- Dimension: states
- Heuristic: 1
- Where: `/odeme` · `odeme/page.tsx:334-336, 541-547`
- Evidence: `work/A3/desktop-odeme-processing.png`
- What is wrong: during processing the button turns pale with "3D Secure doğrulanıyor…", but all fields stay editable and nothing else signals that payment is under way.
- Fix: disable the form (fieldset `disabled`) and show a centred overlay or inline panel "Bankanızın onay sayfası açılıyor, bu pencereyi kapatmayın" with a spinner; this is also what the real 3DS redirect will need.
- Suggested command: /impeccable harden
- Flags: none

### S33 · P3 · Return window silently disappears on delivered orders
- Dimension: states
- Heuristic: 1
- Where: order detail · `components/shop/ReturnRequestBox.tsx:51`
- Evidence: `work/A3/desktop-order-delivered-01.png` / `-02.png` (delivered 25.09.2026, no return section at all)
- What is wrong: once the 14-day window has passed the box returns `null`, so the buyer cannot tell whether returns are possible or how to get help.
- Fix: show one line: "İade süresi 09.10.2026'da doldu. Sorun yaşıyorsanız servis talebi oluşturun." with a link. (The return form itself was reviewed in code only: it uses quantity selects and a reason select, has a ghost "Vazgeç" and an Alert for errors; it looks consistent with the rest.)
- Suggested command: /impeccable clarify
- Flags: partly unverified (form not rendered)

## Persona red flags

**Casey, distracted mobile usta (e-commerce primary persona).** Taps "Ödemeye Geç", meets a wall, registers, lands in Hesabım (S4). Back at checkout, types a phone number on a letter keyboard (S10), scrolls three screens to see the total (S7), presses Öde and gets "Lütfen zorunlu alanları doldurun." with nothing highlighted (S1). Stepper and trash icons are 34–40 px and adjacent; one mis-tap empties the cart with no undo (S13, S14). Confirmation is below a nine-link menu (S2).

**Riley, stress tester.** Fixes the T.C. number and the old error stays on screen (S12). Unticks terms and presses Hesap Oluştur: nothing visible happens (S3). Opens the contract modal and tabs straight past it to "Siparişi Tamamla" (S5). Logged in, the cart still says login will be needed (S22). Looks for the return option on a delivered order and finds no explanation (S33).

**Jordan, first-timer.** Cannot tell whether a one-man workshop is "Bireysel" or "Kurumsal" (S19). Does not know why a T.C. kimlik no is needed for a machine (no hint). Sees a red-bordered address tile and wonders whether it is an error (S11). Native validation bubbles appear in the browser's language, not the site's (S8).

**Sam, keyboard and screen reader.** Quantity input shows no focus (S6); modal does not take focus (S5); every account page has the same h1 and no `aria-current` (S15); errors are not tied to fields (`aria-invalid` and `aria-describedby` absent, S1).

**Project persona: Elif, purchasing officer at a fabrication company (Kurumsal).** Checkout is good for her: corporate invoice preselected and prefilled. But if her company pays by cheque or on terms she has no route from the cart (S20); the dashboard does not show her open orders or unpaid transfers at a glance (S16).

**Project persona: Hasan, owner of a delivered machine.** Opens Hesabım to check his service request: on a phone the first screen is the menu (S2); badge colours do not tell him whether the next move is his (S28); his valid warranty end date is shown in alarm red (S27).

## Minor observations

- The consent sentence wraps so that "'ni okudum ve kabul ediyorum." starts a new line with the apostrophe (`shots/shop/odeme/desktop-01.png`); rephrase to "… okudum, kabul ediyorum: Ön Bilgilendirme Formu, Mesafeli Satış Sözleşmesi".
- "Kargonuz ücretsiz!" uses an exclamation mark against the brand voice (`tr.ts:892`); "Kargo ücretsiz" is enough.
- Cart lines show a bare SAP code ("ZW30100000074") with no label; "Ürün kodu:" or dropping it on mobile would help.
- "Sipariş notu" sits between the card fields and the summary; it belongs under the delivery address.
- New-address form at checkout leaves Ad Soyad and Telefon empty although the member's are known (`work/A3/desktop-odeme-new-address.png`); İl and İlçe are free text, not selects.
- Vergi dairesi and vergi no are optional at Kurumsal registration (`kayit/page.tsx:173-184`) but required at checkout; ask for them once and say so.
- Choice tiles, checkboxes and the − / + buttons use the browser's default focus ring, not the site's `zw-focus` style; inputs use a red ring. Unify.
- At 1440 px the header shows only a person icon when logged in, while at 820 px it shows "Ahmet" (`work/A3/tablet-hesabim.png` versus `shots/shop/hesabim/desktop-01.png`); desktop gives no sign of being logged in.
- Profile: the "Hesabımı Sil" button uses the same neutral outline as "Şifre Değiştir"; the `danger` Button variant exists for this.
- `sifremi-unuttum` has no lead sentence while `giris` and `kayit` do; one line ("Kayıtlı e-postanızı yazın, size bir bağlantı gönderelim.") would match.
- Dashboard tiles are ordered differently from the nav (Profil and Adresler missing, order shifted).
- Motion is minimal and appropriate here: colour transitions only, no keyframes in this cluster; the 1.5 s simulated 3DS delay is the only timed state (S32).

## Questions to consider

- Must checkout be members-only? If so, could "Ödemeye Geç" open login and registration as one step that keeps the cart in view, instead of a wall?
- Should the order confirmation become the moment Zenweld starts after-sales (warranty registration reminder, user manual, nearest service), rather than an account page?
- Is a single long checkout page right for phones, or would three collapsible steps with a persistent total serve the one-handed buyer better?
- For a ₺1M machine, is the cart the right place to show nearby stocked dealers ("Bu ürünü yakınınızda görmek ister misiniz?"), echoing the product page's differentiator?
- Should account sections show only what the member actually uses (hide Teklif for Bireysel with no quotes, show Teklif first for Kurumsal)?

## Top five

1. **S1** Per-field checkout validation with scroll-to-first-error: removes the biggest abandonment risk at the moment of payment.
2. **S4** Keep `next` through registration: every first-time buyer currently loses the purchase flow.
3. **S2** Collapse the account nav on mobile and tablet: puts content, order status and the purchase confirmation on the first screen.
4. **S3** Show register errors next to the control: stops "nothing happens" on the most common slip (unticked terms).
5. **S7** Mobile summary bar and sticky total/Öde: the phone buyer always sees what they pay and can act without scrolling three screens.

## Deterministic scan (Assessment B)

Impeccable's bundled detector (engine 0.1.34, 62 rules) scanned the public TSX sources (19 targets, with and without the design system) and 28 rendered pages at 1440 and 390 px through a DevTools port with the welcome overlay and cookie banner dismissed, plus the home page on a first visit. The rendered pages for this area: /sepet, /odeme, /giris, /kayit, /hesabim. The live browser overlay step was skipped because no human-visible browser was attached. The summary below covers the whole public site; counts are page-by-viewport instances.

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
| S1 | P1 | 9 (also 1) | `/odeme` · `app/(site)/odeme/page.tsx:234-259` (validate), `:535-539` (single Alert in the summary) | Checkout validation names no field and points nowhere | validate all fields on submit, pass a per-field message to each `FormRow error`, give the input a red border plus `aria-invalid`, show a short summary at the top of the first failing section listing the problems as links, and scroll/focus the first invalid field. Validate T.C., vergi no, card number and expiry on blur. |
| S2 | P1 | 8 (also 6) | `/hesabim/**`, and the order confirmation · `components/account/AccountShell.tsx:68-97` | On phones and tablets every account page starts with a 600 px menu | below `lg`, collapse the nav into a horizontally scrollable chip/tab bar (or a "Bölüm: Siparişlerim ▾" select) under the page title, and on order detail and confirmation show only a back link. Keep the sidebar from `lg` up. |
| S3 | P1 | 1 (also 9) | `/kayit` · `app/(site)/kayit/page.tsx:60-67` (password mismatch, terms), `:144` (Alert at top of form) | Register errors appear off-screen; submit seems to do nothing | render these errors next to their control (under Şifre (Tekrar), under the terms checkbox) and scroll/focus it. If a top summary stays, scroll it into view and move focus to it. |
| S4 | P1 | 3 | `/odeme` logged out → `/kayit` · `app/(site)/odeme/page.tsx:123` (`/kayit` without `next`), `app/(site)/kayit/page.tsx:104` (`router.push("/hesabim")`), `app/(site)/giris/page.tsx:98` (login page's "Üye Ol" also drops `next`) | Registering from checkout abandons the purchase | pass `next` through both "Üye Ol" links and honour it after registration (same `siteInternal` guard as login). Better: from "Ödemeye Geç", go straight to `/giris?next=/odeme` with a visible "Hesabınız yok mu? Üye olun, sepetiniz korunur" option, skipping the wall. |
| S5 | P1 | 4 | `/odeme` and order detail · `packages/ui/src/components/Modal.tsx:22-66` | Legal document modal does not take or keep keyboard focus | on open, focus the close button or dialog container; trap Tab within it; restore focus to the opener on close; label the dialog with the title id. Consider native `<dialog>` with `showModal()`, which handles most of this. |
| S6 | P1 | 4 | `/sepet`, product page, product cards · `components/product/QuantityStepper.tsx:54` (`focus:outline-none`, no replacement) | Quantity field has no visible focus | add `focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-zw-ink` (or the `zw-focus` utility) to the input, and `zw-focus` to the − / + buttons so they match the site's focus style. |
| S7 | P2 | 6 | `/odeme` at 390 px · `app/(site)/odeme/page.tsx:354, 500` (summary stacks after all steps) | Mobile checkout hides the total and the pay button three screens down | below `lg`, add a collapsed summary bar at the top ("1 ürün · ₺1.199.999 ▾" expanding to lines) and a sticky bottom bar with the live total and the Öde button that scrolls to consent if unticked. Keep the full summary where it is. |
| S8 | P2 | 4 | `/giris`, `/kayit` (native browser bubbles via `required`), `/kayit` and `/giris` server errors (Alert above form), `/odeme` (Alert above the button in the aside), cart coupon (inline red text) · `giris/page.tsx:59-79`, `kayit/page.tsx:144-233`, `odeme/page.tsx:535`, `CouponField.tsx:95` | Four different error patterns in one cluster | use `noValidate` on site forms and one pattern everywhere: inline message under the field via `FormRow error` + red input border, plus an optional summary at the top that is scrolled into view. |
| S9 | P2 | 1 | `/kayit` (and every form relying on native validation) · no `scroll-padding-top` in `packages/ui/src/theme.css` or `src/app/globals.css` | Invalid fields scroll under the sticky header | `html { scroll-padding-top: 88px }` (header height plus a gap); the same fixes anchor links and any scroll-to-error added for S1/S3. |
| S10 | P2 | 7 | `/kayit` · `app/(site)/kayit/page.tsx:147-234` | Registration form has no autofill hints; phone opens the text keyboard | add the tokens above, `type="tel"` + `inputMode="tel"` for Telefon, `inputMode="numeric"` + `maxLength={10}` for Vergi No. |
| S11 | P2 | 4 | checkout choice tiles (`odeme/page.tsx:587-589`), register type tiles (`kayit/page.tsx:119-123`), input focus (`Field.tsx:23`), danger Alert (`Misc.tsx:74`), timeline completed steps (`OrderParts.tsx:68-78`), required stars, legal links | Brand red means "selected", "focused", "error" and "done" at once | reserve red for errors and the single primary action. Use ink (zw-ink border, white or grey-50 fill, check icon) for selected tiles, a neutral dark ring for input focus, and ink or green for completed timeline steps. |
| S12 | P2 | 9 | `/odeme` · `app/(site)/odeme/page.tsx:102, 303-306` (error cleared only on submit or consent change, `:521`) | Checkout error message stays after the problem is fixed | clear a field's error on change (per-field errors from S1 make this natural); re-validate that field on blur. |
| S13 | P2 | 3 | `/sepet` · `app/(site)/sepet/page.tsx:100-108` | Removing a cart line is instant and irreversible | after removal keep a row "ForceMIG 200 sepetten çıkarıldı · Geri al" for ~8 seconds (no modal needed). |
| S14 | P2 | 5 | `/sepet` at 360/390 px · `QuantityStepper.tsx:25,32`, `sepet/page.tsx:105` | Cart controls are below comfortable touch size | use the `lg` stepper height (h-11 minimum) in the cart on small screens and give the remove control a 44×44 hit area, separated from the stepper (or move it to a text link under the title, "Kaldır"). |
| S15 | P2 | 6 | all `/hesabim/*` · `AccountShell.tsx:60-66` (h1 is always "Hesabım"); section pages render content directly | Account sections have no heading of their own | give each section an h2 with the section name and, where it applies, its primary action on the same line ("Siparişlerim", "Servis Taleplerim · Yeni Talep"). Add "Kişisel Bilgiler" above the profile fields. Mark the active nav link `aria-current="page"`. |
| S16 | P2 | 8 | `/hesabim` · `app/(site)/hesabim/page.tsx:25-47` | The account dashboard is six counters and nothing to do | replace the tiles with "Devam eden işler": the latest order with its status and timeline step, open service requests with status, unread replies, unpaid transfers with due date; then quick actions (Garanti Kaydı, Servis Talebi). Keep counts as small labels in the nav. |
| S17 | P2 | 4 | `hesabim/tekliflerim/page.tsx:35`, `hesabim/favorilerim/page.tsx:18` (no action); `hesabim/servis-taleplerim/page.tsx` (action only when empty); `garantilerim`, `adreslerim` (top-right primary button always) | Empty states and page actions differ section by section | one rule: every section has its create action top-right (when one exists) and every empty state has one sentence plus a button (Teklif Al, Ürünlere göz atın, Servis talebi oluştur). |
| S18 | P2 | 1 | `/hesabim/siparislerim/[code]?yeni=1` · `app/(site)/hesabim/siparislerim/[code]/page.tsx:55-65` | Order confirmation is a strip inside the account page, with no next steps | a dedicated confirmation layout (no account nav): large "Siparişiniz alındı", order number and total, payment summary, what happens next in three dated steps, "Makineniz teslim edilince garanti kaydı yaparak süreyi 12 ay uzatın" with a link, and two actions (Sipariş detayı, Alışverişe devam et). |
| S19 | P2 | 10 | `/kayit` · `app/(site)/kayit/page.tsx:113-141` | "Bireysel" versus "Kurumsal" is not explained at registration | add one line under each tile ("Faturalar adınıza kesilir" / "Faturalar firma adına; teklif ve vadeli ödeme talebi"). Move the Bayilik Başvurusu line below the submit button with the other secondary links. Add `aria-pressed` to the tiles. |
| S20 | P2 | 7 | `/sepet`, `/odeme` · `sepet/page.tsx:116-139`, `odeme/page.tsx:459-497` | Corporate buyers get no route to a quote from the cart or checkout | for Kurumsal members, a secondary link under the summary: "Çek veya vadeli ödeme mi istiyorsunuz? Bu sepet için teklif isteyin" that pre-fills Teklif Al with the cart lines. |
| S21 | P2 | 10 | `/odeme` · `CardPayment.tsx:174-177`, summary aside `odeme/page.tsx:514-547` | Little reassurance at the moment of payment | under the button, a compact three-item row in 12–13 px ink: "3D Secure ile güvenli ödeme · 14 gün cayma hakkı · Destek: 0212 549 61 86". Keep it plain, no badges. |
| S22 | P3 | 2 | `/sepet` · `app/(site)/sepet/page.tsx:132` | Logged-in cart still says login will be required | render "Ödeme adımında üye girişi istenir." only when `!user`. |
| S23 | P3 | 8 | order detail and return box · `siparislerim/[code]/page.tsx:216`, `ReturnRequestBox.tsx:75`; the global `h3 { font-family: var(--font-display) }` (`packages/ui/src/theme.css:65`) turns `text-xs uppercase` into 12 px Barlow Condensed | Card titles on the order page are 12 px condensed capitals | these are labels, not headings: use Inter 12–13 px semibold with tracking (the Field label style), or raise them to a real 16–18 px display heading. |
| S24 | P3 | 4 | `CardPayment.tsx:108` | "Taksit Seçenekleri" heading breaks the heading pattern | style it as a field label (Field `labelClass`) since it labels the radio group, and make the group a `fieldset`/`legend`. |
| S25 | P3 | 6 | `/hesabim/siparislerim` · `siparislerim/page.tsx:38-71`; `t.orders.viewDetails` ("Detayları Gör") exists but is unused | Order cards in the list have no visible "open" affordance | add "Detayları Gör →" at the bottom-left of each card (the empty span at `:65`), or a chevron on the right. |
| S26 | P3 | 2 | order detail for transfer orders · `OrderParts.tsx:31-36, 85` | Timeline shows "Ödeme Bekleniyor" as a completed step | label the step by its completed form once passed ("Ödeme Alındı") and keep "Ödeme Bekleniyor" only while current. |
| S27 | P3 | 4 | `/hesabim/garantilerim` · `app/(site)/hesabim/garantilerim/page.tsx:77` | Valid warranty end date is shown in red | ink or green for a valid warranty; red only when it is about to expire or has expired. |
| S28 | P3 | 4 | `OrderParts.tsx:9-15`, service and message badges (`components/service/CustomerRequest.tsx`) | Status badge colours follow no common logic | one scale across orders, services, returns and messages: amber = waiting for you, grey outline = in progress with us, green = done, red = rejected/cancelled. No solid black badge for a normal state. |
| S29 | P3 | 7 | `/giris`, `/kayit`, `/sifre-sifirla`, `/hesabim/profil` | No password reveal on any password field | a "Göster" toggle button inside the field (44 px hit area, `aria-pressed`); then the "Şifre (Tekrar)" field on register can be dropped. |
| S30 | P3 | 3 | `/sepet` empty · `sepet/page.tsx:22-36` | Empty cart is a dead end with no title | keep the page title, send the button to `/ekipmanlar` (or the last category viewed), and for members show favourites if any. |
| S31 | P3 | 8 | `/odeme` · `app/(site)/odeme/layout.tsx` (inherits site header and footer) | Checkout keeps the full site chrome | a reduced checkout header (logo, "Güvenli ödeme" label, phone number, back to cart) and a one-line footer with the legal links that matter here. |
| S32 | P3 | 1 | `/odeme` · `odeme/page.tsx:334-336, 541-547` | The 3D Secure wait is shown only on the button | disable the form (fieldset `disabled`) and show a centred overlay or inline panel "Bankanızın onay sayfası açılıyor, bu pencereyi kapatmayın" with a spinner; this is also what the real 3DS redirect will need. |
| S33 | P3 | 1 | order detail · `components/shop/ReturnRequestBox.tsx:51` | Return window silently disappears on delivered orders | show one line: "İade süresi 09.10.2026'da doldu. Sorun yaşıyorsanız servis talebi oluşturun." with a link. (The return form itself was reviewed in code only: it uses quantity selects and a reason select, has a ghost "Vazgeç" and an Alert for errors; it looks consistent with the rest.) |
