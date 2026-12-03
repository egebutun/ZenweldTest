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
rounded:
  tag: "3px"
  zw: "4px"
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
    backgroundColor: "{colors.crown-red-tint}"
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
---

# Design System: Zenweld

> Produced on 2026-12-02 by `/impeccable document` in scan mode, from the code (`packages/ui/src/theme.css`, `apps/zenweld-web/src/app/globals.css`, the shared primitives and a sample of site components) and from the rendered site at 1440px and 390px; there was no interview. The Creative North Star, the colour names and every named rule are the documenter's descriptive inferences, marked **(inferred)**, not the owner's words. The repository's own docs call today's colours, layout, type and effects provisional: the owner intends to set the final design later (`docs/KARARLAR.md` K-102, `docs/YAPILACAKLAR.md`). This file records the look as it is today so later critique and fixes can be measured against it.

## Overview

**Creative North Star: "The Steel Showroom"** (inferred)

The public site reads as a well-lit machine showroom: a white catalogue floor where red-bodied machines sit on pale sheet-metal tiles, interrupted at intervals by dark, brushed-steel bands (hero, trust strip, Force strip, Hot Sale strip, corporate cards) that feel like stepping into the workshop. Brand red is the only saturated hue in the interface and appears where the visitor can act or save money: primary buttons, discounted prices, the Force menu entry, the cart counter, selected options and active tab underlines. Everything else is a cool grey steel scale running from near-black ink to almost-white mist.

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
- **Crown Red** (`crown-red`, the logo colour and `--color-zw-red-600`): primary buttons, the discounted price box, the FORCE nav link, cart count bubble, active tab underline, selected-option borders, check icons and bullet dots, focus outline in the panels, star ratings. The most used colour token in the public tree (220 class references).
- **Crown Red Deep** (`crown-red-deep`, `--color-zw-red-700`): hover state of every red button; text colour of the white "light" and "danger" buttons.
- **Crown Red Bright** (`crown-red-bright`, `--color-zw-red-500`): red text and small accents placed on dark steel backgrounds (hero kicker lines, Force method labels), where the base red would sink.
- **Crown Red Oxide** (`crown-red-oxide`, `--color-zw-red-800`): the darkest stop of the flash-discount frame and flame gradient; the danger Alert text.
- **Crown Red Blush** (`crown-red-blush`, `--color-zw-red-200`) and **Crown Red Tint** (`crown-red-tint`, `--color-zw-red-50`): the border and fill of danger alerts and of selected option chips, selected payment rows and the active pager page.

### Neutral
- **Forge Ink** (`forge-ink`, `--color-zw-ink`): body text colour, headline colour, the dark button and the "Sepete Ekle" card button, dark category cards, the hero and trust-strip base tone.
- **Gunmetal** (`gunmetal`, `--color-zw-grey-900`): the trust-strip band behind the figures.
- **Graphite** (`graphite`, `--color-zw-grey-800`): dark button hover.
- **Iron** (`iron`, `--color-zw-grey-700`): top-nav link text, checkbox labels, grey badge text.
- **Steel** (`steel`, `--color-zw-grey-600`): secondary paragraph text, subtitles, form labels.
- **Brushed Steel** (`brushed-steel`, `--color-zw-grey-500`): meta text (SKU, KDV lines, breadcrumbs, hints, counts), inactive tab text.
- **Pewter** (`pewter`, `--color-zw-grey-400`): placeholders, empty-state icons, ⌘K hint.
- **Aluminium** (`aluminium`, `--color-zw-grey-300`): control borders (inputs, outline buttons, search box, quantity stepper), the out-of-stock button fill.
- **Hairline** (`hairline`, `--color-zw-grey-200`): card borders, dividers, header bottom rule, tab rail, skeletons.
- **Sheet Metal** (`sheet-metal`, `--color-zw-grey-100`): category tiles, open top-nav pill, active mega-menu row, footer copyright band, disabled inputs.
- **Mist** (`mist`, `--color-zw-grey-50`): page-title bands (PageHero), product image wells, order-summary panel, filter count box, outline-button hover.
- **Paper White** (`paper-white`): page background (set on `body`), card bodies, header.

**Dark steel surfaces.** The home hero, Force strip and Hot Sale strip do not use the grey tokens for their backgrounds (the Force page does: flat `zw-ink` and `zw-grey-900` bands, fixed 2026-12-03). They use the `.zw-steel` brushed gradient (`#22262b` to `#141619` to `#0e1012` at 160deg, with a faint 115deg 1px line texture), the `.zw-blueprint` grid and a family of hard-coded near-blacks (`#0a0b0d`, `#0e1012`, `#15181c`, `#1a1d21`) defined in `globals.css` and in component classes. They read as one "workshop dark" but are not tokens.

### State (Tailwind defaults, not brand tokens)
- **Success** (`success-solid`, `success-ink`, `success-line`, `success-wash`): Tailwind `emerald-600/700/200/50`. Green badges, success alerts, "Sepete eklendi" confirmation button, free-shipping and coupon lines in the cart.
- **Warning** (`warning-ink`, `warning-line`, `warning-wash`): Tailwind `amber-700/200/50`. Amber badges, warning alerts, the "no POS" notice at checkout.
- Danger uses the red scale (Crown Red Tint fill, Blush border, Oxide text).

These are Tailwind's stock OKLCH values, recorded as the canonical source. The theme also defines `--color-zw-success` (#167a4b) and `--color-zw-warning` (#b8791a), but no public-site component uses them (see drift).

### Named Rules
**The Closed Palette Rule.** (inferred) Interface colour comes from the `zw-red` and `zw-grey` scales plus white; the only outside hues are Tailwind's emerald and amber, and only for success and warning states. The dark-steel background hexes and illustration colours listed under drift are the exceptions.

**Observed drift (colour):**
- `--color-zw-success` and `--color-zw-warning` (`packages/ui/src/theme.css:27-28`) have 0 uses; state colour is Tailwind `emerald-*` ×35 and `amber-*` ×17 instead (e.g. `packages/ui/src/components/Badge.tsx:8`, `packages/ui/src/components/Misc.tsx:72`). `--color-zw-red-100` is also unused.
- 55 hard-coded hex values in public TSX: 32 in the welder illustration (`components/common/WelderAnimation.tsx`), the rest in `ProductImage.tsx`, `DealerMap.tsx`, `ForcePage.tsx`, `Logo.tsx`. Arbitrary colour utilities, e.g. `bg-[#0c0f13]` (`components/layout/WelcomeOverlay.tsx:93`), WhatsApp `hover:border-[#25D366]` (`app/(site)/satis-temsilcilerimiz/page.tsx:128`).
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
- **Price** (Inter 700, 24px on cards / 20px compact): card prices; the discounted price sits white inside a red 4px box with the old price struck through beside it. The product page price is set in Barlow Condensed.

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

- **Header:** sticky, white, 72px tall plus a 1px hairline rule, z-index 100. Logo left, nav after it (from 1024px), search, dealer, cart and account icons pushed right. Below 1024px the nav collapses into a left drawer (88% wide, max 384px) behind a black 50% scrim.
- **Mega menu:** a full-width white panel under the header with a three-pane grid (groups 230px, categories 260px, products), over a frosted grey backdrop (`blur(14px)`) that dims the page.
- **Grids:** product listings run four columns on desktop with a 260px-ish filter rail on the left; category tiles 2 columns on mobile and 4 on desktop with 12–16px gaps; product and review strips on the home page are user-driven rows (`ScrollRow`): cards snap to the container edge, five product cards fit from 1280px, four from 1024px, three from 768px, one plus the next card's edge on phones (the row bleeds to the screen edge there); below the row a 2px progress line and 44px previous/next buttons, shown only when the cards do not fit. Product detail is a two-column split (gallery left, buy box right) that stacks on mobile.
- **Forms:** one wide column inside the container, paired fields two-up from `sm`, labels above fields, 24px or more between rows.
- **Cart and checkout:** line items left, a grey order-summary panel right (about 360px), stacking on mobile.
- **Footer:** six link columns on desktop (two on mobile), then a logo, address and newsletter row, then a Sheet Metal copyright band.

Breakpoints are Tailwind's defaults (640, 768, 1024, 1280, 1536px); `sm` and `lg` carry most changes (231 and 149 uses). Custom widths: `max-[359px]` and `max-[389px]` for very narrow phones, a `max-width: 767px` media query on the support hero, and container queries at 9rem and 16rem inside the card cart button.

**Observed drift (layout):** `--zw-header-height: 76px` (`packages/ui/src/theme.css:51`) is defined but unused; the rendered header is 72px (`components/layout/Header.tsx:74`) plus its border.

## Elevation & Depth

Depth is mostly tonal and structural. Light surfaces are flat white or Mist with 1px Hairline borders; the dark steel bands provide contrast by value, not by shadow. Shadows appear in two situations: as a hover response on cards (product, event, catalogue and category cards lift or gain `shadow-lg`) and under floating layers (account dropdown and mega menu `shadow-xl`, modals, search and chat panel `shadow-2xl`, cookie banner with an upward shadow). Red radial glows behind products on the home hero (`.zw-hero-glow`) act as light sources rather than elevation; the Force page has none.

### Shadow Vocabulary
- **Card hover** (`box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)`, Tailwind `shadow-lg`): product, event and catalogue cards on hover; also the red play buttons.
- **Floating panel** (`box-shadow: 0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)`, `shadow-xl`): account dropdown, mega menu, floating support button.
- **Dialog** (`box-shadow: 0 25px 50px -12px rgb(0 0 0 / 0.25)`, `shadow-2xl`): Modal, welcome overlay, search overlay, support chat.
- **Tile lift** (`box-shadow: 0 18px 44px -16px rgb(20 22 25 / 0.35)` with `translateY(-4px)`): home category tiles on hover; the support hub and dark category cards use near-identical one-off values.

### Named Rules
**The Flat-At-Rest Rule.** (inferred) Cards and controls on light backgrounds sit flat with a hairline border; shadow is a hover or floating-layer response. Exceptions at rest: the Force spec tables, the flash badge on cards, the "Teste Başla" button in the finder band, and the hero product drop shadow.

**Observed drift (elevation):** 7 bespoke arbitrary shadows, each used once (`components/home/CategoryShowcase.tsx:81`, `:112`, `components/support/SupportHub.tsx:70`, `components/home/HomeVideos.tsx:185`, `components/force/ForceSpecTable.tsx:36`, `:98`, `components/layout/CookieBanner.tsx:61`) plus one `drop-shadow-[…]` (`components/home/HomeHero.tsx:308`), alongside 22 uses of five Tailwind presets (`shadow` ×5, `-sm` ×1, `-md` ×2, `-lg` ×7, `-xl` ×3, `-2xl` ×4).

## Shapes

Nearly square. Controls, product cards, inputs, dropdowns, the discount price box and modals use a 4px radius; small tags and icon buttons step down to 3px; circles and pills are used for icon buttons on images, the cart counter, carousel arrows, category-tile arrow buttons, tab counts and the hover state of top-nav links. Borders are 1px (2px for selected option chips and the active pager page). Product photography is shown uncropped (`object-contain`) inside Mist or white wells, so the machines' own silhouettes provide the shape language. Category and showcase cards gain a 3px red bar that wipes in along the bottom edge on hover.

The flash-discount frame is the one decorative silhouette: a still 2px Crown Red ring around the card.

### Named Rules
**The Four-Pixel Control Rule.** (inferred) Buttons, inputs, selects, product cards and dropdown panels use a 4px radius (145 uses of `rounded-[4px]`; every Button, Field, Modal and ProductCard). Larger promotional tiles are the main exception (see drift).

**Observed drift (shape):**
- Four radii in use side by side: `rounded-[4px]` ×145, `rounded-[6px]` ×29 (home category and showcase tiles, review cards, welcome overlay, support chat; e.g. `components/home/CategoryShowcase.tsx:81`), `rounded-[3px]` ×28 (e.g. `packages/ui/src/components/Badge.tsx:25`), `rounded-full` ×50; one-offs `rounded-t-[8px]` (`components/product/CategoryListing.tsx:191`) and `rounded-[50%]` (`components/home/HomeHero.tsx:311`).
- The `--radius-zw: 4px` token (`packages/ui/src/theme.css:47`) has 0 uses; every radius is a hard-coded arbitrary value.
- The flash frame ring uses a 6px radius in CSS (`packages/ui/src/theme.css:255`) around a 4px card.

## Components

### Buttons
Square-shouldered, uppercase and solid; they read like labelled switches on a machine panel.
- **Shape:** 4px corners, 1px border slot on every variant (transparent unless outlined).
- **Primary:** Crown Red fill, white 14px semibold uppercase text with +0.025em tracking, 44px tall with 20px side padding (medium). Small is 36px / 12px padding; large is 56px / 28px padding with 16px text (the large size is the most used: 30 of 41 explicit sizes).
- **Hover / Focus:** colour shift only, 150ms (red to Deep, ink to Graphite, white to Sheet Metal). Focus-visible on the public site draws one two-tone ring on every button and link: a 2px ink outline offset 2px with a 2px white halo inside it, so it reads on white, ink and red (`.zw-site :focus-visible` in `theme.css`; the panels keep the 2px Crown Red `.zw-focus` outline). Text fields keep their own border focus; the quantity stepper rings the whole box. Disabled drops to 50% opacity.
- **Dark:** Forge Ink fill. **Light:** white fill with Deep red text, for red or dark backgrounds. **Outline:** white with an Aluminium border that darkens to ink on hover (the most used variant, 23 instances). **Ghost:** transparent, Sheet Metal on hover. **Danger:** white with Deep red text and a Blush border.
- **Card cart button ("Sepete Ekle"):** a separate pattern on product cards: 36px, ink fill that turns Crown Red on hover, 12px bold uppercase, paired with a quantity stepper; it turns emerald for two seconds after adding, and grey Aluminium with "STOKTA YOK" when out of stock.
- **Observed drift:** 13 hand-built uppercase CTA links outside the primitive set their height by padding (`py-3`, `py-3.5`, `py-4`, giving roughly 44–52px) and 9 of them use bold instead of semibold (e.g. `components/home/HomeHero.tsx:276`, `components/force/ForcePage.tsx:142`). Other one-off control heights: header search 40px, footer subscribe 48px (`components/layout/Footer.tsx:105`), pager 40px, card cart 36px (`components/product/ProductCard.tsx:224`). The support chat launcher is a red pill.

### Chips (option selectors)
- **Style:** 4px corners, 2px Hairline border, Iron 14px semibold text, 8px × 16px padding.
- **State:** selected is a 2px Crown Red border on a Crown Red Tint fill with ink text; unavailable is a dashed border with Pewter text. The same red-outline-on-tint selection appears in the quote picker, warranty chooser and payment rows.

### Badges
Small uppercase tags (3px corners, 2px × 8px padding, semibold, wide tracking) in six tones: red (white on Crown Red), grey (Iron on Sheet Metal), green and amber (Tailwind tints with a matching border), dark (white on ink) and outline. The flash-discount badge is a bolder red tag with a flame icon and a small shadow.

### Cards / Containers
- **Corner Style:** 4px for product, event, catalogue, summary and Force cards; 6px for home category tiles (see Shapes drift).
- **Background:** white cards with a Mist image well; category tiles in Sheet Metal that turn white on hover; dark category cards in Forge Ink.
- **Shadow Strategy:** none at rest; `shadow-lg` or a tile lift on hover (see Elevation & Depth).
- **Border:** 1px Hairline.
- **Internal Padding:** 16px (12px compact), 20px for summary and event cards.
- **Product card anatomy:** square image well with the product photo at `object-contain` (zooms to 105% on hover), favourite heart top right, discount or flash tag top left, an ink "STOKTA YOK" strip across the image bottom when out of stock; then SKU in 11px uppercase grey, the name in Barlow Condensed (turns red on hover), up to three highlights with red dot bullets, price block, stepper and cart button pinned to the bottom.

### Inputs / Fields
- **Style:** white field, 1px border (Brushed Steel on the public site for 3:1 contrast; Aluminium in the admin panel), 4px corners, 10px × 12px padding, 14px Inter ink text (16px below `sm` on the public site), Pewter placeholder; about 42px tall. The public site gets this look through `SiteFieldStyle` in its providers; panels keep the default. Labels sit above in 12px semibold uppercase Steel with a red asterisk for required fields; hints are 12px Brushed Steel, errors 12px Crown Red.
- **Focus:** border turns Crown Red with a 1px red ring; no glow.
- **Error / Disabled:** errors are shown as red text under the field and tied to it (`aria-invalid`, `aria-describedby`, wired by `FormRow error`); on the public site the field border turns Crown Red. Site forms use `useFormErrors` with `FormErrorSummary` (one announced summary at the top, focus to the first invalid field). Disabled fields fill with Sheet Metal. Checkboxes and radios are native with a red accent colour.
- **Observed drift:** the footer newsletter field and the search page field are 48px tall and focus to an ink border with a 1px ink ring instead of red (`components/layout/Footer.tsx:101`, `app/(site)/arama/page.tsx:62`).

### Navigation
- **Desktop header:** 14px semibold Iron links that darken on hover; the open menu's link sits in a Sheet Metal pill. FORCE is the exception: Barlow Condensed 17px bold in Crown Red, linking straight to `/force` (its `tracking-[0.08em]` does not render; see type drift). Right side: a bordered search button showing "Ara" and a ⌘K hint, then dealer, cart (with a red count bubble) and account icons with Sheet Metal hover squares.
- **Mega menu:** opens downward with a clip-path reveal (420ms, `cubic-bezier(0.22, 1, 0.36, 1)`), content fades and rises 10px after 90ms, height animates when switching menus, and closes upward in 220ms. Active group and category rows use a Sheet Metal fill with a chevron; the right pane lists up to nine products as small cards.
- **Mobile drawer:** a white sheet from the left with a list of 16px semibold rows split by hairlines, chevrons that rotate when opened, and FORCE in red Barlow Condensed at the top.
- **Breadcrumbs:** 12px Brushed Steel links separated by chevrons; the current page in semibold ink.
- **Tabs:** text tabs on a hairline rail; the active tab gets a 2px Crown Red underline and ink text, the others Brushed Steel.

### Flash-Discount Frame (signature)
Product cards at 25% off or more are wrapped in `FlashFrame`: a still 2px Crown Red ring (radius 6px around the 4px card) beside the "Flaş İndirim %X" badge. The earlier flowing gradient and rising flame tongues were removed in December 2026 (speed and calm; the owner may bring them back).

### Dark Bands and Hero (signature)
The home hero is a full-bleed slideshow (up to five slides) over a darkened workshop photo or brushed steel, with a 68px uppercase headline, red-check feature chips, a red primary and a white-outline secondary button, and numbered slide tabs with a red progress line. Below it, a Gunmetal trust strip shows the eight large Barlow figures ("12 taksit", "₺5.000") with their labels in a still grid (two columns on phones, four from 1024px) separated by hairlines. The hero control strip holds a pause/play button beside the arrows. The Force strip and Hot Sale strip reuse the brushed-steel background with a giant outlined series word behind white product cards.

**Motion and reduced motion.** Every keyframe animation in `globals.css` and `theme.css` sits behind a `prefers-reduced-motion` guard: the hero no longer auto-rotates (its pause button is hidden with `motion-reduce:hidden`), the mega menu opens in 1ms and Force scroll fades are skipped. The hero's endless loops (embers, float, glow) and the photo zoom run only on the visible slide while the hero is on screen and not paused. Two components also check the media query in script (`ScrollRow` jumps instead of smooth-scrolling; `force-motion`). Tailwind hover transitions are not guarded: 11 image zooms (`group-hover:scale-105/110/125`), 5 hover lifts (`hover:-translate-y-1`) and the Skeleton pulse run regardless; the hero's pause button is the only `motion-reduce:` variant in the public tree.

**Focus (fixed 2026-12-03):** the site no longer depends on opting into `.zw-focus`; the global two-tone ring covers raw `<button>` and `<Link>` elements too (drawer, card favourite, stepper buttons). Dialogs (Modal, search, mobile drawer, welcome) share `useDialogFocus`.

**Touch (fixed 2026-12-03):** on coarse pointers (`pointer-coarse:` variant) header icons, drawer rows and close, card favourite, quantity stepper, cart remove, footer links and contact phone links get a 44px hit area while the visible glyph keeps its size; mouse layouts are unchanged. Below 640px the header closes its gaps and lets the Menü and account hit areas reach into the side padding so 44px icons fit at 320px. Mega menus open on first tap (title second tap navigates), and the product mega menu starts with a "Tümünü Gör" link to the section page.

## Do's and Don'ts

### Do:
- **Do** take colour from the `zw-red` and `zw-grey` tokens: Crown Red (#b82429) for the main action and price emphasis, Deep (#931d21) for its hover, Forge Ink (#141619) for text and dark fills.
- **Do** set page and section headlines in Barlow Condensed bold uppercase, and keep product names in their catalogue case.
- **Do** use the Button primitive (6 variants, 36/44/56px) for actions and the Field primitives for forms, so focus rings and the 4px corner come with them.
- **Do** separate light surfaces with 1px Hairline (#e2e5e8) borders and keep cards flat until hover.
- **Do** show product photos whole with `object-contain` on Mist or white wells.
- **Do** put any new keyframe animation behind a `prefers-reduced-motion` guard, as every existing one is.
- **Do** mark selection with a Crown Red border on a Crown Red Tint fill, as option chips and pickers do.

### Don't:
- **Don't** introduce a second brand hue; outside the red and grey scales only emerald and amber appear, and only for success and warning.
- **Don't** add new arbitrary radii, font sizes, letter-spacings or one-off shadows; the drift lists above record the existing ones for later cleanup.
- **Don't** add sparks, blinking lines, counters, sequence numbers, "scroll" prompts, glows, reflections, gradient text or outlined background words to the Force page; it stays plain with a soft fade on scroll (owner decisions K-114, K-115).
- **Don't** crop news images or give one news card a headline treatment; news cards are uniform (K-43).
- **Don't** apply the public site's look to the technical-service panel, which keeps its own palette (K-131).
