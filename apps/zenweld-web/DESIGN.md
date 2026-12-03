---
name: Zenweld
description: Welding and cutting machines catalogue, store and after-sales desk; brand red on white with dark brushed-steel bands.
colors:
  crown-red: "#b82429"
  crown-red-deep: "#931d21"
  crown-red-bright: "#cb383d"
  crown-red-oxide: "#6e1619"
  crown-red-blush: "#f0babc"
  crown-red-tint: "#fdf2f2"
  forge-ink: "#141619"
  gunmetal: "#1d2024"
  graphite: "#2b2f33"
  iron: "#3d4348"
  steel: "#545b62"
  brushed-steel: "#6b7178"
  pewter: "#949aa1"
  aluminium: "#c9cdd2"
  hairline: "#e2e5e8"
  sheet-metal: "#f1f2f4"
  mist: "#f8f9fa"
  paper-white: "#ffffff"
  success-solid: "oklch(59.6% 0.145 163.225)"
  success-ink: "oklch(50.8% 0.118 165.612)"
  success-line: "oklch(90.5% 0.093 164.15)"
  success-wash: "oklch(97.9% 0.021 166.113)"
  warning-ink: "oklch(55.5% 0.163 48.998)"
  warning-line: "oklch(92.4% 0.12 95.746)"
  warning-wash: "oklch(98.7% 0.022 95.277)"
typography:
  display:
    fontFamily: "Barlow Condensed, Barlow Condensed Fallback, Arial Narrow, sans-serif"
    fontSize: "68px"
    fontWeight: 700
    lineHeight: 0.95
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "Barlow Condensed, Barlow Condensed Fallback, Arial Narrow, sans-serif"
    fontSize: "3rem"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.01em"
  headline-section:
    fontFamily: "Barlow Condensed, Barlow Condensed Fallback, Arial Narrow, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Barlow Condensed, Barlow Condensed Fallback, Arial Narrow, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Inter Variable, Inter Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: "Inter Variable, Inter Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.43
  label:
    fontFamily: "Inter Variable, Inter Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.33
    letterSpacing: "0.025em"
  button:
    fontFamily: "Inter Variable, Inter Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.43
    letterSpacing: "0.025em"
  price:
    fontFamily: "Inter Variable, Inter Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.33
  price-detail:
    fontFamily: "Inter Variable, Inter Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.025em"
rounded:
  tag: "3px"
  zw: "4px"
  tile: "6px"
  pill: "9999px"
spacing:
  gutter-mobile: "16px"
  gutter-tablet: "32px"
  gutter-desktop: "48px"
  section-mobile: "48px"
  section-desktop: "80px"
  card: "16px"
  card-lg: "20px"
  container-max: "1440px"
components:
  button-primary:
    backgroundColor: "{colors.crown-red}"
    textColor: "{colors.paper-white}"
    typography: "{typography.button}"
    rounded: "{rounded.zw}"
    padding: "0 20px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.crown-red-deep}"
  button-dark:
    backgroundColor: "{colors.forge-ink}"
    textColor: "{colors.paper-white}"
    typography: "{typography.button}"
    rounded: "{rounded.zw}"
    padding: "0 20px"
    height: "44px"
  button-dark-hover:
    backgroundColor: "{colors.graphite}"
  button-light:
    backgroundColor: "{colors.paper-white}"
    textColor: "{colors.crown-red-deep}"
    typography: "{typography.button}"
    rounded: "{rounded.zw}"
    padding: "0 20px"
    height: "44px"
  button-light-hover:
    backgroundColor: "{colors.sheet-metal}"
  button-outline:
    backgroundColor: "{colors.paper-white}"
    textColor: "{colors.forge-ink}"
    typography: "{typography.button}"
    rounded: "{rounded.zw}"
    padding: "0 20px"
    height: "44px"
  button-outline-hover:
    backgroundColor: "{colors.mist}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.forge-ink}"
    typography: "{typography.button}"
    rounded: "{rounded.zw}"
    padding: "0 20px"
    height: "44px"
  button-ghost-hover:
    backgroundColor: "{colors.sheet-metal}"
  button-danger:
    backgroundColor: "{colors.paper-white}"
    textColor: "{colors.crown-red-deep}"
    typography: "{typography.button}"
    rounded: "{rounded.zw}"
    padding: "0 20px"
    height: "44px"
  button-danger-hover:
    backgroundColor: "{colors.crown-red-tint}"
  button-inverse:
    backgroundColor: "transparent"
    textColor: "{colors.paper-white}"
    typography: "{typography.button}"
    rounded: "{rounded.zw}"
    padding: "0 20px"
    height: "44px"
  button-inverse-hover:
    backgroundColor: "{colors.paper-white}"
    textColor: "{colors.forge-ink}"
  button-sm:
    padding: "0 12px"
    height: "36px"
  button-lg:
    padding: "0 28px"
    height: "56px"
  card-cart-button:
    backgroundColor: "{colors.forge-ink}"
    textColor: "{colors.paper-white}"
    rounded: "{rounded.zw}"
    padding: "0 12px"
    height: "36px"
  card-cart-button-hover:
    backgroundColor: "{colors.crown-red}"
  input:
    backgroundColor: "{colors.paper-white}"
    textColor: "{colors.forge-ink}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.zw}"
    padding: "10px 12px"
    height: "42px"
  input-disabled:
    backgroundColor: "{colors.sheet-metal}"
  option-chip:
    backgroundColor: "{colors.paper-white}"
    textColor: "{colors.iron}"
    rounded: "{rounded.zw}"
    padding: "8px 16px"
  option-chip-selected:
    backgroundColor: "{colors.mist}"
    textColor: "{colors.forge-ink}"
  badge-red:
    backgroundColor: "{colors.crown-red}"
    textColor: "{colors.paper-white}"
    rounded: "{rounded.tag}"
    padding: "2px 8px"
  badge-grey:
    backgroundColor: "{colors.sheet-metal}"
    textColor: "{colors.iron}"
    rounded: "{rounded.tag}"
    padding: "2px 8px"
  badge-green:
    backgroundColor: "{colors.success-wash}"
    textColor: "{colors.success-ink}"
    rounded: "{rounded.tag}"
    padding: "2px 8px"
  badge-amber:
    backgroundColor: "{colors.warning-wash}"
    textColor: "{colors.warning-ink}"
    rounded: "{rounded.tag}"
    padding: "2px 8px"
  price-tag-discount:
    backgroundColor: "{colors.crown-red}"
    textColor: "{colors.paper-white}"
    typography: "{typography.price}"
    rounded: "{rounded.zw}"
    padding: "4px 10px"
  product-card:
    backgroundColor: "{colors.paper-white}"
    textColor: "{colors.forge-ink}"
    rounded: "{rounded.zw}"
    padding: "{spacing.card}"
  nav-link:
    textColor: "{colors.iron}"
    rounded: "{rounded.pill}"
    padding: "8px 12px"
  nav-link-open:
    backgroundColor: "{colors.sheet-metal}"
    textColor: "{colors.forge-ink}"
  nav-link-force:
    textColor: "{colors.crown-red}"
  header:
    backgroundColor: "{colors.paper-white}"
    height: "72px"
  support-launcher:
    backgroundColor: "{colors.paper-white}"
    textColor: "{colors.forge-ink}"
    rounded: "{rounded.pill}"
    size: "48px"
---

# Design System: Zenweld

> Produced on 2026-12-02 by `/impeccable document` in scan mode, from the code (`packages/ui/src/theme.css`, `apps/zenweld-web/src/app/globals.css`, the shared primitives and a sample of site components) and from the rendered site at 1440px and 390px; there was no interview. The Creative North Star, the colour names and every named rule are the documenter's descriptive inferences, marked **(inferred)**, not the owner's words. The repository's own docs call today's colours, layout, type and effects provisional: the owner intends to set the final design later (`docs/KARARLAR.md` K-102, `docs/YAPILACAKLAR.md`). This file records the look as it is today so later critique and fixes can be measured against it.

## Overview

**Creative North Star: "The Steel Showroom"** (inferred)

The public site reads as a well-lit machine showroom: a white catalogue floor where red-bodied machines sit on pale sheet-metal tiles, interrupted at intervals by dark, brushed-steel bands (hero, trust strip, Force strip, Hot Sale strip, corporate cards) that feel like stepping into the workshop. Brand red is the only saturated hue in the interface and appears where the visitor can act or save money: primary buttons, discounted prices, the Force menu entry, the cart counter and active tab underlines; it also marks errors. Selection is marked in ink, so a chosen option never reads as an error. Everything else is a cool grey steel scale running from near-black ink to almost-white mist.

Type does most of the branding. Headlines are Barlow Condensed set bold and uppercase, tight and stacked like stencilled lettering on a machine housing; body copy is Inter at a calm 16px. Density is moderate: product grids run four across on desktop with generous 48–80px section padding, while forms are single wide columns with small uppercase labels. Corners are almost square (4px), surfaces are flat at rest and separated by hairline borders, and depth appears mainly on hover or for floating layers.

The home page carries a heavier "industrial" layer that the rest of the site does not: brushed-steel gradients, oversized outlined series words (FORCE, LAZER, MIG), red radial glows behind products, ember particles and a laser sweep in the hero. The Force page (`/force`) is the quiet showcase (owner decision K-114): flat Forge Ink and Gunmetal bands, a solid white FORCE wordmark, background-removed machine photos with no glow, reflection or outlined words behind them, and one red. Flash-discount product cards wear a still red frame. Nothing on the home page moves by itself except the hero, which has a pause control and stops when off screen; the trust strip is a still grid and the product and review strips are user-driven rows. Inner pages (catalogue, cart, forms, account, support) are plain white and grey with red accents. The technical-service panel (`/teknik-servis`) deliberately has its own palette (owner decision K-131) and the admin panel is a separate surface; neither is described here.

**Key Characteristics:**
- One brand hue: Crown Red (#b82429) on white and on near-black steel; no secondary brand colour.
- Barlow Condensed bold uppercase for page and section headlines; Inter for everything you read or type.
- Near-square 4px corners on controls and product cards; pills only for icon buttons, counters and top-nav hover states.
- Flat surfaces with 1px hairline borders; shadows reserved for hover lift and floating layers.
- Alternating light catalogue sections and dark brushed-steel bands on the home page.
- Uppercase, widely tracked micro-type for buttons, labels and badges.
- Signature: the still red flash-discount frame around product cards at 25% off and above.

## Colors

A single saturated brand red against a cool, slightly blue-leaning steel grey scale, with Tailwind's stock emerald and amber borrowed for success and warning states.

### Primary
- **Crown Red** (`crown-red`, the logo colour and `--color-zw-red-600`): primary buttons, the discounted price box, the FORCE nav link, cart count bubble, active tab underline, check icons and bullet dots, error borders and text, focus outline and selection in the panels, star ratings. The most used colour token in the public tree (220 class references).
- **Crown Red Deep** (`crown-red-deep`, `--color-zw-red-700`): hover state of every red button; text colour of the white "light" and "danger" buttons.
- **Crown Red Bright** (`crown-red-bright`, `--color-zw-red-500`): red text and small accents placed on dark steel backgrounds (hero kicker lines, Force method labels), where the base red would sink.
- **Crown Red Oxide** (`crown-red-oxide`, `--color-zw-red-800`): the darkest stop of the flash-discount frame and flame gradient; the danger Alert text.
- **Crown Red Blush** (`crown-red-blush`, `--color-zw-red-200`) and **Crown Red Tint** (`crown-red-tint`, `--color-zw-red-50`): the border and fill of danger alerts, error notes and the danger button hover.

### Neutral
- **Forge Ink** (`forge-ink`, `--color-zw-ink`): body text colour, headline colour, the dark button and the "Sepete Ekle" card button, dark category cards, the hero and trust-strip base tone. On the public site it is also the selection colour (option chips, pickers, payment rows, the current pager page, checkbox accent), the focus ring and the focused field border.
- **Gunmetal** (`gunmetal`, `--color-zw-grey-900`): the trust-strip band behind the figures.
- **Graphite** (`graphite`, `--color-zw-grey-800`): dark button hover.
- **Iron** (`iron`, `--color-zw-grey-700`): top-nav link text, checkbox labels, grey badge text.
- **Steel** (`steel`, `--color-zw-grey-600`): secondary paragraph text, subtitles, form labels.
- **Brushed Steel** (`brushed-steel`, `--color-zw-grey-500`): meta text (SKU, KDV lines, breadcrumbs, hints, counts), inactive tab text.
- **Pewter** (`pewter`, `--color-zw-grey-400`): placeholders, empty-state icons, ⌘K hint.
- **Aluminium** (`aluminium`, `--color-zw-grey-300`): control borders (inputs, outline buttons, search box, quantity stepper), the out-of-stock button fill.
- **Hairline** (`hairline`, `--color-zw-grey-200`): card borders, dividers, header bottom rule, tab rail, skeletons.
- **Sheet Metal** (`sheet-metal`, `--color-zw-grey-100`): category tiles, open top-nav pill, active mega-menu row, footer copyright band, disabled inputs.
- **Mist** (`mist`, `--color-zw-grey-50`): page-title bands (PageHero), product image wells, order-summary panel, filter count box, outline-button hover, the fill of a selected option.
- **Paper White** (`paper-white`): page background (set on `body`), card bodies, header.

**Dark steel surfaces.** The home hero, Force strip and Hot Sale strip do not use the grey tokens for their backgrounds (the Force page does: flat `zw-ink` and `zw-grey-900` bands, fixed 2026-12-03). They use the `.zw-steel` brushed gradient (`#22262b` to `#141619` to `#0e1012` at 160deg, with a faint 115deg 1px line texture), the `.zw-blueprint` grid and a family of hard-coded near-blacks (`#0a0b0d`, `#0e1012`, `#15181c`, `#1a1d21`) defined in `globals.css` and in component classes. They read as one "workshop dark" but are not tokens.

### State
- **Success** (`success-solid`, `success-ink`, `success-line`, `success-wash`): `--color-zw-success-600/700/200/50`. Green badges, success alerts, the form success tick, "Sepete eklendi" confirmation button, free-shipping and coupon lines in the cart.
- **Warning** (`warning-ink`, `warning-line`, `warning-wash`): `--color-zw-warning-700/200/50`. Amber badges, warning alerts, the "no POS" notice at checkout.
- Danger uses the red scale (Crown Red Tint fill, Blush border, Oxide text).

The `zw-success-*` (50 to 950) and `zw-warning-*` (50 to 900) scales are theme tokens in `packages/ui/src/theme.css` that carry Tailwind's emerald and amber OKLCH values unchanged; components use `zw-success-*` and `zw-warning-*` classes, not `emerald-*` or `amber-*`. The single `--color-zw-success` (#167a4b) remains for the admin sales chart.

### Named Rules
**The Closed Palette Rule.** (inferred) Interface colour comes from the `zw-red` and `zw-grey` scales plus white; the only other hues are the `zw-success` and `zw-warning` scales, and only for success and warning states. The dark-steel background hexes and illustration colours listed under drift are the exceptions.

**Observed drift (colour):**
- Fixed on 2026-12-03: state colour moved from Tailwind `emerald-*` and `amber-*` to the `zw-success-*` and `zw-warning-*` tokens (same values); the unused `--color-zw-warning` and `--color-zw-red-100` were removed. The dealer map pins take `var(--color-zw-ink)` and `var(--color-zw-red-600)`; the Force map select uses `bg-zw-ink`.
- Hard-coded hex values in public TSX: most are in the welder illustration (`components/common/WelderAnimation.tsx`), the rest in `ProductImage.tsx`, `ForcePage.tsx`, `Logo.tsx` and the blue "you are here" marker in `DealerMap.tsx`. Arbitrary colour utilities, e.g. `bg-[#0c0f13]` (`components/layout/WelcomeOverlay.tsx:93`), WhatsApp `hover:border-[#25D366]` (`app/(site)/satis-temsilcilerimiz/page.tsx:128`).
- `globals.css` holds 22 hex literals and 39 lines with `rgb()` literals. The brand red is restated as `rgb(184 36 41 / …)` (`globals.css:92`, `:264`) and two near-reds that match no token appear: `rgb(190 30 38)` (`globals.css:353`, `:420`) and `rgb(200 30 40)` (`globals.css:380`, `:394`, `:408`).

## Typography

**Display Font:** Barlow Condensed 400/600/700 (with a metric-matched Arial fallback, then Arial Narrow)
**Body Font:** Inter Variable 100–900 (with a metric-matched Arial/Liberation Sans/Roboto fallback, then system-ui)

**Character:** A narrow, industrial grotesque shouting in capitals over a neutral, highly legible workhorse sans. The pairing reads like a machine nameplate above an instruction manual.

Both families come from `@fontsource` (imported in `src/app/(site)/layout.tsx`); `src/app/fonts.css` adds small Turkish-glyph subsets (Ğ ğ İ Ş ş and ₺) and size-adjusted fallbacks so text does not shift when the web fonts arrive. The theme applies Barlow Condensed to every `h1`–`h4` and `.font-display`, with −0.01em tracking.

### Hierarchy
- **Display** (700, 68px desktop / 60px tablet / 40px mobile, line-height 0.95, uppercase): the home hero headline only. Oversized outlined series words (`.zw-big-word`, `clamp(110px, 22vw, 340px)`) and the Force wordmark (`clamp(110px, 38vw, 400px)`, solid white) are decorative layers, not text roles.
- **Headline** (700, 3rem desktop / 2.25rem mobile, line-height 1, uppercase): page titles in the grey PageHero band (Servis Talebi, category names) and full-page headers.
- **Headline Section** (700, 2.25rem desktop / 1.875rem mobile, line-height 1.25, uppercase): SectionHeading titles ("Ne Arıyorsunuz?", "Müşterilerimiz Ne Diyor?"); home band headings drop to line-height 0.95 at 3rem.
- **Title** (600–700, 1.125rem to 1.5rem, line-height 1.25): product names on cards and in the mega menu, card and modal titles, order-summary heading. Product and event names keep their catalogue case; generic titles are uppercase.
- **Body** (400, 16px, line-height 1.5): paragraphs; hero and intro copy steps up to 18px at 1.625. Subtitles max out around 42rem (`max-w-2xl`).
- **Body small** (400, 14px): inputs, nav links, card highlights (12px on cards), cart rows, footer links.
- **Label** (600, 12px, +0.025em, uppercase): form labels, filter group names, button text on small buttons.
- **Button** (600, 14px, +0.025em, uppercase; 16px on the large size): all Button primitive text.
- **Price** (Inter 700, 24px on cards / 20px compact): card prices; the discounted price sits white inside a red 4px box with the old price struck through beside it.
- **Price detail** (Inter 700, 30px / 32px from `sm`, −0.025em, tabular figures): the product page price, in the same red box when discounted.

### Named Rules
**The Stamped Headline Rule.** (inferred) Page and section headlines are Barlow Condensed, bold, uppercase (21 of 26 `h1` and 39 of 52 `h2` in the public tree). Product names, event names and the Force wordmark keep their own case.

**The Uppercase Control Rule.** (inferred) Buttons, form labels, badges and medium tabs are uppercase Inter with wide tracking; this is built into the Button, Label, Badge and Tabs primitives and matches the voice rule in PRODUCT.md ("Title Case, rendered uppercase").

**Observed drift (type):**
- 41 arbitrary font sizes across 17 distinct values: `text-[11px]` ×19 (`packages/ui/src/components/Badge.tsx:25`), `text-[13px]` ×6 (`packages/ui/src/components/Tabs.tsx:32`), `text-[15px]` ×4 (`components/layout/MegaMenu.tsx:115`), `text-[10px]` ×4, `text-[17px]` ×1 (`components/layout/Header.tsx:98`), `text-[22px]` ×2 (`components/home/CategoryShowcase.tsx:95`), plus one-off display sizes 26, 32, 34, 40, 42, 44, 52, 54, 68px and `2.75rem`.
- Wide letter-spacing for small uppercase lines uses 9 different arbitrary values from 0.06em to 0.32em: `tracking-[0.22em]` ×6, `[0.2em]` ×4, `[0.18em]` ×3 (`packages/ui/src/components/Misc.tsx:28`).
- Fixed on 2026-12-03: the theme's shared rules (`body`, the `h1`–`h4` display rule, `.font-display`, `.zw-container`, `.zw-section`, `.zw-focus`, `.sv-tint`) now sit in `@layer base` and `@layer components` in `packages/ui/src/theme.css`, so Tailwind utilities on the same element win. `tracking-*`, `font-sans` and `normal-case` on headings now render (the FORCE nav link is tracked, the hero's `tracking-tight` is −1.7px, the video card title is Inter), and `zw-container max-w-*` narrows the legal pages (896px) and the service request pages (768px and 672px). Default display tracking stays −0.01em where no utility is set. Small sentence-case headings that must read as labels carry `font-sans` (footer column titles, product highlights, online retailers, order page card titles).
- Display line-heights use 6 arbitrary values (`leading-[0.95]` ×6, `[0.92]` ×4, `[1.05]`, `[1.02]`, `[0.9]`, `[0.78]` at `components/force/ForcePage.tsx:98`) beside `leading-none` and `leading-tight`.
- Eyebrow or kicker lines above headings (small red uppercase text with a short rule): the `eyebrow` prop of SectionHeading (`packages/ui/src/components/Misc.tsx:27`, 6 uses) and about 15 hand-built ones (`components/home/CategoryShowcase.tsx:153`, `app/(site)/hakkimizda/page.tsx:26`). The Force page keeps two, without the rule (the hero line and "Her Force'ta standart"). They are present in the build but recorded here as drift, not as a pattern to extend. The same goes for the "01 / 02 / 03" sequence numbers on Hakkımızda cards (`app/(site)/hakkimizda/page.tsx:148`) and hero slide tabs.

## Layout

The page is a single centred column, `.zw-container`: full width up to 1440px, with side padding of 16px, 32px from 768px, and 48px from 1280px. Vertical rhythm comes from `.zw-section`: 48px top and bottom, 80px from 1024px. Most home sections alternate white and Mist or dark-steel backgrounds edge to edge, with content held in the container.

- **Page header:** one pattern, `PageHero` (`components/common/PageShell.tsx`): a Mist band with a hairline bottom rule holding, in order, breadcrumbs or a back link, a meta line (date, status), the Barlow headline and a one-line subtitle; detail pages can add an aside (event logo). When the body below is a narrow centred column (legal texts 896px, forms 768px), the band's title takes the same width so its left edge lines up with the text. A photo variant opens blog posts. Transaction pages (cart, checkout, sign-in, Hesabım) open with a same-size headline and no band.
- **Header:** sticky, white, 72px tall plus a 1px hairline rule, on the `zw-header` layer. Logo left, nav after it (from 1024px), search, dealer, cart and account icons pushed right. Below 1024px the nav collapses into a left drawer (88% wide, max 384px) behind a black 50% scrim.
- **Mega menu:** a full-width white panel under the header with a three-pane grid (groups 230px, categories 260px, products), over a plain ink scrim at 32% that dims the page (no blur).
- **Grids:** product listings run four columns on desktop with a 260px-ish filter rail on the left; category tiles 2 columns on mobile and 4 on desktop with 12–16px gaps; product and review strips on the home page are user-driven rows (`ScrollRow`): cards snap to the container edge, five product cards fit from 1280px, four from 1024px, three from 768px, one plus the next card's edge on phones (the row bleeds to the screen edge there); below the row a 2px progress line and 44px previous/next buttons, shown only when the cards do not fit. Product detail is a two-column split (gallery left, buy box right) that stacks on mobile.
- **Forms:** one wide column inside the container, paired fields two-up from `sm`, labels above fields, 24px or more between rows.
- **Cart and checkout:** line items left, a grey order-summary panel right (about 360px), stacking on mobile.
- **Footer:** six link columns on desktop (two on mobile), then a logo, address and newsletter row, then a Sheet Metal copyright band.

Breakpoints are Tailwind's defaults (640, 768, 1024, 1280, 1536px); `sm` and `lg` carry most changes (231 and 149 uses). Custom widths: `max-[359px]` and `max-[389px]` for very narrow phones, a `max-width: 767px` media query on the support hero, and container queries at 9rem and 16rem inside the card cart button.

**Layers.** Stacking uses the `--z-index-zw-*` tokens (Tailwind `z-zw-*`), low to high: `float` 90 (mega menu, support launcher, checkout and product buy bars), `header` 100, `chat` 190, `dialog` 200 (Modal, mobile drawer, filter sheet), `search` 300, `welcome` 400, `cookie` 500, `top` 600 (a dialog over a dialog), `skip` 700 (the skip link). The unused `--zw-header-height` was removed on 2026-12-03.

## Elevation & Depth

Depth is mostly tonal and structural. Light surfaces are flat white or Mist with 1px Hairline borders; the dark steel bands provide contrast by value, not by shadow. Shadows appear in two situations: as a hover response on cards (product, event, catalogue and category cards lift or gain `shadow-lg`) and under floating layers (account dropdown and mega menu `shadow-xl`, modals, search and chat panel `shadow-2xl`, cookie banner with an upward shadow). Red radial glows behind products on the home hero (`.zw-hero-glow`) act as light sources rather than elevation; the Force page has none.

### Shadow Vocabulary
- **Card hover** (`box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)`, Tailwind `shadow-lg`): product, event and catalogue cards on hover; also the red play buttons.
- **Floating panel** (`box-shadow: 0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)`, `shadow-xl`): account dropdown, mega menu, floating support button.
- **Dialog** (`box-shadow: 0 25px 50px -12px rgb(0 0 0 / 0.25)`, `shadow-2xl`): Modal, welcome overlay, search overlay, support chat.
- **Tile lift** (`shadow-zw-lift`: `0 18px 44px -16px rgb(20 22 25 / 0.35)`, with `translateY(-4px)`): home category tiles and support hub cards on hover; dark category cards use `shadow-zw-lift-dark` (same shape at 0.6).
- **Bottom bar** (`shadow-zw-bar`: `0 -8px 30px rgba(0,0,0,0.12)`): the cookie banner, the checkout total bar and the product buy bar.
- **Media** (`shadow-zw-media`) under home video cards and **Table** (`shadow-zw-table`) under the Force spec tables.

### Named Rules
**The Flat-At-Rest Rule.** (inferred) Cards and controls on light backgrounds sit flat with a hairline border; shadow is a hover or floating-layer response. Exceptions at rest: the Force spec tables, the flash badge on cards, the "Teste Başla" button in the finder band, and the hero product drop shadow.

**Observed drift (elevation):** fixed on 2026-12-03, the bespoke shadows became the `--shadow-zw-*` tokens above. Left as they are: the hero product `drop-shadow-[…]` (`components/home/HomeHero.tsx`), inset tab markers in the mobile drawer and the stepper focus halo. The Tailwind presets (`shadow`, `-sm`, `-md`, `-lg`, `-xl`, `-2xl`) remain for cards and floating layers.

## Shapes

Nearly square. Controls, product cards, inputs, dropdowns, the discount price box and modals use a 4px radius; small tags and icon buttons step down to 3px; circles and pills are used for icon buttons on images, the cart counter, carousel arrows, category-tile arrow buttons, tab counts and the hover state of top-nav links. Borders are 1px (2px for selected option chips and the active pager page). Product photography is shown uncropped (`object-contain`) inside Mist or white wells, so the machines' own silhouettes provide the shape language. Category and showcase cards gain a 3px red bar that wipes in along the bottom edge on hover.

The flash-discount frame is the one decorative silhouette: a still 2px Crown Red ring around the card.

### Named Rules
**The Four-Pixel Control Rule.** (inferred) Buttons, inputs, selects, product cards and dropdown panels use a 4px radius (`rounded-zw`; every Button, Field, Modal and ProductCard). Larger promotional tiles are the main exception.

**Radius tokens:** `rounded-zw-sm` 3px (tags, small icon wells), `rounded-zw` 4px (controls and cards), `rounded-zw-lg` 6px (home category and showcase tiles, review cards, welcome overlay, support chat, the flash frame ring), `rounded-full` for circles and pills. They replaced the arbitrary `rounded-[3px]`, `[4px]` and `[6px]` values on 2026-12-03, panels included, with the same sizes.

**Observed drift (shape):** remaining one-offs: `rounded-[2px]`, `rounded-[16px]`, `rounded-[22px]`, `rounded-[50%]` (`components/home/HomeHero.tsx`) and `rounded-t-[8px]` (`components/product/CategoryListing.tsx`).

## Components

### Buttons
Square-shouldered, uppercase and solid; they read like labelled switches on a machine panel.
- **Shape:** 4px corners, 1px border slot on every variant (transparent unless outlined).
- **Primary:** Crown Red fill, white 14px semibold uppercase text with +0.025em tracking, 44px tall with 20px side padding (medium). Small is 36px / 12px padding; large is 56px / 28px padding with 16px text (the large size is the most used: 30 of 41 explicit sizes).
- **Hover / Focus:** colour shift only, 150ms (red to Deep, ink to Graphite, white to Sheet Metal). Focus-visible on the public site draws one two-tone ring on every button and link: a 2px ink outline offset 2px with a 2px white halo inside it, so it reads on white, ink and red (`.zw-site :focus-visible` in `theme.css`; the panels keep the 2px Crown Red `.zw-focus` outline). Text fields keep their own border focus; the quantity stepper rings the whole box. Disabled drops to 50% opacity.
- **Dark:** Forge Ink fill. **Light:** white fill with Deep red text, for red backgrounds. **Outline:** white with an Aluminium border that darkens to ink on hover (the most used variant). **Inverse:** transparent with a 40% white border and white text, filling white with ink text on hover; the secondary action on dark steel (home hero, Force page). **Ghost:** transparent, Sheet Metal on hover. **Danger:** white with Deep red text and a Blush border.
- **Rule:** the main action is primary (red); the secondary action is outline, inverse on dark, light on red. Form submit buttons are large (56px); on one-page forms they are full width on phones and auto width from `sm` (the quote wizard keeps its Back / Next row).
- **Links that look like buttons:** `ButtonLink` (`components/common/ButtonLink.tsx`) renders the site `Link` with the Button classes (`buttonClasses`), so a call to action that goes to a page is one link and one Tab stop; a `<button>` is never nested inside a link.
- **Card cart button ("Sepete Ekle"):** a separate pattern on product cards: 36px, ink fill that turns Crown Red on hover, 12px bold uppercase, paired with a quantity stepper; it turns emerald for two seconds after adding, and grey Aluminium with "STOKTA YOK" when out of stock.
- **Support launcher:** on product pages a neutral round icon button, 48px, white with an Aluminium border that darkens to ink on hover, an ink chat icon and `shadow-xl`, 20px from the bottom-right corner. It is hidden while the buy column is on screen, while the phone buy bar shows and while a dialog is open.
- **Observed drift:** fixed on 2026-12-03, the hand-built CTA links (home hero, home bands, Force page, Hakkımızda, error pages) now use `ButtonLink` or `buttonClasses`; the home hero buttons are 44px on phones and 56px from `sm`. Remaining one-off control heights: header search 40px, footer subscribe 48px, pager 40px, card cart 36px. The support launcher can pass over the corner of the last related-product card while the page scrolls by (it does not cover content at the page end).

### Chips (option selectors)
- **Style:** 4px corners, 2px Hairline border, Iron 14px semibold text, 8px × 16px padding.
- **State:** selected is a 2px ink border on a Mist fill with ink text; unavailable is a dashed border with Pewter text. The same ink selection appears in the quote picker, product finder, account-type tiles, warranty chooser, dealer list, payment rows and the current pager page. Red stays for errors.

### Badges
Small uppercase tags (3px corners, 2px × 8px padding, semibold, wide tracking) in six tones: red (white on Crown Red), grey (Iron on Sheet Metal), green and amber (success and warning tints with a matching border), dark (white on ink) and outline. The flash-discount badge is a bolder red tag with a flame icon and a small shadow.

**Customer status scale** (`components/account/status-tone.ts`): orders, service requests, returns, quotes, messages and warranty checks in Hesabım speak one language: amber when it is the customer's turn (bank transfer due, price to approve, invoice requested, quote to answer), outline while Zenweld is working on it, green when done, red when rejected or cancelled. A normal state never gets the dark badge. The admin and service panels keep their own tones.

### Form Success
`FormSuccess` (`components/common/FormSuccess.tsx`) replaces the form after a successful send on warranty registration, service request, quote, dealership application and contact: a 64px green tick circle, a Barlow uppercase heading, the record number large with a copy button when there is one, a short "what happens next" paragraph, then the actions (primary first, then outline; stacked on phones). The box scrolls into view, its heading takes focus and it is announced (`role="status"`). The page's own heading band stays above it.

### Cards / Containers
- **Corner Style:** 4px for product, event, catalogue, summary and Force cards; 6px for home category tiles (see Shapes drift).
- **Background:** white cards with a Mist image well; category tiles in Sheet Metal that turn white on hover; dark category cards in Forge Ink.
- **Shadow Strategy:** none at rest; `shadow-lg` or a tile lift on hover (see Elevation & Depth).
- **Border:** 1px Hairline.
- **Internal Padding:** 16px (12px compact), 20px for summary and event cards.
- **Product card anatomy:** square image well with the product photo at `object-contain` (zooms to 105% on hover), favourite heart top right, discount or flash tag top left, an ink "STOKTA YOK" strip across the image bottom when out of stock; then SKU in 11px uppercase grey, the name in Barlow Condensed (turns red on hover), up to three highlights with red dot bullets, price block, stepper and cart button pinned to the bottom.

### Inputs / Fields
- **Style:** white field, 1px border (Brushed Steel on the public site for 3:1 contrast; Aluminium in the admin panel), 4px corners, 10px × 12px padding, 14px Inter ink text (16px below `sm` on the public site), Pewter placeholder; about 42px tall. The public site gets this look through `SiteFieldStyle` in its providers; panels keep the default. Labels sit above in 12px semibold uppercase Steel with a red asterisk for required fields; hints are 12px Brushed Steel, errors 12px Crown Red.
- **Focus:** on the public site the border turns ink with a 1px ink ring, and an invalid field stays red while focused; in the panels the border turns Crown Red with a 1px red ring. No glow.
- **Error / Disabled:** errors are shown as red text under the field and tied to it (`aria-invalid`, `aria-describedby`, wired by `FormRow error`); on the public site the field border turns Crown Red. Site forms use `useFormErrors` with `FormErrorSummary` (one announced summary at the top, focus to the first invalid field). Disabled fields fill with Sheet Metal. Checkboxes and radios are native, with an ink accent on the public site and a red one in the panels.
- **Observed drift:** the footer newsletter field and the search page field are 48px tall instead of about 42px (`components/layout/Footer.tsx`, `app/(site)/arama/page.tsx`).

### Navigation
- **Desktop header:** 14px semibold Iron links that darken on hover; the open menu's link sits in a Sheet Metal pill. The section the visitor is in shows its title in ink with a 2px underline in the text colour (FORCE too). FORCE is the exception in type: Barlow Condensed 17px bold in Crown Red with 0.08em tracking, linking straight to `/force`. Right side: a bordered search button showing "Ara" and a ⌘K hint, then dealer, cart (with a red count bubble) and account icons with Sheet Metal hover squares.
- **Mega menu:** opens downward with a clip-path reveal (200ms, `cubic-bezier(0.22, 1, 0.36, 1)`), content fades and rises 10px over 180ms after 40ms, height animates over 200ms when switching menus, and closes upward in 160ms; the scrim fades in 180ms. With the mouse a menu opens after resting 120ms on a title and closes 250ms after the pointer leaves, and group and category rows switch after a 120ms dwell, so passing over the bar does not flash menus. Active group and category rows use a Sheet Metal fill with a chevron; the right pane lists up to nine products as small cards.
- **Mobile drawer:** a white sheet from the left with a list of 16px semibold rows split by hairlines, chevrons that rotate when opened, and FORCE in red Barlow Condensed at the top.
- **Breadcrumbs:** 12px Brushed Steel links separated by chevrons; the current page in semibold ink.
- **Tabs:** text tabs on a hairline rail; the active tab gets a 2px Crown Red underline and ink text, the others Brushed Steel.

### Flash-Discount Frame (signature)
Product cards at 25% off or more are wrapped in `FlashFrame`: a still 2px Crown Red ring (radius 6px around the 4px card) beside the "Flaş İndirim %X" badge. The earlier flowing gradient and rising flame tongues were removed in December 2026 (speed and calm; the owner may bring them back).

### Dark Bands and Hero (signature)
The home hero is a full-bleed slideshow (up to five slides) over a darkened workshop photo or brushed steel, with a 68px uppercase headline, red-check feature chips, a red primary and a white-outline secondary button, and numbered slide tabs with a red progress line. Below it, a Gunmetal trust strip shows the eight large Barlow figures ("12 taksit", "₺5.000") with their labels in a still grid (two columns on phones, four from 1024px) separated by hairlines. The hero control strip holds a pause/play button beside the arrows. The Force strip and Hot Sale strip reuse the brushed-steel background with a giant outlined series word behind white product cards.

**Motion and reduced motion.** Every keyframe animation in `globals.css` and `theme.css` sits behind a `prefers-reduced-motion` guard: the hero no longer auto-rotates (its pause button is hidden with `motion-reduce:hidden`), the mega menu opens in 1ms and Force scroll fades are skipped. The hero's endless loops (embers, float, glow) and the photo zoom run only on the visible slide while the hero is on screen and not paused. Two components also check the media query in script (`ScrollRow` jumps instead of smooth-scrolling; `force-motion`). Tailwind hover transitions are not guarded: image zooms (`group-hover:scale-105/110/125`), hover lifts (`hover:-translate-y-1`) and the Skeleton pulse run regardless; `motion-reduce:` appears on the hero's pause button and on the checkout total bar's slide and chevron.

**Still strips.** (inferred) Strips never move by themselves: the trust strip is a still grid, and the product and review rows move only when the visitor scrolls them or presses the arrows. The hero is the only element that advances on its own, and it has a pause control.

**Focus (fixed 2026-12-03):** the site no longer depends on opting into `.zw-focus`; the global two-tone ring (2px ink outline offset 2px over a 2px white halo, unlayered so utilities cannot remove it) covers raw `<button>` and `<Link>` elements too (drawer, card favourite, stepper buttons). Text fields use their border instead, and containers focused only by script (`tabindex="-1"`: dialog panels, main content, the form success heading) get no ring. Dialogs (Modal, search, mobile drawer, welcome) share `useDialogFocus`.

**Touch (fixed 2026-12-03):** on coarse pointers (`pointer-coarse:` variant) header icons, drawer rows and close, card favourite, product card name, quantity stepper, cart remove, footer links, the newsletter consent row and its KVKK link, and contact phone links get a 44px hit area while the visible glyph keeps its size; mouse layouts are unchanged. Below 640px the header closes its gaps and lets the Menü and account hit areas reach into the side padding so 44px icons fit at 320px. Mega menus open on first tap (title second tap navigates), and the product mega menu starts with a "Tümünü Gör" link to the section page.

## Do's and Don'ts

### Do:
- **Do** take colour from the `zw-red` and `zw-grey` tokens: Crown Red (#b82429) for the main action and price emphasis, Deep (#931d21) for its hover, Forge Ink (#141619) for text and dark fills.
- **Do** set page and section headlines in Barlow Condensed bold uppercase, and keep product names in their catalogue case.
- **Do** use the Button primitive (7 variants, 36/44/56px) for actions, `ButtonLink` for button-looking links, `PageHero` for page headers, `FormSuccess` after a form is sent and the Field primitives for forms, so focus rings and the 4px corner come with them.
- **Do** separate light surfaces with 1px Hairline (#e2e5e8) borders and keep cards flat until hover.
- **Do** show product photos whole with `object-contain` on Mist or white wells.
- **Do** put any new keyframe animation behind a `prefers-reduced-motion` guard, as every existing one is.
- **Do** mark selection with a 2px ink border on a Mist fill, as option chips and pickers do; keep red for action, price and error.
- **Do** take radius, layer and shadow from the `rounded-zw*`, `z-zw-*` and `shadow-zw-*` tokens.

### Don't:
- **Don't** introduce a second brand hue; outside the red and grey scales only the `zw-success` and `zw-warning` scales appear, and only for success and warning.
- **Don't** make a strip or carousel move by itself; only the hero advances, with a pause control.
- **Don't** add new arbitrary radii, font sizes, letter-spacings or one-off shadows; the drift lists above record the existing ones for later cleanup.
- **Don't** add sparks, blinking lines, counters, sequence numbers, "scroll" prompts, glows, reflections, gradient text or outlined background words to the Force page; it stays plain with a soft fade on scroll (owner decisions K-114, K-115).
- **Don't** crop news images or give one news card a headline treatment; news cards are uniform (K-43).
- **Don't** apply the public site's look to the technical-service panel, which keeps its own palette (K-131).
