---
name: Babana Go
colors:
  surface: '#f8f9ff'
  surface-dim: '#cbdbf5'
  surface-bright: '#f8f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#eff4ff'
  surface-container: '#e5eeff'
  surface-container-high: '#dce9ff'
  surface-container-highest: '#d3e4fe'
  on-surface: '#0b1c30'
  on-surface-variant: '#3f4943'
  inverse-surface: '#213145'
  inverse-on-surface: '#eaf1ff'
  outline: '#6f7a73'
  outline-variant: '#bec9c1'
  surface-tint: '#056c4d'
  primary: '#00543b'
  on-primary: '#ffffff'
  primary-container: '#0b6e4f'
  on-primary-container: '#98edc6'
  inverse-primary: '#83d7b1'
  secondary: '#466556'
  on-secondary: '#ffffff'
  secondary-container: '#c5e8d5'
  on-secondary-container: '#4a695a'
  tertiary: '#793230'
  on-tertiary: '#ffffff'
  tertiary-container: '#974946'
  on-tertiary-container: '#ffd1ce'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#9ff4cc'
  primary-fixed-dim: '#83d7b1'
  on-primary-fixed: '#002115'
  on-primary-fixed-variant: '#005139'
  secondary-fixed: '#c8ead7'
  secondary-fixed-dim: '#adcebc'
  on-secondary-fixed: '#022115'
  on-secondary-fixed-variant: '#2f4d3f'
  tertiary-fixed: '#ffdad7'
  tertiary-fixed-dim: '#ffb3af'
  on-tertiary-fixed: '#3d0508'
  on-tertiary-fixed-variant: '#77302e'
  background: '#f8f9ff'
  on-background: '#0b1c30'
  surface-variant: '#d3e4fe'
  vip-yellow: '#FACC15'
  alert-red: '#D62828'
  slate-dark: '#0F172A'
  slate-border: '#E2E8F0'
typography:
  display-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 44px
    fontWeight: '700'
    lineHeight: 52px
    letterSpacing: -0.02em
  display-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.015em
  headline-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 26px
    fontWeight: '700'
    lineHeight: 34px
    letterSpacing: -0.015em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  title-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 26px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
  label-lg:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 14px
    letterSpacing: 0.03em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.5rem
  gutter-mobile: 1rem
  margin: 2rem
  margin-mobile: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
---

## Brand & Style

This design system supports a modern, trustworthy, and approachable carpooling web application. The target audience spans everyday commuters, intercity travelers, verified drivers, and platform administrators who value clarity, speed, and safety. The interface should evoke confidence, warmth, and effortless mobility—balancing friendly, human-centered travel imagery with crisp, reliable transactional clarity.

The visual language follows a **Corporate / Modern** foundation blended with a **clean hybrid card style**:
- **Airy, structured surfaces:** Generous whitespace, well-proportioned cards, and clear typographic hierarchy keep complex trip details (routes, departure times, seat counts, and deposits) scannable at a glance.
- **Dynamic transactional accents:** High-contrast pricing, status badges, and interactive filters stand out immediately without overwhelming the neutral canvas.
- **Dual-theme parity:** Full support for both Light and Dark modes, controlled via a persistent theme toggle in the top navigation bar, ensuring comfortable legibility in any lighting condition.

## Colors

The palette is anchored by neutral whites, slates, and deep anthracite, allowing **Emerald Green (`#0B6E4F`)** to act as a decisive, unmistakable signal for primary actions (such as "Réserver ce trajet", "Rechercher", and "Publier"). Emerald green should never flood entire pages; it is reserved for primary CTAs, active navigation states, and key route indicators.

- **Light Mode:** Clean white (`#FFFFFF`) serves as the primary card and surface background, paired with subtle off-white/slate-tinted canvases (`#F8FAFC`), `#E2E8F0` dividers, `#64748B` secondary text, and `#0F172A` for primary headings and high-contrast body copy.
- **Dark Mode:** Deep anthracite (`#0F172A`) forms the primary canvas, elevated by dark slate card surfaces (`#1E293B`), subtle `#334155` borders, `#94A3B8` secondary text, and `#F8FAFC` primary text. Emerald green (`#0B6E4F`) remains the primary action accent, adjusted slightly for hover/focus states to maintain WCAG AA contrast.
- **Semantic & Named Accents:**
  - **VIP & Ratings (`#FACC15`):** Used exclusively for star ratings, VIP/Premium driver badges, and visibility-boost highlights.
  - **Alerts & Disputes (`#D62828`):** Used for error states, account suspension indicators, and "Signaler un problème" dispute actions.

## Typography

**Plus Jakarta Sans** is used for all display and heading levels, bringing a warm, geometric, and contemporary character to hero banners, route titles, and section headers. **Inter** is used for body copy, form inputs, pricing figures, and compact UI labels, ensuring crisp legibility across dense trip cards, chat threads, and administrative tables.

- **Pricing & Numeric Emphasis:** Trip prices, seat counts, and deposit percentages should use `tabular-nums` in Inter (`title-md` or `headline-sm` weight 700) so columns and card rows align cleanly.
- **Responsive Scaling:** Display and large headline tokens automatically step down to their `-mobile` counterparts below `768px` to preserve breathing room on small viewports.

## Layout & Spacing

The layout uses a **12-column fluid grid** constrained to a `1280px` maximum container width, centered on desktop viewports.

- **Desktop (`>= 1024px`):** 12 columns with `1.5rem` (`24px`) gutters and `2rem` (`32px`) outer margins. Trip search results and driver dashboards use multi-column splits (e.g., 8-column main content + 4-column sticky booking or filter sidebar).
- **Tablet (`768px - 1023px`):** 8 columns with `1.5rem` gutters. Sidebars stack below primary route details, and authentication split-views transition to a centered single card.
- **Mobile (`< 768px`):** 4 columns with `1rem` (`16px`) gutters and `1rem` outer margins. Horizontal search bars stack vertically into compact filter fields, and navigation collapses into a clean mobile drawer with the Light/Dark theme toggle remaining accessible.

## Elevation & Depth

Visual hierarchy relies on **tonal surface layering** paired with **low-contrast outlines** and **subtle ambient shadows** in Light Mode:

- **Light Mode:** Cards sit on `#FFFFFF` over a `#F8FAFC` canvas, separated by `1px solid #E2E8F0` borders and a soft ambient shadow (`0 4px 16px -2px rgba(15, 23, 42, 0.06)`). Interactive hover states gently lift the shadow and shift the border toward `#CBD5E1`.
- **Dark Mode:** Shadows are minimized in favor of tonal elevation. Base canvas `#0F172A` steps up to `#1E293B` for cards and `#334155` for elevated dropdowns or modals, framed by `1px solid rgba(255, 255, 255, 0.08)` ghost borders.
- **Modals & Sticky Bars:** Top navigation bars and booking action bars use a subtle backdrop blur (`backdrop-filter: blur(12px)`) with semi-transparent surface fills (`rgba(255, 255, 255, 0.9)` in Light, `rgba(15, 23, 42, 0.9)` in Dark) to maintain context while scrolling.

## Shapes

A **Rounded (`roundedness: 2`)** shape language balances modern friendliness with structured clarity:
- **Standard UI (`0.5rem` / `8px`):** Applied to buttons, form inputs, and dropdowns.
- **Cards & Containers (`1rem` / `16px`):** Applied to trip cards, driver profile blocks, chat panels, and modals (`rounded-lg`).
- **Pills & Badges (`9999px`):** Status badges (En attente, Acceptée, VIP, Premium), filter chips, and user avatars use full pill or circular rounding to stand apart from rectangular structural cards.

## Components

- **Buttons:**
  - *Primary:* Solid `#0B6E4F` fill with `#FFFFFF` text (`label-lg`), `0.5rem` radius, and `0.75rem 1.5rem` padding. Used for "Réserver ce trajet", "Rechercher", and "Valider".
  - *Secondary:* Transparent fill with `1px solid #E2E8F0` (Light) or `#334155` (Dark) border and `#0F172A` / `#F8FAFC` text.
  - *Destructive / Dispute:* Outlined or subtle tinted `#D62828` fill (`rgba(214, 40, 40, 0.1)`) with `#D62828` text for "Signaler un problème" or account suspension.
- **Trip Cards:** Airy `1rem` rounded containers with `1.5rem` internal padding. Top row displays departure/arrival cities, time, and a bold emerald or dark-slate price tag. Middle row shows driver avatar, verified checkmark, star rating (`#FACC15`), and VIP/Premium pill badge if active. Bottom row highlights remaining seats and deposit percentage.
- **Chips & Status Badges:** Compact `label-md` pills. VIP/Premium badges use `#FACC15` background with `#0F172A` text. Reservation statuses use semantic tints: Emerald (`Acceptée`), Amber/Yellow (`En attente`), Red (`Refusée` / `Annulée`).
- **Input Fields & Search Bar:** `0.5rem` rounded inputs with `1px` neutral borders, clear focus rings in `#0B6E4F`, and leading icons for Departure, Arrival, Time, and Max Price filters.
- **Lists, Checkboxes & Radio Buttons:** Clean list rows separated by `1px` dividers for bookings and admin queues. Checkboxes and radios use `#0B6E4F` active fills with `0.25rem` radius for checkboxes.
- **Integrated Chat & Rating Modals:** Split-panel or drawer chat with distinct passenger (emerald-tinted) and driver (neutral slate) message bubbles, plus a 5-star (`#FACC15`) interactive rating modal.