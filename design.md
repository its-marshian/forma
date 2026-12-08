# Lathe — Design System

> The brand and design-system decisions for Lathe's UI (Milestone 2).
> Source of truth for values: `packages/ui/src/globals.css` and `packages/ui/tokens.ts`.
> Decision record: D11 and D13 in `plan.md`.

Last updated: 2026-12-08

---

## 1. Who we design for

Lathe's paying users are **UI/UX designers**, along with founders, vibe coders and developers. Designers judge a tool by its craft, so the product must not look like a generic AI-built app. Every visual choice should be **intentional, ownable and tied to the Lathe story**.

## 2. Direction: "Oxide + Machinist"

A mix of two of the four explored directions.

| Part | What it gives Lathe |
|---|---|
| **Machinist** | The editor feels like a precision instrument: graphite chrome, near-square corners, monospaced readouts (W / H / X / Y, hex values), tight neutral shadows. |
| **Oxide** | The signature. Turning steel on a lathe leaves **heat-temper colors**: straw → bronze → copper → violet → blue. That band is Lathe's mark, used only for special moments. |

**The story in one line:** a lathe shapes raw material directly into the finished object; the temper colors are the proof that something was made.

### Principles

1. **Neutral chrome, the user's design is the hero.** Editor surfaces are neutral grey (no warm or cool tint), so designers can judge their own colors accurately, as in Figma and Photoshop.
2. **One accent.** Straw is the only UI accent color. If two things compete for attention, one of them shouldn't be straw.
3. **The temper band is rare.** It means "something is being made". Overuse makes it wallpaper.
4. **Numbers are mono.** Any measurement, coordinate, size, hex or code value uses the mono font.
5. **Precise, not soft.** Small radii, tight shadows, fast motion.
6. **Dark first.** Dark is the default theme; light is fully defined.

### Rejected

| Direction | Why not |
|---|---|
| "Warm & friendly" (ember `#ea723e` on cream/charcoal, Figtree + Fraunces, soft radius) | First pass, built then replaced. Too generic: it looked like many other AI-built apps, and the warm-tinted chrome distorts designers' color judgment. |
| Cyanotype (blueprint blue + redline vermilion) | Strong for marketing, weaker inside the editor. |
| Riso (fluorescent pink + federal blue overprint) | Memorable but too loud for a dense editor; risks dating as a trend. |
| Machinist alone (signal chartreuse accent) | Chartreuse is becoming common; less ownable without Oxide's story. |

---

## 3. Color

Semantic tokens are HSL channels in `globals.css` (`:root` = light, `.dark` = dark) and are used through Tailwind classes such as `bg-background-primary` and `text-foreground-secondary`. Prefer semantic tokens over raw ramps in components.

### 3.1 Straw: the UI accent

Used for: the selected element (outline, handles, size label), primary buttons, focus rings, the selected layer, the brand text color.

| Stop | Hex | | Stop | Hex |
|---|---|---|---|---|
| straw-50 | `#fdf9ed` | | straw-600 | `#be8427` |
| straw-100 | `#f9efd2` | | straw-700 | `#98661f` |
| straw-200 | `#f3dda5` | | straw-800 | `#70491a` |
| straw-300 | `#eccd83` | | straw-900 | `#4d3114` |
| straw-400 | `#e8c268` ← core | | straw-950 | `#291a0a` |
| straw-500 | `#dba843` | | | |

Text on straw is always dark (`hsl(40 70% 10%)`), never white: white on straw fails contrast.

### 3.2 Temper: the signature band

| Token | Hex |
|---|---|
| `temper-straw` | `#e9c46a` |
| `temper-bronze` | `#c98a3e` |
| `temper-copper` | `#9a4e3a` |
| `temper-violet` | `#6b3e8c` |
| `temper-blue` | `#2f55c8` |

Apply as a gradient with the `bg-temper` utility (90°, straw → blue).

**Use only for:** the logo mark, "AI is working" indicators, the publish/success moment, and marketing hero moments.
**Never use for:** buttons, backgrounds of large panels, borders, regular text, or status colors.

### 3.3 Status colors

| Role | Token | Notes |
|---|---|---|
| Warning / needs attention | `signal-orange` `#ff6a1f` | Safety orange. |
| Success / saved | `foreground-positive` | Dark: `140 40% 62%`; light: `140 45% 28%`. |
| Destructive | `destructive` | Dark: `356 55% 24%` bg with `356 90% 92%` text; light: `356 68% 48%` bg with white text. |
| Secondary accent (new-project cards) | temper blue family | `#2f55c8` and tints. |

### 3.4 Graphite neutrals

Hue 220, 3–6% saturation: reads as neutral grey. The `gray-*` ramp keeps the old lightness stops so existing screens don't shift.

| Stop | Hex | | Stop | Hex |
|---|---|---|---|---|
| gray-50 | `#ffffff` | | gray-500 | `#5e6064` |
| gray-100 | `#c5c6c9` | | gray-600 | `#48494c` |
| gray-200 | `#a8aaad` | | gray-700 | `#313235` |
| gray-300 | `#8e9095` | | gray-800 | `#1e1e20` |
| gray-400 | `#74777b` | | gray-900 | `#19191a` |

### 3.5 Semantic tokens (HSL)

| Token | Dark (default) | Light |
|---|---|---|
| `background` | `220 4% 7%` | `220 6% 98%` |
| `background-primary` (panels) | `220 4% 10%` | `220 6% 98%` |
| `background-secondary` | `220 4% 13%` | `220 5% 95%` |
| `background-tertiary` (inputs, chips) | `220 4% 18%` | `220 5% 90%` |
| `background-hover` | `220 4% 14%` | `220 5% 94%` |
| `background-active` | `220 4% 20%` | `220 5% 89%` |
| `foreground-primary` | `220 6% 92%` | `220 8% 10%` |
| `foreground-secondary` | `220 4% 68%` | `220 5% 34%` |
| `foreground-tertiary` | `220 3% 58%` | `220 4% 42%` |
| `foreground-quadranary` | `220 3% 42%` | `220 3% 55%` |
| `foreground-brand` | `42 74% 66%` (straw-400) | `36 70% 32%` (straw-700) |
| `primary` / `primary-foreground` | `42 74% 66%` / `40 70% 10%` | `42 74% 62%` / `40 70% 10%` |
| `border` | `220 4% 16%` | `220 5% 88%` |
| `border-hover` / `border-active` | `220 3% 32%` / `220 3% 44%` | `220 4% 72%` / `220 4% 60%` |
| `ring` | `42 74% 66%` | `36 65% 45%` (darker, visible on white) |

The tokens named `background-onlook` and `foreground-onlook` are legacy names kept so existing screens keep working; rename them during the screen redesign.

---

## 4. Typography

| Role | Font | How to use |
|---|---|---|
| UI text | **Archivo** (normal width) | Default: `font-sans` |
| Display / headlines | **Archivo at 125% width**, −0.015em tracking | `font-display` |
| Numbers, readouts, code, hex | **JetBrains Mono** | `font-mono` |

- Loaded with `next/font/google` in `apps/web/client/src/app/layout.tsx` as `--font-archivo` (with the `wdth` axis) and `--font-jetbrains`.
- One family, two widths: Archivo's width axis gives wide engineered headlines and compact UI text without a second sans.
- The existing type scale (`title1`–`micro`) is unchanged for now; revisit during the screen redesign.
- **Later:** commission a custom "lathe" wordmark (using the temper band) and license a display typeface. Free Google fonts are a starting point, not what makes the brand unique.

## 5. Shape, depth and motion

**Radius: machined, near-square**

| Token | Value |
|---|---|
| `rounded-xs` | 2px |
| `rounded-sm` | 3px |
| `rounded-md` | 4px |
| `rounded-lg` | 6px (buttons, inputs) |
| `rounded-xl` | 8px (popovers) |
| `rounded-2xl` | 12px (dialogs) |

**Shadows:** neutral black, tight, each with a 1px hairline ring (`shadow-xs` … `shadow-xl`).

**Motion**

| Token | Value | Use |
|---|---|---|
| `--motion-duration-fast` | 100ms | Hovers, toggles |
| `--motion-duration-base` | 160ms | Menus, popovers |
| `--motion-duration-slow` | 260ms | Panels, dialogs |
| `ease-soft` | `cubic-bezier(0.25, 1, 0.5, 1)` | Default |
| `ease-snap` | `cubic-bezier(0.2, 0, 0, 1)` | Precise UI moves |

All durations drop to 0 under `prefers-reduced-motion`.

## 6. Components (restyled so far)

| Component | Change |
|---|---|
| Button | `rounded-lg`, 150ms `ease-soft`, slight press scale, **visible focus ring** (was missing). Default variant is straw. |
| Input | `rounded-lg`, straw focus ring. |
| Dialog | `rounded-2xl`, `shadow-xl`, light backdrop blur. |
| Dropdown menu | `rounded-lg` container. |
| Popover | `rounded-xl`. |
| Tooltip | Inverted neutral (`bg-foreground text-background`), not the accent color. |

Still to restyle: tabs, sidebar, select, color picker, the editor's own panels.

### Editor patterns

- **Selected element:** 1px straw outline, white square handles with a straw border, and a straw label in mono (`h1 · 280 × 64`).
- **Selected layer:** straw tint at 15% plus a 2px straw left edge.
- **Property readouts:** mono, label letter in `foreground-quadranary` (`W 280`).
- **AI activity:** a small temper band with a plain-language status ("Tightening hero spacing…").

## 7. Accessibility (WCAG 2.1 AA)

| Pair | Contrast |
|---|---|
| Primary text on background | 15.6:1 dark / 16.9:1 light |
| Secondary text on panels | 7.8:1 dark / 7.1:1 light |
| Straw button text | 9.5:1 dark / 8.9:1 light |
| Brand text | 11.1:1 dark / 5.5:1 light |
| Focus ring (light) vs white | 3.2:1 (meets the 3:1 rule for non-text elements) |

**Known gap:** tertiary text on `background-tertiary` is about 4.3:1, below the 4.5:1 that AA requires for small text. Fix in the accessibility pass.

## 8. Themes

- Dark is the default. The app currently sets `forcedTheme="dark"` in the root layout.
- Light is fully tokenized but **stays off** until every screen has been checked in light mode.

## 9. Open items

- [ ] Custom "lathe" wordmark and logo mark built on the temper band.
- [ ] License a display typeface once the brand is validated.
- [ ] Fix the tertiary-text contrast gap.
- [ ] Rename the `*-onlook` legacy tokens.
- [ ] Restyle the remaining components; document them in Storybook.
- [ ] Revisit the type scale during the editor shell redesign.
- [ ] Turn on the light theme after a screen-by-screen check.
- [ ] Usability-test the direction with 5 target designers (Milestone 2 design phase).
