# Astryx Design System — Visual Specification

Source of truth: **`github.com/facebook/astryx`** (MIT, public, actively maintained — last push 2026‑08‑21, ⭐12k). Astryx is built with **React + StyleX**. Values below are read directly from the repo's token and component source files (all `stylex.create` / `stylex.defineVars` calls), not from rendered docs pages — this is the highest-authority source available; nothing here is guessed.

All quoted file paths are relative to the repo root, on branch `main`.

## 0. How the system is structured (relevant to fidelity)

- **`packages/core/src/theme/tokens.stylex.ts`** — the actual default values for every token in the system (color, spacing, size, radius, shadow, motion, typography). These are the values StyleX compiles into `:root { --token: value; }` when no theme package is applied. **This is Meta's own brand look** (accent blue `#0064E0`) — treat it as the canonical/default Astryx appearance.
- **`packages/themes/*`** — 7 optional alternate theme packages that override a *subset* of the core tokens: `butter`, `chocolate`, `gothic`, `matcha`, `neutral`, `stone`, `y2k`. None is named "default" or "meta" — the un-themed core tokens are the default. (Fetched `neutral/src/neutralTheme.ts` in full as a secondary reference — it documents its own OKLCH-derived overrides but is NOT what you want if you're matching stock Astryx.)
- Components are plain `.tsx` files with an inline `stylex.create({...})` block (no separate stylesheet), except **Table** (`table.stylex.ts`) and shared input styling (`Field/inputStyles.stylex.ts`) and shared nav-item styling (`NavItem/navItemStyles.stylex.ts`), which are centralized and reused across multiple components.
- Colors are authored as `light-dark(<light>, <dark>)` CSS values — the system is **not** light-first in the source code; both modes are defined side by side for every token. Below, values are given as **light / dark**.

---

## 1. Color

### 1.1 Core semantic tokens (`colorDefaults`, `tokens.stylex.ts` lines 25–146)

| Token | Light | Dark | Use |
|---|---|---|---|
| `--color-accent` | `#0064E0` | `#2694FE` | Primary action color |
| `--color-on-accent` | `#FFFFFF` | `#FFFFFF` | Text/icon on accent fill |
| `--color-accent-muted` | `#0082FB33` (20% alpha) | `#0082FB3F` (25% alpha) | Tinted accent surface (e.g. focus ring halo, info banner) |
| `--color-neutral` | `rgba(5,54,89,0.1)` | `rgba(223,226,229,0.2)` | Secondary button fill, neutral badge |
| `--color-background-body` | `#F1F4F7` | `#111112` | Page/canvas background |
| `--color-background-surface` | `#FFFFFF` | `#1F1F22` | Base interactive surface |
| `--color-background-card` | `#FFFFFF` | `#1F1F22` | Card background |
| `--color-background-popover` | `#FFFFFF` | `#28292C` | Popover/menu background |
| `--color-background-muted` | `#0536590C` (~5% alpha) | `#1111127F` (~50% alpha) | De-emphasized surface, striped table rows |
| `--color-background-inverted` | `#0A1317` | `#FFFFFF` | Inverted surface (e.g. tooltip) |
| `--color-background-error-inverted` | `#AA071E` | `#E3193B` | — |
| `--color-overlay` | `#01122866` (~40% alpha) | `#11111299` (~60% alpha) | Modal/dialog backdrop scrim |
| `--color-overlay-hover` | `#0536590C` | `#FFFFFF0C` | Hover tint (layered via `backgroundImage`/`::after`) |
| `--color-overlay-pressed` | `#05365919` | `#FFFFFF19` | Pressed/active tint |

**Text**

| Token | Light | Dark |
|---|---|---|
| `--color-text-primary` | `#0A1317` | `#DFE2E5` |
| `--color-text-secondary` | `#4E606F` | `#AAAFB5` |
| `--color-text-disabled` | `#A4B0BC` | `#6F747C` |
| `--color-text-accent` | `#0064E0` | `#3E9EFB` |
| `--color-on-dark` | `#FFFFFF` | `#FFFFFF` |
| `--color-on-light` | `#000000` | `#000000` |

**Icon**

| Token | Light | Dark |
|---|---|---|
| `--color-icon-accent` | `#0064E0` | `#2694FE` |
| `--color-icon-primary` | `#0A1317` | `#DFE2E5` |
| `--color-icon-secondary` | `#4E606F` | `#AAAFB5` |
| `--color-icon-disabled` | `#A4B0BC` | `#6F747C` |

**Border**

| Token | Light | Dark |
|---|---|---|
| `--color-border` | `#05365919` (~10% alpha, subtle) | `#F2F4F619` (~10% alpha, subtle) |
| `--color-border-emphasized` | `#CCD3DB` | `#494D53` |

**Effects**

| Token | Light | Dark |
|---|---|---|
| `--color-skeleton` | `#CCD3DB` | `#5A5E66` |
| `--color-track` | `#CCD3DB` | `#5A5E66` |
| `--color-shadow` | `rgba(5,54,89,0.1)` | `rgba(0,0,0,0.3)` |
| `--color-tint-hover` | `black` | `white` |

**Semantic / sentiment**

| Token | Light | Dark |
|---|---|---|
| `--color-success` | `#0D8626` | `#0D8626` |
| `--color-success-muted` | `#0B991F33` | `#0B991F3F` |
| `--color-on-success` | `#FFFFFF` | `#FFFFFF` |
| `--color-error` | `#E3193B` | `#F5394F` |
| `--color-error-muted` | `#E3193B33` | `#F5394F3F` |
| `--color-on-error` | `#FFFFFF` | `#FFFFFF` |
| `--color-warning` | `#E9AF08` | `#F2C00B` |
| `--color-warning-muted` | `#E2A40033` | `#E2A4003F` |
| `--color-on-warning` | `#0A1317` | `#0A1317` |

Notes: `success` and `error` don't shift much between modes (small dark-mode bump for contrast); `on-warning` is always dark text since yellow needs dark ink in both modes.

### 1.2 Categorical/tag hue ramp (background / border / icon / text, per hue)

Each hue has 4 sub-tokens: `--color-background-{hue}` (tinted 20% surface), `--color-border-{hue}`, `--color-icon-{hue}`, `--color-text-{hue}` (dark, high-contrast). Hues: **blue, cyan, gray, green, orange, pink, purple, red, teal, yellow**.

| Hue | bg (light/dark) | border (light/dark) | icon (light/dark) | text (light/dark) |
|---|---|---|---|---|
| blue | `#0171E333` / `#0171E333` | `#0064E0` / `#2694FE` | `#0064E0` / `#2694FE` | `#042F97` / `#AFD7FF` |
| cyan | `#03A7D733` / `#03A7D733` | `#089DD0` / `#0171A4` | `#00ACC1` / `#26C6DA` | `#014975` / `#A1EEF9` |
| gray | `#0A131733` / `#666A724C` | `#647685` / `#748695` | `#4E606F` / `#AAAFB5` | `#0A1317` / `#E7EAED` |
| green | `#24BB5E33` / `#24BB5E33` | `#0D8626` / `#0B991F` | `#0D8626` / `#26A756` | `#09441F` / `#A5F690` |
| orange | `#F2790233` / `#F2790233` | `#EB6E00` / `#B34A01` | `#E9690B` / `#FB8C00` | `#6B2203` / `#FDB876` |
| pink | `#E638B333` / `#E638B333` | `#F351C0` / `#C02294` | `#C2185B` / `#EC407A` | `#650053` / `#FEADE3` |
| purple | `#7952FF33` / `#7952FF33` | `#9081FF` / `#7340FE` | `#5B08D8` / `#7952FF` | `#3E0697` / `#B3B0FE` |
| red | `#E3193B33` / `#E3193B33` | `#E3193B` / `#F5394F` | `#D31130` / `#E3193B` | `#7B0210` / `#FFB2B8` |
| teal | `#0DB7AF33` / `#0DB7AF33` | `#08A3A3` / `#08767D` | `#009688` / `#26A69A` | `#083943` / `#40DCCD` |
| yellow | `#E2A40033` / `#E2A40033` | `#C58600` / `#B47700` | `#FBC02D` / `#FFEE58` | `#753F07` / `#FBCE03` |

### 1.3 Is there a neutral ramp with numbered steps?

**No** — the core default theme (Meta brand) does **not** ship a numbered neutral 50–950 ramp; it uses purpose-named tokens (`--color-background-body/surface/card/popover/muted`, `--color-text-primary/secondary/disabled`, `--color-border/-emphasized`) built mostly from alpha-blended blues/greys, not a discrete gray scale. (The optional `neutral` *theme package* does define an explicit Tailwind-style 50/100/200/300/400/500/600/700/800/900/950 gray ramp — `#fafafa` … `#0a0a0a` — but that's specific to that one alternate theme, not the core default.)

### 1.4 Light-first?

Yes in the sense that light values are listed first in every `light-dark()` call and the light values are the "primary" documented set in comments, but both modes are fully co-defined — this is a true dual-mode system using the native CSS `light-dark()` function, not a dark-mode-as-overrides system.

---

## 2. Typography

**Font stack** (`typographyDefaults`, `tokens.stylex.ts` lines 299–307):

```
--font-family-body:    -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif
--font-family-heading:  -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif  (same as body)
--font-family-code:    "SF Mono", Monaco, Consolas, monospace
```

No custom webfont in the core default — it's the system-font stack. (The `neutral` theme *package* swaps body/heading to `Figtree`, but that's theme-specific, not core default.)

**Base scale**: base = 14px, ratio = 1.2 (geometric/major-second-ish scale), computed and hardcoded in `textSizeDefaults` (`tokens.stylex.ts` lines 313–327):

| Step | Token | rem | px |
|---|---|---|---|
| −5 | `--font-size-4xs` | 0.375rem | 6 |
| −4 | `--font-size-3xs` | 0.4375rem | 7 |
| −3 | `--font-size-2xs` | 0.5rem | 8 |
| −2 | `--font-size-xs` | 0.625rem | 10 |
| −1 | `--font-size-sm` | 0.75rem | 12 |
| 0 (base) | `--font-size-base` | 0.875rem | **14** |
| +1 | `--font-size-lg` | 1.0625rem | 17 |
| +2 | `--font-size-xl` | 1.25rem | 20 |
| +3 | `--font-size-2xl` | 1.5rem | 24 |
| +4 | `--font-size-3xl` | 1.8125rem | 29 |
| +5 | `--font-size-4xl` | 2.1875rem | 35 |
| +6 | `--font-size-5xl` | 2.625rem | 42 |

**Font weights** (`fontWeightDefaults`): normal `400` (body/caption/code), medium `500` (subheadlines/data-viz), semibold `600` (emphasized body/titles), bold `700` (strong emphasis/headings).

**Semantic type scale** (`typeScaleDefaults`, lines 370–428) — size/weight/line-height per role, step-mapped h6=−2…h1=+3:

| Role | Size | Weight | Line-height |
|---|---|---|---|
| Heading 1 | `--font-size-2xl` (24px) | semibold (600) | 1.3333 (→32px) |
| Heading 2 | `--font-size-xl` (20px) | semibold | 1.4 (→28px) |
| Heading 3 | `--font-size-lg` (17px) | semibold | 1.4118 (→24px) |
| Heading 4 | `--font-size-base` (14px, base anchor) | semibold | 1.4286 (→20px) |
| Heading 5 | `--font-size-sm` (12px) | semibold | 1.6667 (→20px) |
| Heading 6 | `--font-size-xs` (10px) | semibold | 1.6 (→16px) |
| Body | `--font-size-base` (14px) | normal (400) | 1.4286 |
| Large text | `--font-size-lg` (17px) | semibold | 1.4118 |
| Label | `--font-size-base` (14px) | medium (500) | 1.4286 |
| Code | `--font-size-base` (14px) | normal | 1.4286 |
| Supporting/caption | `--font-size-sm` (12px) | normal | 1.6667 |
| Display 1 | `--font-size-5xl` (42px) | normal (400) | 1.2381 |
| Display 2 | `--font-size-4xl` (35px) | normal | 1.2571 |
| Display 3 | `--font-size-3xl` (29px) | normal | 1.2414 |

Buttons/badges use the **Label** role (14px/500). Table cells use **Body** (14px/400) for `<td>`, headers use semibold + `--color-text-secondary`.

---

## 3. Shape

**Border radius scale** (`radiusDefaults`, lines 220–231):

| Token | Value | Used by |
|---|---|---|
| `--radius-none` | `0px` | — |
| `--radius-inner` | `4px` | field wrapper inner radius var used inside larger radii |
| `--radius-element` | `8px` | Button, IconButton, TextInput/TextArea wrapper, SideNav item, Thumbnail image, TopNav item hover |
| `--radius-container` | `12px` | Card, Dialog, ClickableCard, Banner (card mode), SideNav popover |
| `--radius-page` | `28px` | AppShell elevated-mode outer corner |
| `--radius-chat` | `28px` | chat surfaces (bubbles/composer) — tracks `--radius-page` by default |
| `--radius-full` | `9999px` | Badge, StatusDot |

**Border width**: single token `--border-width: 1px` used everywhere (Card border, Divider line, Table cell/row dividers, input wrapper border).

**Borders vs. shadows**: the system leans **borders as the primary separator** for flat surfaces (Card default variant, Table rows/cells, Divider, TextInput wrapper) — `--color-border` is a very subtle ~10% alpha wash, not a solid gray. Shadows are reserved for **elevation** (floating/layered surfaces: Dialog, Popover, elevated Card/Button via explicit `elevation` prop) and for **state rings** (focus/hover/status insets on inputs) rather than as a default resting treatment. Most static, non-elevated components ship with `elevation: 'none'` / no box-shadow.

---

## 4. Elevation (shadows)

`shadowDefaults` (`tokens.stylex.ts` lines 241–256):

| Token | Value (light / dark, both via `light-dark()`) |
|---|---|
| `--shadow-low` | `0px 1px 1px rgba(0,0,0,.1)/rgba(0,0,0,.2), 0px 2px 8px rgba(0,0,0,.1)/rgba(0,0,0,.2)` |
| `--shadow-med` | `0px 1px 2px rgba(0,0,0,.1)/rgba(0,0,0,.2), 0px 2px 12px rgba(0,0,0,.1)/rgba(0,0,0,.2)` |
| `--shadow-high` | `0px 2px 2px rgba(0,0,0,.1)/rgba(0,0,0,.2), 0px 8px 24px rgba(0,0,0,.1)/rgba(0,0,0,.3)` |
| `--shadow-inset-hover` | `inset 0 0 0 2px rgba(5,54,89,.15)` / `rgba(223,226,229,.2)` |
| `--shadow-inset-selected` | `inset 0 0 0 2px rgba(1,113,227,.5)` (accent-derived) |
| `--shadow-inset-success` | `inset 0 0 0 2px rgba(38,167,86,.3)` |
| `--shadow-inset-warning` | `inset 0 0 0 2px rgba(226,164,0,.3)` |
| `--shadow-inset-error` | `inset 0 0 0 2px rgba(227,25,59,.3)` |

Usage: `Dialog` uses `--shadow-high` always. `Card`/`Button` expose an `elevation` prop (`none`/`low`/`med`/`high`) mapping directly to these tokens, default `none`. Input wrapper hover (not focused) shows an inset ring built from `color-mix(in srgb, var(--color-border-emphasized) 30%, transparent)`; focus shows `inset 0 0 0 2px var(--color-accent-muted)`. Status (success/warning/error) hover states use the dedicated `--shadow-inset-*` tokens.

---

## 5. Spacing

`spacingDefaults` (`tokens.stylex.ts` lines 154–170) — 4px base grid:

| Token | Value |
|---|---|
| `--spacing-0` | 0px |
| `--spacing-0-5` | 2px |
| `--spacing-1` | 4px |
| `--spacing-1-5` | 6px |
| `--spacing-2` | 8px |
| `--spacing-3` | 12px |
| `--spacing-4` | 16px |
| `--spacing-5` | 20px |
| `--spacing-6` | 24px |
| `--spacing-7` | 28px |
| `--spacing-8` | 32px |
| `--spacing-9` | 36px |
| `--spacing-10` | 40px |
| `--spacing-11` | 44px |
| `--spacing-12` | 48px |

**Element (control) heights** (`sizeDefaults`, lines 178–184):

| Token | Value |
|---|---|
| `--size-element-sm` | 28px |
| `--size-element-md` | 32px |
| `--size-element-lg` | 36px |

---

## 6. Focus treatment (`utils/focusOutline.stylex.ts`, `focusDefaults` tokens)

```
--focus-outline-width:  2px
--focus-outline-style:  solid
--focus-outline-color:  var(--color-accent)   → #0064E0 light / #2694FE dark
--focus-outline-offset: 3px
```

- Drawn with native CSS `outline` **longhands** (`outlineWidth/Style/Color/Offset`), never the shorthand — so a component can safely re-color just `outlineColor` without resetting the rest.
- Gated on `:focus-visible` only (keyboard/programmatic focus) — never shown on mouse click.
- Destructive `Button` swaps `outlineColor` to `--color-error` so the ring matches the button's own semantics; everything else uses accent.
- No custom `outline-radius` token — the outline follows the element's own `border-radius` per browser default behavior.
- Offset is themeable per-component via a private `--button-focus-offset`-style var pattern that defaults to the shared `--focus-outline-offset`.

---

## 7. Components

### 7.1 Button (`packages/core/src/Button/Button.tsx`)

Base (`styles.base`):
- `display: inline-flex`, centered, `gap: --spacing-2` (8px)
- `paddingBlock: --spacing-2` (8px), `paddingInline: --spacing-3` (12px)
- `borderWidth: 0` (no border on any variant)
- `borderRadius: --radius-element` (8px)
- `fontSize/lineHeight: --text-label-size/leading` (14px / 1.4286), `fontWeight: --font-weight-medium` (500)
- Transition: `background-image, background-color, color, opacity, transform` over `--duration-fast` (175ms), `--ease-standard` easing
- Press feedback: `transform: scale(0.98)` on `:active` (via `pressable`)
- Disabled: `opacity: 0.5`, `cursor: not-allowed`, no transform/hover
- Icon-only: `aspect-ratio: 1/1`, zero horizontal padding

Sizes (`sizeStyles`): height only — `sm: 28px`, `md: 32px` (default), `lg: 36px`, matching `--size-element-*`. Icon size inside: sm/md = 16px, lg = 20px.

Elevation prop (`none|low|med|high`) maps to `--shadow-{low,med,high}`, default `none`.

**Variants** (`variants`, all via layered `backgroundImage` gradients over a base `backgroundColor` for hover/press — not by changing `backgroundColor` directly):

| Variant | Rest bg | Rest text | Hover | Active/pressed |
|---|---|---|---|---|
| `primary` | `--color-accent` (#0064E0/#2694FE) | `--color-on-accent` (#FFF) | + `linear-gradient(--color-overlay-hover, --color-overlay-hover)` layered on top | + `--color-overlay-pressed` layered |
| `secondary` *(default)* | `--color-neutral` (translucent navy/white wash) | `--color-text-primary` | same overlay-hover layering | same overlay-pressed layering |
| `ghost` | `transparent` | `--color-text-primary` | same overlay-hover layering | same overlay-pressed layering |
| `destructive` | `--color-error` (#E3193B/#F5394F) | `--color-on-error` (#FFF) | same overlay-hover layering | same overlay-pressed layering; focus ring recolored to `--color-error` |

There is **no separate "tertiary" variant name** — `ghost` fills that role (transparent bg, text-colored). No `variant:destructive` unique background beyond `--color-error`/`--color-on-error` in core defaults (the earlier-fetched `neutral` *theme* overrides destructive to a pastel-bg/dark-text treatment — that's theme-specific, not core default).

### 7.2 Icon Button (`packages/core/src/IconButton/IconButton.tsx`)

Not a separate visual component — a **thin wrapper** that renders `<Button {...props} isIconOnly />`. Inherits all Button variant/size/state styling above (square, `aspect-ratio: 1/1`, zero horizontal padding).

### 7.3 Text Input / Text Area (`Field/inputStyles.stylex.ts`, shared by TextInput/TextArea/NumberInput/DateInput/TimeInput/Selector/Typeahead/Tokenizer)

Wrapper (`inputWrapperStyles.base`):
- `display: flex`, `gap: --spacing-2` (8px)
- `paddingBlock: --spacing-1` (4px), `paddingInline: --spacing-2` (8px)
- `borderWidth: --border-width` (1px), `borderStyle: solid`
- `borderColor`: rest = `--color-border-emphasized` (#CCD3DB/#494D53); `:focus-within` = `--color-accent`
- `borderRadius: --radius-element` (8px)
- `backgroundColor: --color-background-surface` (#FFF/#1F1F22)
- Transition: `border-color, box-shadow` over `--duration-fast`
- **Hover (not focused)**: `box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--color-border-emphasized) 30%, transparent)` — a soft inset ring, gated `@media (hover: hover)`
- **Focus** (`:focus-within`): `box-shadow: inset 0 0 0 2px var(--color-accent-muted)` — accent-tinted inset ring (NOT the global focus-outline ring — inputs use their own inset-shadow focus treatment)
- **Disabled**: `opacity: 0.5`, `cursor: not-allowed`, hover ring suppressed

Status variants (`inputStatusBorderStyles` / `inputStatusHoverShadowStyles` / `inputStatusFocusWithinStyles`), each keyed `warning|error|success`:
- Border color switches to `--color-warning`/`--color-error`/`--color-success` (at all times, or specifically on focus depending on which style set is applied)
- Hover ring switches to `--shadow-inset-warning`/`-error`/`-success` instead of the neutral one

Inner `<input>`/`<textarea>` (`TextInput.tsx` `styles.input`):
- `fontSize: --text-body-size` (14px; bumps to `max(1rem, 14px)` on coarse/touch pointers to prevent iOS zoom)
- `lineHeight: --text-body-leading` (1.4286)
- `color: --color-text-primary`, `background: transparent`, `border: 0`, `outline: none`
- Placeholder color: `--color-text-secondary`

Sizes: `sm` height 28px, `md` height 32px (matches `--size-element-*`).

### 7.4 Card / Clickable Card (`Card/Card.tsx`, `ClickableCard/ClickableCard.tsx`)

Card:
- `borderRadius: --radius-container` (12px), `overflow: clip`
- Border drawn **inside** the padding box (border width subtracted from padding so total inset stays constant): `borderWidth: 1px solid --color-border` — applied only to the `default` background variant (see variant table); non-default variants render borderless
- `boxShadow` composes elevation + an optional inset ring var (so a selection ring and elevation shadow can coexist)
- Default padding: **16px** (`--spacing-4`, prop-adjustable to any spacing step)
- Elevation prop `none|low|med|high` → `--shadow-{low,med,high}`, default `none`

Background variants: `default` → `--color-background-card` (#FFF/#1F1F22) **+ border**; `transparent` → `transparent`; `muted` → `--color-background-muted`; plus the 10 categorical hues (`blue/cyan/gray/green/orange/pink/purple/red/teal/yellow`) → `--color-background-{hue}`.

Clickable Card — adds only the interactive layer on top of Card:
- `cursor: pointer`, absolute `::after` overlay for hover/press tinting (not opacity/shadow shift)
- Hover (pointer only): `::after { background-color: --color-overlay-hover }`
- Active/press: `::after { background-color: --color-overlay-pressed }`
- Bordered (`default`) variant: border color emphasizes to `--color-border-emphasized` on hover (pointer only), with its own `border-color` transition
- Disabled: `opacity: 0.5`, `cursor: not-allowed`

### 7.5 Table / Table Row / Table Header Cell (`Table/table.stylex.ts`, `TableRow.tsx`, `TableHeaderCell.tsx`, `TableCell.tsx`)

Density presets (`compact/balanced/spacious`) set cell padding: `4px/8px` (compact), `8px/12px` (balanced), `12px/16px` (spacious) block/inline, all at `--text-body-size` (td) or `--text-label-size` (th).

Row/column dividers (drawn on **cells**, not rows): 
- Bottom border: `1px solid --color-border`, applied to every body-row cell except the **last body row's** cells (no bottom rule on the final row)
- Column divider: `1px solid --color-border` on `border-inline-end`, suppressed on `:last-child`
- Header cells always get the header/body separator (`headerDividerStyles`: `border-bottom: 1px solid --color-border`)

Header cell styling (`headerStyles.cell`): `fontWeight: --font-weight-semibold` (600), `color: --color-text-secondary`, `textAlign: start` — headers are visually de-emphasized (secondary gray) despite being bold.

Row hover/stripe (`TableRow.tsx`):
- **Striped**: even rows (`:nth-child(even)`) get `backgroundColor: --color-background-muted`
- **Hoverable**: `:hover` → `backgroundColor: --color-overlay-hover` (pointer-only), with `background-color` transition over `--duration-fast`
- Striped+hover combine (stripe as base, hover overlay on top)
- A `--table-row-overlay` CSS var republishes the current row tint so sticky/pinned cells (which must paint an opaque bg) can replay the same color

### 7.6 Dialog + Header (`Dialog/Dialog.tsx`, `Dialog/DialogHeader.tsx`)

Native `<dialog>` element:
- `backgroundColor: --color-background-surface` (#FFF/#1F1F22)
- `borderRadius: --radius-container` (12px)
- `boxShadow: --shadow-high` (always — no elevation prop, dialogs are always "high")
- `border: none`, `padding: 0`
- Entry animation: scale-from-0.95 + translate + fade in, duration `--duration-medium-max`, `--ease-standard` easing (skipped entirely under `prefers-reduced-motion`)
- Fullscreen variant: radius drops to 0, fills `100dvw/100dvh`

**Backdrop/overlay** (native `::backdrop` pseudo-element):
```
background-color: --color-overlay   (#01122866 light / #11111299 dark)
backdrop-filter: blur(2px)
```

DialogHeader: `display: flex, justify-content: space-between`, `gap: --spacing-3` (12px); title uses Heading-2 role implicitly (via `<Heading>` component); close/action buttons are IconButtons with negative margin compensation so their visual padding doesn't add extra whitespace.

### 7.7 Badge / Status Dot (`Badge/Badge.tsx`, `StatusDot/StatusDot.tsx`)

Badge:
- `height: --spacing-5` (20px), `paddingInline: --spacing-2` (8px), `paddingBlock: 0`
- `borderRadius: --radius-full` (pill)
- `fontSize/lineHeight: --text-supporting-size/leading` (12px / 1.6667), `fontWeight: --font-weight-medium` (500)
- **Semantic variants** (solid fill): `neutral` → `--color-neutral` bg + `--color-text-primary` text; `info` → `--color-accent` bg + `--color-on-accent` text; `success` → `--color-success` + `--color-on-success`; `warning` → `--color-warning` + `--color-on-warning`; `error` → `--color-error` + `--color-on-error`
- **Categorical variants** (tinted): each hue → `--color-background-{hue}` bg + `--color-text-{hue}` text (see §1.2 table)
- No border on any Badge variant

Status Dot:
- Fixed **8×8px** circle (`border-radius: 50%`)
- Variant → `backgroundColor`/`color` pair: `success`→`--color-success`/`--color-on-success`, `warning`→`--color-warning`/`--color-on-warning`, `error`→`--color-error`/`--color-on-error`, `accent`→`--color-accent`/`--color-on-accent`, `neutral`→`--color-icon-secondary` bg / `--color-background-surface` ink
- Optional `pulsing` variant: opacity 1→0.5→1 pulse, 2s ease-in-out infinite (disabled under reduced-motion)

### 7.8 Banner (`Banner/Banner.tsx`)

Two-part structure — **header** (colored) + optional **content area** (neutral):
- Header: `paddingBlock: --spacing-3` (12px), `paddingInline: --spacing-4` (16px); title = Label role (14px/600); description = Supporting role (12px/400, `--color-text-secondary`)
- **Status → header background**: `info` → `--color-accent-muted`; `warning` → `--color-warning-muted`; `error` → `--color-error-muted`; `success` → `--color-success-muted` (all translucent/tinted, not solid)
- Content area (when present): `backgroundColor: --color-background-card`, `border: 1px solid --color-border` on the 3 non-top edges (continues the card silhouette below the colored header), padding matches header
- Card-container mode: whole banner gets `--radius-container` (12px) — full radius when header stands alone, top-only radius when a content area follows
- Chevron (expand/collapse) rotates 180° on expand, `--duration-fast` transition

### 7.9 Divider (`Divider/Divider.tsx`)

- Line thickness: `--border-width` (1px)
- `variant: 'subtle'` (default) → `backgroundColor: --color-border`; `variant: 'strong'` → `--color-border-emphasized`
- Optional inline label: `--text-supporting-size` (12px), `--color-text-secondary`, `paddingInline: --spacing-3` (12px)
- `isFullBleed` prop escapes container padding via negative margins reading `--container-padding-inline-*` custom properties

### 7.10 Thumbnail (`Thumbnail/Thumbnail.tsx`)

- Fixed width **64px**, square aspect ratio (`aspect-ratio: 1`)
- `borderRadius: --radius-element` (8px), `overflow: hidden`
- Empty/placeholder background: `--color-neutral`
- 1px inset border drawn as a box-shadow (not a real border, so it doesn't affect layout): `inset 0 0 0 1px --color-border`
- Placeholder icon color: `--color-icon-secondary`
- Interactive hover/press: same `::after` overlay pattern as ClickableCard (`--color-overlay-hover` / `--color-overlay-pressed`, pointer-gated hover)
- Remove/upload overlay button: fixed `--color-overlay` scrim + `--color-on-dark` icon (deliberately NOT theme-luminance-adaptive, since it sits on arbitrary user images)

### 7.11 Side Nav / Top Nav

**SideNav** (`SideNav/SideNav.tsx`):
- Expanded width: **260px**; collapsed width: `--spacing-12` (48px)
- `backgroundColor: inherit` (takes its background from the AppShell nav-area slot, not itself — see AppShell variants below)
- Sticky top/bottom sections use `--spacing-2` (8px) padding and inherit background
- Mobile "topbar" mode: fixed **48px** height, horizontal layout

**TopNav** (`TopNav/TopNav.tsx`):
- `padding: --spacing-2` (8px) all around; no explicit height/background/border in the component itself — height is intrinsic to content + padding, and background/border come from the parent **AppShell**, not TopNav
- Layout: flex (default) or 3-column grid when `centerContent` is present, for true center alignment regardless of side content widths
- Sections (`leftSection`/`rightSection`) use `gap: --spacing-4` (16px) between groups, `--spacing-1` (4px) within a group

**AppShell** (`AppShell/AppShell.tsx`) supplies the actual nav-area surface: `variant="wash"` → `--color-background-body`; `variant="surface"`/`"section"`/others → `--color-background-surface`. No explicit border is drawn between TopNav/SideNav and content in the component source examined — separation relies on the background-color contrast between `body` and `surface` tokens (and optionally a `Divider`/`Banner` component placed manually).

**Nav item** shared styling (`NavItem/navItemStyles.stylex.ts` — used by both SideNavItem and TopNavItem drawer mode):
- Row: `height: --size-element-md` (32px, or sm/lg 28/36px), `paddingInline: --spacing-2` (8px), `borderRadius: --radius-element` (8px)
- Rest: `background: transparent`, `color: --color-text-primary`, `fontSize/lineHeight: --text-label-size/leading` (14px/1.4286), `fontWeight: --font-weight-normal` (400)
- Hover (pointer-gated): `backgroundColor: --color-overlay-hover`
- Active/press: `backgroundColor: --color-overlay-pressed`
- **Selected** (current page): `backgroundColor: --color-neutral`, `fontWeight: --font-weight-medium` (500); stays `--color-neutral` through hover/active too (does not re-tint further)
- Disabled: `color: --color-text-disabled`, `cursor: not-allowed`

---

## 8. What could NOT be determined from source alone

- **The exact CSS custom-property output file** (`astryx.css`) is generated at build time by StyleX and is not checked into the repo — the values above come from the `stylex.defineVars()` *input* objects in `tokens.stylex.ts`, which StyleX compiles 1:1 into that CSS. This is authoritative for values, but note the actual selector/cascade-layer structure of the generated CSS (`@layer astryx-base`, etc.) was inferred from comments in `tailwind-theme.css`, not observed directly.
- **Whether astryx.atmeta.com's live docs site renders with the core default tokens or one of the 7 theme packages applied** — not verified by loading the site (this investigation was source-only, per the instruction to prioritize the repo). If the docs site looks visually different from the values above (e.g., a different accent than `#0064E0`), it is almost certainly because the site applies one of `butter/chocolate/gothic/matcha/neutral/stone/y2k` rather than the bare core tokens.
- **Table row minimum height** is not fixed by a token — it's derived from cell padding + line-height (compact ≈ 4px×2 + 20px line ≈ 28px; balanced ≈ 8px×2+20px ≈ 36px), not an explicit `--size-*` value.
- **Exact px height of TopNav** was not found as an explicit token (it isn't fixed — intrinsic content height + 8px padding).
- Did not fetch `Selector`, `MultiSelector`, `DropdownMenu`, `Tooltip`, `Toast`, `Switch`, `CheckboxInput`, `RadioList` — out of scope per the request but flagging since they exist in the repo if a fuller pass is needed later.
