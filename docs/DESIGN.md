# DESIGN.md — continuousintelligence.ai Design System Specification

> **Purpose.** A drop-in design system specification for building new pages and products that look and feel exactly like **https://www.continuousintelligence.ai/** (xLM · Continuous Intelligence). Written for designers, developers and AI coding agents (Cursor, Next.js + Tailwind CSS v4).
>
> **Sources.** Compiled from the verified study of all 213 pages of continuousintelligence.ai (captured 15–18 Dec 2026 at desktop 1440px and mobile 390px): the site's compiled Tailwind v4 CSS and `:root` variables, Playwright computed styles, hover captures, full-page and section screenshots, and the FreeTrial2026 / brand-section studies. Cross-checked against the native site chrome (announcement bar, glass header, footer, `@theme` tokens) reproduced in the consulting-accelerator mockup `index3.html`.
>
> **Conventions.** Every value below was read from the site's own CSS, markup or computed styles. Items marked **(guidance)** are recommendations that improve on, or deliberately simplify, the live site (for example accessibility fixes and the owner's preference for light-only pages). Items marked **(approx)** were converted from `lab()`/`oklab()` computed colours.
>
> **Native stack of the source site:** Next.js (App Router) on Vercel · Tailwind CSS v4 · shadcn/ui-style CSS variables · lucide icons · Sanity CMS images · General Sans (self-hosted variable font).

---

## Contents

1. [Brand & Aesthetic Philosophy](#1-brand--aesthetic-philosophy)
2. [Color Palette & Semantic Tokens](#2-color-palette--semantic-tokens)
3. [Typography System](#3-typography-system)
4. [Layout, Grid & Spacing Rhythm](#4-layout-grid--spacing-rhythm)
5. [Elevation, Borders & Radii](#5-elevation-borders--radii)
6. [Core Component Patterns](#6-core-component-patterns)
7. [Iconography, Imagery & Visual Craft](#7-iconography-imagery--visual-craft)
8. [Motion & Interactivity Principles](#8-motion--interactivity-principles)
9. [Copy, Tone & Trust Guardrails](#9-copy-tone--trust-guardrails)
10. [Quick-Start CSS Tokens Block](#10-quick-start-css-tokens-block)
11. [Do / Don't Checklist](#11-do--dont-checklist)
- [Appendix A — Tailwind class recipes](#appendix-a--tailwind-class-recipes-copied-from-the-live-site)
- [Appendix B — Source files & known site inconsistencies](#appendix-b--source-files--known-site-inconsistencies)

---

## 1. Brand & Aesthetic Philosophy

**What the brand is.** Continuous Intelligence (xLM) sells "Agentic AI for GxP" to regulated life-sciences teams: validation (cIV), temperature mapping (cTM), environmental monitoring (cEMS), audits (cIGA), predictive maintenance (cPdM) and RPA (cRPA), plus task-specific GxP agents. The audience is QA / RA / CSV / validation leaders, quality and IT heads, and channel partners. The design has to earn **trust from compliance-minded buyers** while feeling like a modern, premium software brand.

**The look in one sentence.** A warm, light canvas with crisp white surfaces, one confident navy for action, emerald as the "verified / success" accent, very large tight General Sans headlines with a coloured final line, pill controls, hairline slate borders and soft, almost invisible shadows.

### Core principles

1. **Light-mode first.** The page canvas is warm off-white `#f5f4f2`; elevated surfaces (cards, panels, product windows) are pure `#ffffff`. The site ships light only: no `prefers-color-scheme` / dark-mode rules exist in its CSS.
2. **Light-only default (guidance).** Keep every section light. The live site does contain a few dark moments (the home page storytelling slide on `#020618`, dark video on phones) and one sage band (`#e8ede3`), but for new work **do not add dark sections or dark bands on light pages unless explicitly requested**. Dark footer tokens (`#0f172a`) are defined on the site but unused; the real footer sits on the page canvas.
3. **One dominant action colour.** Navy `#003296` is the only fill used for primary buttons and links-on-hover. Emerald `#06c286` is an accent for checks, success and accent words, not a second button colour.
4. **Editorial, centred section grammar.** Almost every section opens with the same centred stack: small eyebrow pill → very large two-line heading (line 1 ink, line 2 accent colour) → grey lead paragraph → content → CTA. Variety comes from the composition *under* the heading, not from moving the heading around.
5. **Restraint.** Gradients are rare and subtle (tint-to-transparent card washes). Depth comes from 1px `#e2e8f0` borders and `shadow-sm`, not glows. Generous whitespace separates sections instead of divider lines.
6. **Show the real product.** Product storytelling uses HTML/CSS-built UI (browser-style windows, protocol tables, dashboards, status chips, audit lines) rather than stock photos or abstract "AI" art.
7. **Human-made clarity (guidance).** Each section should have one clear idea and its own composition. Avoid templated repetition (identical icon-in-circle card grids, effects on every section) and gimmicky interactions; crafted detail beats decoration.

---

## 2. Color Palette & Semantic Tokens

### 2.1 Brand navy (primary)

| Token | Hex | RGB | Role |
|---|---|---|---|
| `brand-blue-50` | `#e6ebff` | rgb(230, 235, 255) | Eyebrow pill background, active mobile-menu item, soft tint panels |
| `brand-blue-100` | `#ccd7ff` | rgb(204, 215, 255) | Icon-tile borders, soft borders, highlighted calendar-style tiles |
| `brand-blue-200` | `#99b0ff` | rgb(153, 176, 255) | Eyebrow pill border (used at 50% alpha), hover border on cards |
| `brand-blue-300` | `#6689ff` | rgb(102, 137, 255) | Pills / progress accents |
| `brand-blue-400` (`--brand-blue-light`) | `#3362ff` | rgb(51, 98, 255) | Light interactive blue accents |
| **`brand-blue-500`** (`--brand-blue`) | **`#003296`** | rgb(0, 50, 150) | **Primary button fill, links, active tab/step, accent headline line, stat numbers, form focus** |
| **`brand-blue-600`** (`--brand-blue-dark`) | **`#002878`** | rgb(0, 40, 120) | **Hover fill of primary buttons, eyebrow pill text, nav/link hover text, footer link hover** |
| `brand-blue-700` | `#001e5a` | rgb(0, 30, 90) | Deep text on blue tints |
| `brand-blue-800` | `#00143c` | rgb(0, 20, 60) | Deepest navy |
| `brand-black` (`--brand-black`) | `#000a1e` | rgb(0, 10, 30) | Defined; rarely visible |

### 2.2 Brand emerald (accent / success)

| Token | Hex | RGB | Role |
|---|---|---|---|
| `brand-green-50` | `#e6f9f3` | rgb(230, 249, 243) | Success / signed status pill background, green icon tiles |
| `brand-green-100` | `#ccf3e7` | rgb(204, 243, 231) | Green icon-tile borders |
| `brand-green-200` | `#99e7cf` | rgb(153, 231, 207) | Tints |
| `brand-green-300` | `#66dbb7` | rgb(102, 219, 183) | Tints |
| `brand-green-400` (`--brand-green-light`) | `#33cf9f` | rgb(51, 207, 159) | Tints |
| **`brand-green-500`** (`--brand-green`) | **`#06c286`** | rgb(6, 194, 134) | **Accent headline words, check icons, success ticks, progress, dots** (decorative / large only) |
| `brand-green-600` (`--brand-green-dark`) | `#059b6b` | rgb(5, 155, 107) | Icons / large text on light backgrounds |
| **`brand-green-700`** | **`#047450`** | rgb(4, 116, 80) | **Emerald for any normal-size text** (status labels such as "Signed") |
| `brand-green-800` | `#024d35` | rgb(2, 77, 53) | Deepest green |

### 2.3 Neutrals & surfaces

| Role | Token / class | Hex | RGB | Notes |
|---|---|---|---|---|
| **Page canvas** | `--background`, `bg-background` | **`#f5f4f2`** | rgb(245, 244, 242) | Warm off-white; forced on `body` |
| **Card / elevated surface** | `--card` | **`#ffffff`** | rgb(255, 255, 255) | White cards and product windows; FreeTrial2026 sections also use white as a section background |
| Subtle surface | `slate-50` | `#f8fafc` | rgb(248, 250, 252) | Inactive tabs, secondary-button hover, alternating FreeTrial2026 section background (≈ `#f8fafc`, approx) |
| Muted surface | `slate-100` | `#f1f5f9` | rgb(241, 245, 249) | Inline icon pill in headings, neutral status chips, segmented controls |
| Default foreground | `--foreground` | `#0a0a0a` | rgb(10, 10, 10) | `body` text colour |
| **Heading ink** | `text-slate-900` | **`#0f172b`** | rgb(15, 23, 43) | All headings, card titles (fallback token `#0f172a`) |
| Strong body / labels | `slate-700` | `#314158` | rgb(49, 65, 88) | Form labels, tag chips |
| **Lead paragraph** | `slate-600` | **`#45556c`** | rgb(69, 85, 108) | Hero and section leads, CTA descriptions |
| Secondary / card text | `slate-500` | `#62748e` | rgb(98, 116, 142) | Card descriptions, footer links, meta (see contrast note) |
| Muted label / placeholder | `slate-400` | `#90a1b9` | rgb(144, 161, 185) | Placeholders, tiny labels — fails contrast; avoid for readable text |
| Nav link (idle) | `--muted-foreground` | `#737373` | rgb(115, 115, 115) | Header nav; hover → `#0a0a0a` |
| **Border** | `slate-200` | **`#e2e8f0`** | rgb(226, 232, 240) | Card and panel hairlines (often at 60–80% alpha) |
| Soft border | `slate-100` | `#f1f5f9` | rgb(241, 245, 249) | Inner wells |
| Control border | `slate-300` | `#cad5e2` | rgb(202, 213, 226) | Secondary / outline button border |
| shadcn fallback border | `--border`, `--input` | `#e5e5e5` | rgb(229, 229, 229) | Default border colour variable |
| Dark slide base | `slate-950` | `#020618` | rgb(2, 6, 24) | Home storytelling slide only — not for new light pages |
| Sage band | — | `#e8ede3` | rgb(232, 237, 227) | Home testimonial band only |

### 2.4 Secondary tints (section / step colour fields)

| Tint | Hex | Use |
|---|---|---|
| Step card blue | `#edf2fc` (approx) | Home "How We Work" step card, blue→slate-50 wash |
| Step card green | `#ebf8f2` (approx) | Step card, emerald→slate-50 wash |
| Step card amber | `#fffbeb` (`amber-50`) | Step card, amber→slate-50 wash |
| Blue-50 | `#e6ebff` | Eyebrow pills, active nav item on mobile |
| Green-50 | `#e6f9f3` | Success chips, green icon tiles |

### 2.5 Accent headline colours (signature)

Headings are two or three lines; the final line takes one accent colour.

| Accent | Hex | Example use on site |
|---|---|---|
| Navy | `#003296` | "Stay Inspection-Ready." |
| Emerald | `#06c286` | "Work", "Compares" |
| Slate | `#62748e` | "Across GxP Operations" |
| Orange | `#dd7400` (`amber-600`; renders ≈ `#e17100`) | "Industry Leaders" |
| Violet | `#7f22fe` (`violet-600`) | "Industry Experts" |

Product accents on FreeTrial2026: cIV blue, cTM green, cIGA purple.

### 2.6 Status / semantic colours

| Role | Hex | Notes |
|---|---|---|
| **Announcement bar** | **`#2563eb`** (rgb(37, 99, 235)) | `bg-[var(--color-announcement-bg,#2563eb)]`, white text. Note: this azure is not a brand-navy token. |
| Success | `#06c286` icons · `#047450` text · bg `#e6f9f3` | Checks, "Signed", "Trial complete" |
| In review / info | text `#003296` · bg `#e6ebff` (site also uses `#155dfc` / `#1e40af` in inline stats) | Neutral-blue status |
| Warning | `#f99c00` (`amber-500`), text `#dd7400` | Flagged points in charts |
| Destructive / error | `#e40014` (`--destructive`) | Defined token |
| Blog number chip | `#9810fa` (`purple-600`) | Blog index only |
| Focus ring (site default) | `#a1a1a1` (`--ring`, 50% mix) | Weak contrast — see 6.4 focus guidance |
| Hero glow | `rgba(99, 102, 241, 0.15)` | Radial indigo glow behind art; use sparingly |

### 2.7 Contrast reference (measured on the live site)

| Pair | Ratio | Verdict |
|---|---|---|
| White on `#003296` | 11.07:1 | Pass AAA |
| `#0f172b` on `#f5f4f2` | 16.2:1 | Pass AAA |
| `#45556c` on `#f5f4f2` | 6.9:1 | Pass AA |
| `#62748e` on `#f5f4f2` | 4.33:1 | Just under AA for small text |
| `#90a1b9` on white | 2.63:1 | Fail |
| `#06c286` on white | 2.32:1 | Fail (even large text) |
| `#059b6b` on white | 3.55:1 | Large text / icons only |
| `#047450` on white | 5.80:1 | Pass AA |

**(guidance) Accessibility rules for new work:** body and secondary text at `#45556c` or darker; `#62748e` only at ≥14px on white; never `#90a1b9` for readable text; emerald text always `#047450`; white text on green only on a `#047450` fill; minimum 12px type; visible 2px `#003296` focus outline.

---

## 3. Typography System

### 3.1 Families

| Role | Family | CSS |
|---|---|---|
| **Display / headings** | **General Sans** (variable, weights 300–900 observed) | `--font-general-sans`; class `font-heading` |
| **Body / UI** | System UI stack | `ui-sans-serif, system-ui, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji"` |
| **Mono accents** | System monospace | `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace` — record IDs, timestamps, audit lines, STEP labels, micro-captions |

Notes:
- Geist and Geist Mono are loaded by the site but no visible text uses them; body computes to the system stack.
- Optional body alternative **(guidance)**: Inter is an acceptable fallback if a consistent cross-platform body face is wanted; the native look is the system stack.
- Blog article headings use the system stack on the live site — an inconsistency; use General Sans for headings everywhere in new work.
- General Sans is available from Fontshare (`https://api.fontshare.com/v2/css?f[]=general-sans@1&display=swap`). The Fontshare web CSS tops out at weight 700; the native site self-hosts the variable font and renders headings at **800**. Load the variable font (or 800 static) to match; a mockup workaround was `-webkit-text-stroke: 0.012em currentColor` on `h1/h2.font-heading`.

### 3.2 Type scale (desktop 1440 / mobile 390)

| Style | Font | Desktop size / line-height | Mobile | Weight | Letter-spacing | Colour |
|---|---|---|---|---|---|---|
| **H1 Hero** | General Sans | 72px / 79.2px (1.1) | 26px / 28.6px | 800 | -0.05em (-3.6px) | `#0f172b` + accent line |
| H1 Hero (FreeTrial2026) | General Sans | 72px / 75.6px (1.05) | — | 800 | -0.05em | `#0f172b` |
| **H2 Section** | General Sans | 72px / 75.6px (1.05) | 26px / 27.3px | 800 | -0.05em | `#0f172b` + accent line |
| H2 Section (FreeTrial2026) | General Sans | 60px / 63px (1.05) | — | 800 | -0.05em (-3px) | `#0f172b` + accent line |
| Display (home dark slide) | General Sans | 120px / 108px (0.9) | 31.2px | 900 | -6px | `#ffffff` |
| Giant ghost numeral | General Sans | 148px / 222px | — | 900 | -7.4px | pale blue-grey |
| Stat number | General Sans | 44px / 48.4px | — | 800 | -2.2px | `#0f172b` / `#003296` |
| Stage / phase title | General Sans | 36px / 40px | — | 700 | -0.9px | `#0f172b` |
| Sub-heading | General Sans | 30px / 36px | — | 700 | -0.75px | `#0f172b` |
| **H3 Card title** | General Sans | 24px / 32px | 20px / 28px | 700 | normal | `#0f172b` |
| Card title (FreeTrial2026) | General Sans | 20px / 25px | — | 700 | -0.5px | `#0f172b` |
| H3 small | General Sans | 18px / 28px | — | 700 | -0.45px | `#0f172b` |
| H4 footer column | System | 14px / 20px | — | 700 | normal | `#0f172b` |
| **Eyebrow pill** | System | 14px / 20px (12px < `sm`) | 12px | 500 | normal | `#002878` on `#e6ebff` |
| Uppercase micro-label | System / mono | 11–12px / 16px | — | 600–700 | 0.05em–0.2em, uppercase | `#90a1b9` / muted blue-grey |
| **Body lead** | System | 18px / 29.25px (1.625) | 14px / 22.75px | 400 | normal | `#45556c` |
| **Body default** | System | 16px / 24px | — | 400 | normal | `#0a0a0a` / `#314158` |
| Body small (cards) | System | 14px / 22.75px | — | 400 | normal | `#62748e` |
| **Caption** | System | 12px / 16px | — | 400–500 | normal | `#62748e` |
| Micro (badges, mockup UI) | System | 10–11px | — | 500–700 | — | varies — avoid below 12px in new work |
| Button md | System | 14px / 20px | — | 500 (FreeTrial2026 primary: 600) | normal | — |
| Button lg | System | 16px / 24px | 14px | 500 | normal | — |
| Nav link | System | 14px / 20px | — | 500 | normal | `#737373` → `#0a0a0a` |
| Footer link | System | 12px (`text-xs`) | — | 400 / 500 | normal | `#62748e` → `#002878` |
| Form label | System | 13px / 20px | — | 500 | normal | `#314158` |
| Form input | System | 15px | — | 400 | normal | `#0f172b`, placeholder `#90a1b9` |

### 3.3 Responsive heading ladder

Native H1/H2 classes: `text-[clamp(1.625rem,5vw,1.875rem)] sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-extrabold tracking-tighter`

| Breakpoint | < 640 | sm ≥ 640 | md ≥ 768 | lg ≥ 1024 | xl ≥ 1280 |
|---|---|---|---|---|---|
| H1 / H2 size | 26–30px (clamp) | 36px | 48px | 60px | 72px |

FreeTrial2026 section headings top out at 60px. **(guidance)** 60px section headings give a calmer, more editorial page; 72px matches the home page.

### 3.4 Signature typographic motifs

- **Two-line centred heading**, line 1 in ink `#0f172b`, line 2 in one accent colour. Ultra-tight tracking (-0.05em), weight 800, `text-balance`.
- **Inline icon pill** inserted mid-headline between two words (e.g. "Package Your [cube] Practice."): `inline-flex … h-[1.1em] min-w-[1.8em] px-3 py-1 sm:px-4 sm:py-2 bg-slate-100 rounded-full border border-slate-200/60 shadow-sm`, holding a lucide icon in the accent colour. About 90×56px on desktop.
- **Eyebrow pill** above every section heading (see 6.5).

---

## 4. Layout, Grid & Spacing Rhythm

### 4.1 Containers

| Container | Width | Use |
|---|---|---|
| **Default content** | **1200px** (`max-w-[1200px]`) | Most sections, CTA card, footer |
| Header / wide | 1280px (`max-w-7xl`) | Header inner row, wide grids |
| Extra wide | 1400px | Contact page, some FreeTrial2026 widths |
| Hero product window | 1024px | FreeTrial2026 hero window |
| Text measures | 672px (`max-w-2xl`), 768px, 896px | Centred leads and intros |

**Horizontal padding:** 32px on desktop (`sm:px-6 lg:px-8` on 1200px containers; header `px-3 sm:px-6 lg:px-8`); 16–20px on mobile (`px-4` / `px-5`).

### 4.2 Vertical rhythm

- **Spacing base:** 4px (Tailwind `--spacing: .25rem`).
- **Section padding (standard marketing pages):** 64px mobile (`py-16`) → 80px `sm` (`py-20`) → **96px** desktop (`py-24`).
- **Section padding (FreeTrial2026):** **112px** top and bottom; hero **160px** top / 80px bottom.
- **Section header stack:** eyebrow pill (`mb-4` = 16px) → heading → 16–24px → lead paragraph (max-width 672px, centred).
- **Card padding:** 24px (`p-6`), 32px at `lg` (`lg:p-8`).
- **Grid gaps:** 24px in 3-column card grids; 32px between larger blocks.

### 4.3 Grids & composition

- 3-column card grids (cards ≈ 291–384px, 24px gaps); 2-column splits (text/steps left, product window right; blog cards 42/58); 4-column team grid.
- Inside a section, never more than two ideas side by side.
- Centred headings with a changing composition below: product window, three cards, steps + record panel, pinned roadmap, fanned documents.
- Separation between sections comes from whitespace and (on FreeTrial2026) sections stacking like sheets with a soft top-edge shadow `0 -4px 16px -8px rgba(0,0,0,0.06)` — almost no divider lines.

### 4.4 One-glance viewport discipline (guidance)

Design each major section so its heading, lead and core visual can be understood in one desktop viewport (1440×900) without hunting. The live site's pages are long scroll stories (home ≈ 16.6k px tall at 1440), which is not a target for new pages; keep pages purposeful and each section self-explanatory.

### 4.5 Breakpoints

| Name | Width | Behaviour |
|---|---|---|
| Mobile (design target) | **390px** | Header → logo + hamburger (header 65px tall); announcement wraps to 2 lines; headings 26px; leads 14px; cards stack; hero buttons full width; no horizontal overflow |
| `sm` | 640px | Section padding 80px |
| `md` / tablet | 768px | Two-column layouts begin |
| `lg` | 1024px | Desktop nav; header 80px tall; section padding 96px |
| Desktop (design target) | **1440px** | Full layout, 1200px container |
| `xl` | 1280px | Headings reach 72px |
| Height queries | max-height 780–920px at ≥1024px width | Compact-laptop tuning on the live site |

Header offset: main content is padded by announcement height (≈40px, `--ann-h`) + header height (64px mobile / 80px desktop).

---

## 5. Elevation, Borders & Radii

### 5.1 Radii

Base `--radius: 0.625rem` (10px). `rounded-xl` = `calc(var(--radius) + 4px)` = **14px**.

| Radius | Use |
|---|---|
| 4px | Tiny elements |
| 6–8px | Small inner UI (URL pill, sidebar items, document sheets) |
| **10px** | **Inputs, form submit, cookie-banner buttons, inner "image wells"** |
| 12px | Feature tiles; CTA card on mobile (`rounded-xl`) |
| **14px** | **Primary cards, blog cards, product windows** (most common card radius; 32 uses on home) |
| 16px | Panels, mega-menu, CTA card on desktop (`sm:rounded-2xl`) |
| **18px** | **FreeTrial2026 cards, step cards and hero tiles** |
| 16–20px top only | Tab strips, image tops |
| 24px | Large panels |
| **9999px** | **All buttons, badges, chips, eyebrow pills, nav pill** (most common radius overall) |
| 50% | Avatars, dots, check circles |

### 5.2 Borders

- Default hairline: **1px `#e2e8f0`** (often `border-slate-200/60` or `/80`).
- Control border (secondary buttons): 1px `#cad5e2` (`border-slate-300`); hover `#90a1b9` / `border-slate-400`.
- Tinted / hover borders: `#99b0ff` at 50% (eyebrow), `border-brand-blue-200` on card hover, `#ccf3e7` (green tiles).
- Selected card: 2px `#003296` border.
- Header bottom border: 1px `rgba(255,255,255,0.2)` (`border-white/20`).

### 5.3 Shadows (soft, layered, low contrast)

| Token | Value | Use |
|---|---|---|
| `shadow-sm` | `0 1px 3px 0 rgba(0,0,0,.1), 0 1px 2px -1px rgba(0,0,0,.1)` | Cards, header primary button, chips (most common) |
| `shadow-md` | `0 4px 6px -1px rgba(0,0,0,.1), 0 2px 4px -2px rgba(0,0,0,.1)` | Large CTA buttons |
| `shadow-lg` / `shadow-xl` | `0 20px 25px -5px rgba(0,0,0,.1), 0 8px 10px -6px rgba(0,0,0,.1)` (lg) | Card hover lift; cookie card |
| Soft lift (CTA card) | `0 8px 30px rgba(0,0,0,0.04)` | Closing CTA card, popovers |
| Soft lift alt | `0 8px 32px rgba(0,0,0,0.08)` | Floating panels |
| Blue-tinted | `0 12px 28px -22px rgba(0,30,90,.35)` · `0 2px 8px -2px rgba(0,50,150,.15)` | Carousel arrows, product windows |
| Product window | `0 1px 2px rgba(15,23,43,.04), 0 40px 80px -40px rgba(15,23,43,.28)` | Large hero workspace window (mockup) |
| Top edge | `0 -4px 16px -8px rgba(0,0,0,0.06)` | Stacked FreeTrial2026 sections |

Rule: white surface + 1px slate border + `shadow-sm` (or no shadow at rest, as on FreeTrial2026 cards). Elevation appears on hover, not at rest.

### 5.4 Glass

- **Header:** `bg-white/40 backdrop-blur-xl backdrop-saturate-125 border-b border-white/20` (white at 40%, blur 24px, saturate 125%).
- **Nav pill:** `rounded-full border border-white/40 bg-white/50 px-2 py-1 backdrop-blur-md shadow-sm`.
- **Mobile menu:** `bg-white/90 backdrop-blur-xl`, top border `white/30`.
- Chips: white at 90–95% with blur.

### 5.5 Backgrounds & patterns

- Page background is flat `#f5f4f2` (no gradient).
- Faint square grid behind content on several pages; 1px grid lines `rgba(0,0,0,.1)` or `rgba(0,50,150,.3)`; dot grids `radial-gradient(circle at 1px 1px, #0a0a0a 1px, transparent 0)` used very faintly (e.g. FreeTrial2026 roadmap).
- Card tint washes: `bg-gradient-to-br from-{blue,emerald,amber}-50 to-slate-50`.
- No loud brand gradients on UI.

---

## 6. Core Component Patterns

### 6.1 Top announcement bar

- Fixed at top, `z-[60]`, ≈40px tall; background **`#2563eb`**, white text.
- Classes: `relative flex flex-wrap items-center justify-center gap-x-2 gap-y-1 py-2 sm:py-2.5 px-8 sm:px-4 text-[11px] sm:text-sm font-medium text-center`.
- Content: "🚀 NOW LIVE | Start your zero-risk 30-day free trial of cIV, cTM & cIGA with a dedicated Forward Deployed Engineer." + underlined **"More Info →"** link (`font-semibold underline underline-offset-2 hover:opacity-80`) + dismiss **X** button on the right (`aria-label="Dismiss announcement"`, `hover:bg-white/10 rounded`).

### 6.2 Glass sticky header & navigation

- Fixed directly below the announcement bar (`top: 40px`), `z-50`; height **64px mobile / 80px desktop** (`h-16 lg:h-20`; measured header box 65px / 81px including the 1px border).
- Surface: `bg-white/40 backdrop-blur-xl backdrop-saturate-125 border-b border-white/20`, `transition-ui duration-300`.
- Inner: `mx-auto max-w-7xl px-3 sm:px-6 lg:px-8`.
- **Left:** xLM logo (infinity-ring mark, green/teal ring + blue "XLM"), `h-8 sm:h-9 lg:h-10 w-auto`.
- **Centre:** pill nav `rounded-full border border-white/40 bg-white/50 px-2 py-1 backdrop-blur-md shadow-sm` with About · Partners · AI Apps ▾ · Resources ▾ · More ▾. Links `px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground`; current page `text-slate-900` with a 2px `#003296` underline (`after:h-0.5 after:bg-brand-blue-500`).
- **Right:** **Free Trial** (outline pill) + **Contact Now** (solid navy pill), both `h-10 px-5 rounded-full text-sm font-medium`.
- **Mega-menu** ("AI Apps"): panel ≈1100×510px (approx), light surface, ≈16px radius, 1px border; product items grouped under coloured uppercase micro-labels — MONITORING (green: cEMS, cTM), OPERATIONS & MAINTENANCE (blue: cPdM, cRPA), VALIDATION & QUALITY (violet: cIV, cIGA), COMPETITOR BENCHMARKS — each with a lucide icon tile, bold name and 12px `#62748e` description; promo cards on the right.
- **Mobile (<1024px):** logo + hamburger (`aria-label="Toggle menu"`); menu `bg-white/90 backdrop-blur-xl`; stacked links `rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700`, active item `bg-brand-blue-50 text-brand-blue-600`; full-width Free Trial + Contact Now pills `h-11`.
- Breadcrumb (inner pages): `text-xs sm:text-sm text-slate-600`, lucide `chevron-right` separators, current page `font-medium text-slate-900`.

### 6.3 Hero pattern

**Native marketing hero (home):** full-viewport (`min-h-svh`), centred 72px General Sans 800 headline with inline icon pill and accent final line, 18px lead in `#45556c`, one primary CTA ("Book a Demo").

**Native product hero:** H1 with accent line, subtitle, two CTAs (primary + secondary), large product-UI mockup overlapping the fold, faint halftone / dot background.

**FreeTrial2026 hero (the calm reference):** centred 72px heading over a faint, full-bleed field of tiles (days 01–30, some labelled with trial milestones), two pill buttons, then a large product window (≈1024px wide, cut off by the next section). Background covers the entire hero edge to edge; tiles are quiet enough that the headline reads cleanly.

**Hero recipe for new pages:**
1. Centred stack: optional eyebrow pill → H1 (two lines, accent second line, optional inline icon pill) → 18px lead (max ≈672–720px) → primary + secondary pill buttons → large product/workspace window.
2. Background: light (`#f5f4f2` or white), full-bleed, low-contrast, one idea tied to the page's message; keep the centre readable.
3. Top padding ≈72–160px below the fixed header; hero buttons full width on mobile.

### 6.4 Buttons

All buttons are pills (`rounded-full`), `inline-flex items-center justify-center gap-2 whitespace-nowrap`, with an optional lucide arrow icon (16px) and 8px gap.

| Variant | Size | Spec |
|---|---|---|
| **Primary (md, header/hero)** | h 40px | `bg-brand-blue-500 text-white shadow-sm h-10 px-5 text-sm font-medium`; hover `hover:bg-brand-blue-600` (`#002878`) |
| **Primary (lg, CTA)** | h 44–48px | `h-11 sm:h-12 px-6 sm:px-8 text-sm sm:text-base bg-brand-blue-500 text-white shadow-md hover:bg-brand-blue-600` |
| **Primary (FreeTrial2026)** | ≈48px | `#003296`, white, 14px / 600, padding 14px 32px |
| **Secondary / outline** | h 40px | `border border-slate-300 bg-white text-slate-900 h-10 px-5 rounded-full`; hover `hover:border-slate-400 hover:bg-slate-50` |
| Secondary (FreeTrial2026) | ≈48px | White at 80%, 1px `#e5e5e5` border, 14px / 500, padding 14px 16px, small leading icon |
| Text link ("Explore →") | — | 14px / 600, ink colour, arrow nudges on hover (`group-hover:translate-x-0.5`) |
| Tertiary uppercase link | — | "READ MORE →" 11–12px uppercase, tracked |
| Circular icon button | 28–36px | Circle, white or `slate-100`, arrow icon; carousel arrow hover fills `#003296` with white icon |
| Disabled | — | `disabled:opacity-50 disabled:pointer-events-none` |

**States**
- Hover (primary): fill `#003296` → `#002878`. The live hover capture showed no computed change on the header/hero primary buttons, but `hover:bg-brand-blue-600` is present on the site's CTA buttons and on the reproduced header in `index3.html`. Some large CTAs also use `hover:scale-105` (300ms) — optional; prefer a colour change only **(guidance)**.
- Hover (secondary): measured background → ≈`#f8fafc`, border → ≈`#90a1b9`.
- **Focus:** native shadcn buttons use `focus-visible:ring-[3px] focus-visible:ring-brand-blue-500/40`. **(guidance)** Use a clearly visible `outline: 2px solid #003296; outline-offset: 3px` on all interactive elements.
- Transition: `transition-ui` = 150ms `cubic-bezier(.4,0,.2,1)`.
- Mobile: hero and CTA buttons go full width.

### 6.5 Eyebrow / status pills

| Pill | Spec |
|---|---|
| **Eyebrow (section label)** | `inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-blue-50 text-brand-blue-600 text-xs sm:text-sm font-medium border border-brand-blue-200/50 mb-4` → bg `#e6ebff`, text `#002878`, 1px `rgba(153,176,255,.5)`, padding 4px 12px, optional leading lucide icon 14–16px |
| White proof chip | `rounded-full bg-white border border-slate-200/60 shadow-sm px-3 py-1` |
| Tag chip | Pill, white at 95%, 1px `#e2e8f0`, text `#314158` 11px / 600, tag icon |
| Category pill (blog) | Solid `#003296`, white 10–11px uppercase / 700 |
| Success / signed status | Pill, bg `#e6f9f3`, text `#047450`, 600 |
| In review status | Pill, bg `#e6ebff` (or `#eef2ff`), text `#003296` |
| Neutral status ("Draft") | Pill, bg `#f1f5f9`, text `#45556c` |
| Icon tile | `size-9 rounded-xl flex items-center justify-center border bg-brand-blue-50 border-brand-blue-100 text-brand-blue-600` (green / amber variants likewise) |

### 6.6 Elevated cards

| Card | Spec |
|---|---|
| **Standard card** | `bg-white rounded-xl border border-slate-200 shadow-sm` · radius 14px · padding 24px (32px `lg`) · hover `hover:shadow-md transition-ui duration-300` |
| FreeTrial2026 card | White, **18px** radius, 1px light border, **no shadow at rest**; hover lifts 2–4px (`hover:-translate-y-0.5` / `-1`), soft large shadow, border → `brand-blue-200`, icon tile → solid `#003296` with white icon |
| Tinted step card | `rounded-xl border border-slate-200/80 p-4 sm:p-8 bg-gradient-to-br from-blue-50 to-slate-50` (emerald / amber variants), white inner well (10px radius, 1px `#f1f5f9`), "STEP ONE" eyebrow, 24px / 700 title |
| Blog card | Image (14px radius, ≈42% width) + white content card; excerpt 14px `#62748e`; solid blue category pill; "READ MORE →" |
| **Closing CTA card** | `rounded-xl sm:rounded-2xl bg-white border border-slate-200 shadow-[0_8px_30px_rgb(0,0,0,0.04)]` · centred · padding `py-8 sm:py-12 lg:py-16` · faint decorative line art at left/right (30–40% opacity, hidden on mobile) · H3 `font-heading text-xl sm:text-3xl lg:text-4xl font-bold tracking-tight` · description `text-xs sm:text-base lg:text-lg text-slate-600` · primary (+ optional secondary) pill |
| Product / mockup window | White, 14–18px radius, 1px `#e2e8f0`, soft layered shadow; top bar with URL pill or three dots; believable rows, status chips, charts |

### 6.7 Interactive split / stage layouts

- **Two-column stage:** step cards on the left that advance (on a timer or by click) with a progress indicator under the active one; a live record / product window on the right that reflects the active step (status chip, checklist, chart with one flagged point, monospace audit line).
- **Pinned scroll stage (FreeTrial2026 roadmap):** heading stays put while a counter and segmented bar fill with scroll; left phase text and right product window swap together. Unpins and stacks on mobile.
- **Quiet text tabs** for a choice between two modes: the selection changes who/what is named inside one stable surface (calm, natural click; no auto-play required).
- **Segmented control:** track `#f1f5f9` with 1px `#e2e8f0`, pill buttons; active = white pill with soft shadow.
- **Accordion / FAQ:** rows with chevron; expanded row gets a tinted blue-white background and border; tabs above can scroll horizontally on mobile.
- **Before / after:** unified split panel (rose vs mint halves) or hub-and-spoke with a central circular node and thin curved connectors.
- **Flowing strands (/partners):** thin parallel pastel strands (blue, lavender, mint, pale gold) in smooth S-curves, white pill labels with a small coloured icon on the line, mono uppercase micro-caption and short grey description beneath. Open, borderless.

### 6.8 Tables & comparison patterns

- Tables live inside product windows: compact rows, 1px `#eef2f6`/`#f1f5f9` row dividers, 12–13px text, monospace IDs, status chips per row, one highlighted exception (e.g. an out-of-range value flagged in amber).
- Benchmark / comparison: horizontal bar or score visuals (e.g. cIV vs competitors) rather than dense numeric tables.
- Before/after comparisons: paired tinted panels or a single split panel, with the "after" side in mint/emerald tints.
- Header row labels: uppercase micro-labels or mono captions in muted slate.

### 6.9 Forms

- Input: height 48px, radius 10px, 1px `#e2e8f0`, white background, 15px text, placeholder `#90a1b9` (use `#62748e` or darker for accessible placeholders), focus ring `#003296`, 150ms transition.
- Label: 13px / 500 `#314158`; optional fields marked "(Optional)" in muted text.
- Submit: full-width `#003296` button, 15px / 600, height 48px — the site uses 10px radius here (inconsistent with pills; prefer the pill for consistency in new work).
- Contact page uses an embedded Cal.com scheduler instead of a native form.

### 6.10 Footer

- Preceded by the closing CTA card; footer sits on the page canvas (`bg-transparent` over `#f5f4f2`), **not dark**.
- Faint outline watermark of the xLM mark behind the bottom (low opacity).
- Top row: logo + vertical divider + social icons (LinkedIn, YouTube, X, newsletter), icons `size-7 text-slate-900 hover:text-brand-blue-600`.
- Columns: "Get in touch" (4 offices: USA HQ Jacksonville FL; USA Northeast Pennsylvania; India Nashik; India Mumbai; phones/email) · Company · Resources · AI Apps (6) · GxP Agents (13) · Competitor Benchmarks (2). Column headings `text-sm font-bold text-slate-900`; links `text-xs text-slate-500 hover:text-brand-blue-600 transition-colors`; groups separated by `border-t border-slate-200/60`.
- Bottom bar: `border-t border-slate-200 bg-background/50`, "© 2026 xLM LLC. All rights reserved." + "Privacy settings", 12px `#62748e`.
- Container `max-w-[1200px]`, padding `px-3 sm:px-6 lg:px-8`.

### 6.11 Overlays (use with care)

- Site-wide Free Trial popup opens on every page load (overlay `bg-black/60` + `backdrop-blur-sm`, panel max 950px). **(guidance)** Avoid auto-opening popups in new work.
- Cookie / privacy card: bottom-right on desktop, white, 14px radius, `shadow-lg`, equal-weight Deny (white + border) / Allow (`#003296`) buttons.

---

## 7. Iconography, Imagery & Visual Craft

- **Icons:** **lucide** line icons, 2px stroke in markup (`stroke-width="2"`, round caps/joins), typically 14–16px inline and 20–24px in tiles. Placed in tinted rounded-square tiles (`size-9 rounded-xl`, tint-50 background, tint-100 border) or inline. Consistent and unadorned.
- **Product imagery:** authentic product/workspace UI built in HTML/CSS — browser-style windows with a URL pill or three dots, sidebars with `[Your firm]` logo slots, status chips ("Draft", "In review", "Signed", "Live telemetry"), small tables with believable rows, charts with one highlighted point, check circles, monospace audit lines. It should look like the product, not like a marketing illustration of the product.
- **Documents as objects:** report/deliverable sheets with a coloured top edge, file-type tags (PDF, XLSX) and "Signed" footers.
- **Human details:** specific, slightly imperfect data (a flagged 8.6 °C reading among passing rows), named roles, small honest asides.
- **Logos:** partner and customer logos in monochrome / greyscale strips.
- **Illustration / photography:** the live site also uses blue-tone watercolour/line-art isometric scenes, particle ribbons and halftone dots, and busy infographic blog thumbnails. **(guidance)** Prefer product UI and restrained line work; avoid stock photos, neon infographics and decorative AI art.
- **Placeholder / illustrative labelling (guidance):** unknown names, links or figures are shown as visible bracketed placeholders (`[Your firm]`, `[Client name]`, `[Package name]`) or a small dashed "Placeholder" tag (`border: 1px dashed #94a3b8; background: #f1f5f9; color: #45556c; border-radius: 4px`). Illustrative previews carry a note such as "Illustrative preview". Never present invented data as real.

---

## 8. Motion & Interactivity Principles

- **Default transition:** `transition-ui` — `color, background-color, border-color, box-shadow, opacity, transform`, **150ms `cubic-bezier(.4, 0, .2, 1)`**.
- **Hover on cards / images:** 300–500ms; lift of 2–4px, softer larger shadow, border tint.
- **Scroll reveals:** fade + rise (translateY 24–30px), **600–700ms `cubic-bezier(.22, 1, .36, 1)`**.
- **Progress fills / timelines:** ≈1.8s `cubic-bezier(.22, 1, .36, 1)`.
- **Ambient motion:** slow, calm loops (marquee chip strip `scroll-infinite`, pulsing "live" dots `ping`), one focal change at a time.
- **Interaction:** hover lifts, arrow nudges, icon colour changes; click-driven tabs/steps that feel natural. Scroll-driven stages only where the story needs them, and stacked on mobile.
- **Reduced motion (required):** honour `prefers-reduced-motion: reduce` — disable reveals, loops and auto-advancing motion and show the final state. The live site includes reduced-motion rules and `hover:hover` / `hover:none` variants.
- **Avoid (guidance):** gimmicky interactions (drag curtains, 3D flips, floating perspective tricks, forced animation on simple two-option content), glows on every element, parallax for its own sake, auto-playing carousels that hide content.

---

## 9. Copy, Tone & Trust Guardrails

- **Voice:** confident, concrete, regulation-literate and calm. GxP vocabulary used precisely: audit-ready, inspection-ready, traceability, human-in-the-loop, governed, signed.
- **Headings:** short, two lines, Title Case, outcome-led, with the accent on the final line (e.g. "Package Your Practice. / Keep Your Name On It.").
- **CTAs:** short imperatives — "Book a Demo", "Schedule a Demo", "Contact Now", "Free Trial", "Get Started", "Become a Partner". Sentence case for helper text.
- **Human accountability:** emphasise review and sign-off by qualified people ("Governed by Humans", "Humans Review & Sign").
- **Honest claims (guidance):** do not invent percentages, ROI figures, customer counts or outcome statistics; do not claim guaranteed compliance or certification. Use approved figures only, or clearly marked placeholders. Label illustrative data as illustrative.
- **Trust signals** the brand uses: Trust Center (SOC 2, ISO 27001, GDPR, NIST, 21 CFR Part 11, EU Annex 11), customer logos, case studies, testimonials, partner logos. Use only verified ones.

---

## 10. Quick-Start CSS Tokens Block

### 10.1 Tailwind CSS v4 `@theme` (drop into `globals.css`)

```css
@import "tailwindcss";

@theme {
  /* Surfaces */
  --color-background: #f5f4f2;
  --color-foreground: #0a0a0a;
  --color-card: #ffffff;
  --color-muted-foreground: #737373;

  /* Brand navy */
  --color-brand-blue-50: #e6ebff;
  --color-brand-blue-100: #ccd7ff;
  --color-brand-blue-200: #99b0ff;
  --color-brand-blue-300: #6689ff;
  --color-brand-blue-400: #3362ff;
  --color-brand-blue-500: #003296;
  --color-brand-blue-600: #002878;
  --color-brand-blue-700: #001e5a;
  --color-brand-blue-800: #00143c;

  /* Brand emerald */
  --color-brand-green-50: #e6f9f3;
  --color-brand-green-100: #ccf3e7;
  --color-brand-green-200: #99e7cf;
  --color-brand-green-300: #66dbb7;
  --color-brand-green-400: #33cf9f;
  --color-brand-green-500: #06c286;
  --color-brand-green-600: #059b6b;
  --color-brand-green-700: #047450;
  --color-brand-green-800: #024d35;

  /* Ink & text */
  --color-ink: #0f172b;
  --color-text-strong: #314158;
  --color-text-lead: #45556c;
  --color-text-secondary: #62748e;

  /* Lines */
  --color-line: #e2e8f0;
  --color-line-soft: #f1f5f9;
  --color-line-control: #cad5e2;

  /* Semantic */
  --color-announcement: #2563eb;
  --color-destructive: #e40014;

  /* Type */
  --font-heading: "General Sans", ui-sans-serif, system-ui, sans-serif;
  --font-sans: ui-sans-serif, system-ui, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji";
  --font-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;

  /* Radii */
  --radius-input: 10px;
  --radius-card: 14px;
  --radius-panel: 16px;
  --radius-card-lg: 18px;
  --radius-pill: 9999px;

  /* Shadows */
  --shadow-card: 0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px -1px rgba(0, 0, 0, 0.1);
  --shadow-cta: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1);
  --shadow-soft: 0 8px 30px rgba(0, 0, 0, 0.04);
  --shadow-top-edge: 0 -4px 16px -8px rgba(0, 0, 0, 0.06);

  /* Motion */
  --ease-ui: cubic-bezier(0.4, 0, 0.2, 1);
  --ease-reveal: cubic-bezier(0.22, 1, 0.36, 1);
}

@utility transition-ui {
  transition-property: color, background-color, border-color, box-shadow, opacity, transform;
  transition-duration: 150ms;
  transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
}

body {
  background-color: var(--color-background);
  color: var(--color-foreground);
  font-family: var(--font-sans);
  -webkit-font-smoothing: antialiased;
}

.font-heading { font-family: var(--font-heading); }

:focus-visible {
  outline: 2px solid #003296;
  outline-offset: 3px;
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

### 10.2 Plain CSS `:root` equivalent

```css
:root {
  /* shadcn-style variables as defined on continuousintelligence.ai */
  --radius: 0.625rem;
  --background: #f5f4f2;
  --foreground: #0a0a0a;
  --card: #fff;
  --muted-foreground: #737373;
  --destructive: #e40014;
  --border: #e5e5e5;
  --input: #e5e5e5;
  --ring: #a1a1a1;

  /* Brand */
  --brand-blue: #003296;
  --brand-blue-light: #3362ff;
  --brand-blue-dark: #002878;
  --brand-green: #06c286;
  --brand-green-light: #33cf9f;
  --brand-green-dark: #059b6b;
  --brand-green-text: #047450;
  --brand-black: #000a1e;

  /* Neutrals */
  --ink: #0f172b;
  --text-strong: #314158;
  --text-lead: #45556c;
  --text-secondary: #62748e;
  --line: #e2e8f0;
  --surface: #ffffff;
  --surface-subtle: #f8fafc;
  --surface-muted: #f1f5f9;
  --announcement-bg: #2563eb;

  /* Layout */
  --container: 1200px;
  --container-wide: 1280px;
  --gutter: 32px;
  --section-y: 96px;       /* 64px mobile, 80px ≥640px */
  --section-y-roomy: 112px; /* FreeTrial2026 */

  /* Shape & depth */
  --radius-input: 10px;
  --radius-card: 14px;
  --radius-card-lg: 18px;
  --radius-pill: 9999px;
  --shadow-sm: 0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px -1px rgba(0, 0, 0, 0.1);
  --shadow-soft: 0 8px 30px rgba(0, 0, 0, 0.04);

  /* Motion */
  --ease-ui: cubic-bezier(0.4, 0, 0.2, 1);
  --ease-reveal: cubic-bezier(0.22, 1, 0.36, 1);
  --duration-ui: 150ms;
}
```

### 10.3 Fonts (Next.js)

```tsx
// General Sans variable font, self-hosted (as on the native site)
import localFont from "next/font/local";

const generalSans = localFont({
  src: "./fonts/GeneralSans-Variable.woff2",
  variable: "--font-general-sans",
  display: "swap",
});
// <html className={generalSans.variable}> ; headings: className="font-heading font-extrabold tracking-tighter"
```

Without the variable file, load General Sans from Fontshare and confirm weight 800 renders (Fontshare's CSS tops out at 700).

---

## 11. Do / Don't Checklist

**Do**
- [ ] Use the warm `#f5f4f2` canvas with white `#ffffff` elevated surfaces.
- [ ] Keep pages light; reserve navy `#003296` for primary actions and accent heading lines.
- [ ] Use General Sans 800 with -0.05em tracking for headings; system UI for body.
- [ ] Open sections with the centred stack: eyebrow pill → two-line heading (accent last line) → lead → content.
- [ ] Give each section one clear idea and its own composition; keep the heading treatment consistent.
- [ ] Use pill buttons, pill badges, 14px (or 18px) card radii, 1px `#e2e8f0` borders and `shadow-sm`.
- [ ] Show authentic product/workspace UI built in HTML/CSS, with believable, specific data.
- [ ] Use lucide line icons, sparingly and consistently.
- [ ] Use emerald `#047450` for green text and `#06c286` only for decorative checks / large accents.
- [ ] Honour `prefers-reduced-motion`, keep visible keyboard focus, and keep 44px touch targets on mobile.
- [ ] Label placeholders and illustrative content visibly; keep claims honest.

**Don't**
- [ ] Don't add dark sections, dark bands or a dark footer on light pages unless explicitly requested.
- [ ] Don't repeat identical icon-in-circle / icon-in-tile card grids across sections (templated, AI-looking).
- [ ] Don't put gradients, glows or glass effects on every section.
- [ ] Don't use gimmicky interactions (3D flips, drag curtains, floating perspective tricks) or forced animation on simple content.
- [ ] Don't use bento-box grids as a default layout.
- [ ] Don't use `#06c286`, `#90a1b9` or `#dd7400` for small text (contrast failures).
- [ ] Don't go below 12px type for readable text.
- [ ] Don't mix button shapes (pill vs 10px rectangle) or heading fonts within a page.
- [ ] Don't auto-open popups over the hero.
- [ ] Don't invent statistics, percentages or guaranteed-compliance claims.
- [ ] Don't copy another page's hero background literally (e.g. the FreeTrial2026 calendar tiles) — design an original background that fits the page's own message.

---

## Appendix A — Tailwind class recipes (copied from the live site)

```html
<!-- Announcement bar -->
<div class="relative flex flex-wrap items-center justify-center gap-x-2 gap-y-1 py-2 sm:py-2.5 px-8 sm:px-4 text-[11px] sm:text-sm font-medium text-center bg-[var(--color-announcement-bg,#2563eb)] text-white">…</div>

<!-- Glass header -->
<header class="fixed left-0 right-0 z-50 transition-ui duration-300 bg-white/40 backdrop-blur-xl backdrop-saturate-125 border-b border-white/20">
  <div class="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
    <div class="flex h-16 items-center justify-between lg:h-20 relative z-50">…</div>
  </div>
</header>

<!-- Nav pill -->
<div class="flex items-center rounded-full border border-white/40 bg-white/50 px-2 py-1 backdrop-blur-md shadow-sm">…</div>

<!-- Primary button (header) -->
<a class="inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-ui h-10 px-5 rounded-full bg-brand-blue-500 text-white shadow-sm hover:bg-brand-blue-600">Contact Now</a>

<!-- Secondary button (header) -->
<a class="inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-ui border h-10 px-5 rounded-full border-slate-300 bg-white text-slate-900 hover:border-slate-400 hover:bg-slate-50">Free Trial</a>

<!-- H1 / H2 -->
<h2 class="font-heading text-[clamp(1.625rem,5vw,1.875rem)] sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-extrabold tracking-tighter text-slate-900 leading-[1.05] text-center mx-auto break-words text-balance">…</h2>

<!-- Inline icon pill in a heading -->
<span class="inline-flex items-center justify-center align-middle mx-1 sm:mx-2 h-[1.1em] min-w-[1.8em] px-3 py-1 sm:px-4 sm:py-2 bg-slate-100 rounded-full overflow-hidden border border-slate-200/60 shadow-sm">…</span>

<!-- Eyebrow pill -->
<span class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-blue-50 text-brand-blue-600 text-xs sm:text-sm font-medium border border-brand-blue-200/50 mb-4">…</span>

<!-- Standard card -->
<div class="bg-white rounded-xl border border-slate-200 shadow-sm p-6 lg:p-8 hover:shadow-md transition-ui duration-300">…</div>

<!-- Section -->
<section class="relative bg-background py-16 sm:py-20 lg:py-24">
  <div class="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">…</div>
</section>

<!-- Closing CTA card -->
<div class="relative rounded-xl sm:rounded-2xl bg-white border border-slate-200 shadow-[0_8px_30px_rgb(0,0,0,0.04)] overflow-hidden px-3 sm:px-6 py-8 sm:py-12 lg:py-16 text-center">…</div>
```

---

## Appendix B — Source files & known site inconsistencies

**Source files used**
- `design-system.md`, `design-tokens.json`, `pages.md`, `README.md` — the 213-page study (15 Dec 2026)
- `raw/css-0.css`, `raw/css-1.css` — the site's compiled CSS (`:root` variables, brand utility classes)
- `raw/home.html` — live home markup (header, announcement, headings, CTA card classes)
- `raw/computed-home-d.json`, `raw/computed-home-m.json`, `raw/hover.json` — computed styles at 1440 / 390 and hover captures
- `freetrial2026/freetrial2026-study.md`, `freetrial2026/ft-study.json` — FreeTrial2026 measurements
- `brand-section-study/study-notes.md` — section pattern study (18 Dec 2026)
- `screenshots/` — 52 desktop/mobile/component captures
- `../consulting-accelerator/mockup-v4/index3.html` — native chrome and `@theme` tokens cross-check

**Known inconsistencies on the live site (do not reproduce)**
- Announcement bar azure `#2563eb` is off the brand-navy palette.
- Blog article headings use the system font instead of General Sans.
- Form submit buttons use 10px radius while other buttons are pills.
- Tiny 10–11px text is widespread; several text colours fail WCAG AA (see 2.7).
- Default focus ring `#a1a1a1` at 50% is weak.
- Dark footer tokens exist but the footer renders light.
