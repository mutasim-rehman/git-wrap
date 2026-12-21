# GitWrap design spec

**The idea:** a year of code is one long line, and GitWrap wraps it to fit your screen.

"Wrap" is a word every developer already uses for text that runs off the right edge and comes back on the left, one line down. That is the whole identity. Words extrude into solid bars, bars run off the right edge, and they re-enter on the left. The wordmark, the username field, slide transitions, the contribution graphic and the share cards all use it.

How to read this document:

- All story measurements are for a 390×844 frame, written as plain numbers. Section 4.1 explains how they scale.
- Sample data (`mutasim-rehman`, 2,847 and so on) is placeholder. Never ship a number that did not come from the user's data.
- `{SITE_HOST}` is the production domain, read from config.
- Font metrics and contrast ratios here were measured, not estimated.

---

## 1. Brand

### 1.1 Name

- Written **GitWrap**: one word, capital G, capital W. Never `Gitwrap`, `GITWRAP` or `Git Wrap` in running text.
- The product is "GitWrap". A user's result is "your 2026" or "your wrap". Do not write "GitHub Wrapped" or "Wrapped" as a product name.
- Do not use the GitHub logo, Octocat or GitHub green. The landing page and the info sheet carry the line "Not affiliated with GitHub."

### 1.2 Wordmark

`Git`, then a solid bar, then `Wrap`. The bar is the "t" running on. It is exactly as tall as a capital letter and sits on the baseline.

**Stacked (primary, landing page only)**

```
Git██████████████   bar runs off the right edge
████ Wrap           bar comes back in from the left edge
```

- Row 1: `Git`, a gap of 0.07em, then a bar to the right viewport edge.
- Row 2: a bar from the left viewport edge, a gap of 0.1em, then `Wrap`, fitted to the right margin.
- Both bars are 0.69em tall and aligned to the capitals. Neither ever stops short of the viewport edge.

**Inline (story chrome, share cards, footer)**

`Git` + bar + space + `Wrap` on one line, Anybody 900 at `font-stretch: 100%`.

| Part | Size |
|---|---|
| Bar width | 0.9em |
| Bar height | 0.69em, bottom on the baseline |
| Gap between `t` and bar | 0.12em |
| Gap between bar and `W` | one normal space |
| Minimum font size | 16px |
| Clear space | 0.7em on all sides |

The wordmark is one colour, always the current field's foreground. The accessible name is "GitWrap".

**Favicon and app icon:** lime square, ink artwork, 32-unit grid. Bar A is `x12 y7 w20 h7` (touches the right edge). Bar B is `x0 y18 w20 h7` (touches the left edge). No letters.

### 1.3 The three devices

1. **Extrusion.** A word turns into a bar at cap height, as in `20████`, or `TUE█████` where the bar is a value. Text and bar share one cap-top and one baseline.
2. **Wrap.** Something that leaves on the right returns on the left one row lower.
3. **Fit.** Display type changes *width* to fill its measure. The display font has a real width axis, so nothing is distorted.

If a new element uses none of these three, it probably does not belong.

### 1.4 Voice

A dry, observant colleague who read your commit log. Specific first, funny second. State the fact, then stop.

| Write | Don't write |
|---|---|
| Tuesday did the heavy lifting. | You crushed it this year! |
| 176 reviews. That's a lot of other people's code. | You're a collaboration superstar |
| Longest gap: 13 days in July. | You took a well-deserved break |
| Dec 31 always gets its own line. | Your coding journey, visualized |
| No public contributions in 2026. | Oops! Looks like it's quiet in here |

Rules:

- Every slide headline contains a fact from the user's data. If it could apply to anyone, rewrite it.
- Sentence case everywhere. No all caps except the three-letter weekday labels. Full stops on full sentences, none on labels.
- No exclamation marks, no emoji, and none of: journey, rockstar, ninja, crushed, unlock, supercharge, 10x.
- Jokes are about the work or the calendar, never about someone's low numbers.
- Never infer why. "13 days in July" is a fact. "You took a holiday" is a guess.
- Dates are `Oct 15` and ranges are `Mar 3 to Mar 25`. Numbers use `Intl.NumberFormat('en-US')`.

### 1.5 If the year isn't over

Runs created before Dec 31 cover a partial year. This changes the design, so handle it from the start:

- Slide 2's label reads `contributions, Jan 1 to Dec 21`, using the last day fetched.
- Slide 4 draws future days as hollow boxes, never as zeros.
- Averages and percentages use days elapsed, not 365.
- Slide 1 and the share cards still say 2026.

---

## 2. Typography

### 2.1 Fonts

| Role | Google font | Weights | Axis | Use |
|---|---|---|---|---|
| Display and text | **Anybody** | 500, 800, 900 | `wdth` 50–150 | Numerals, headlines, names, sentences, buttons |
| Data and labels | **Martian Mono** | 500 | `wdth` 75–112.5 | Labels, dates, small values, controls |

Anybody is squarish and blunt, and its width axis goes from very narrow to very wide. Martian Mono has the same squared curves, so the two look related. There is no third typeface.

```ts
import { Anybody, Martian_Mono } from 'next/font/google';

export const display = Anybody({
  subsets: ['latin', 'latin-ext'],
  axes: ['wdth'],
  variable: '--font-display',
  display: 'swap',
});

export const mono = Martian_Mono({
  subsets: ['latin', 'latin-ext'],
  axes: ['wdth'],
  variable: '--font-mono',
  display: 'swap',
});
```

- Leave `weight` unset so the variable files load. `axes` only works that way.
- Set width with `font-stretch: 75%`, not `font-variation-settings`.
- Letter-spacing on display type is `0`. Change the width axis instead of tracking. The headline style is the one exception, at `-0.01em`.
- The web subsets do not contain `↵` or `→`. Draw arrows and the wrap mark as SVG (section 2.6).

### 2.2 Measured metrics (Anybody 900)

| Metric | Value |
|---|---|
| Cap and numeral height | 0.69em |
| Descender (`p`, `g`) | 0.25em below baseline |
| Comma tail | 0.20em below baseline |
| With `line-height: 0.8`: top of capitals | top of the box |
| With `line-height: 0.8`: baseline | 0.68em from the top of the box |

Two rules follow:

- **Bar alignment.** For text at `line-height: 0.8`, a matching bar has the same `top` as the text box and `height: 0.69em`.
- **Comma clearance.** Whatever sits below a number with a comma starts at least 0.24em below that number's baseline. Commas will hit the label otherwise.

### 2.3 Fit: the core type behaviour

Text width is linear in `wdth`, so two measurements solve it. No search loop is needed.

```ts
// Measure at the chosen font size, after document.fonts.ready.
function fit(target: number, w50: number, w100: number, fontSize: number) {
  if (w50 > target) return { stretch: 50, fontSize: fontSize * (target / w50) };
  const stretch = 50 + ((target - w50) / (w100 - w50)) * 50;
  return { stretch: Math.min(150, stretch), fontSize };
}
```

- Too long at 50%: the font size drops until it fits. Never truncate a hero.
- Too short at 150%: leave it left-aligned at 150%. Do not raise the font size.
- Measure in a hidden element before the slide enters. Users must never see it refit.
- Refit on resize.

### 2.4 Story type scale (390×844)

| Token | Font | Size / line-height | Weight | Stretch |
|---|---|---|---|---|
| `hero` | Anybody | per slide, 92–236 / 0.8 | 900 | fit |
| `figure-l` | Anybody | 72–96 / 0.8 | 900 | 75% |
| `figure-m` | Anybody | 34–56 / 0.8 | 900 | 75% |
| `headline` | Anybody | 34 / 1.02, `-0.01em` | 800 | 88% |
| `title` | Anybody | 28 / 1.1 | 800 | 88% |
| `lead` | Anybody | 20 / 1.35 | 500 | 100% |
| `body` | Anybody | 17 / 1.35 | 500 | 100% |
| `button` | Anybody | 22 or 17 / 1 | 800 | 88% |
| `label` | Martian Mono | 12 / 1.5 | 500 | 75% |
| `micro` | Martian Mono | 10 / 1.2 | 500 | 75% |

- `micro` is only for the date gutter on slide 4. Nothing else goes below 12.
- Rendered minimums: `body` 15px, `label` 11px, `micro` 9px.
- Headlines are at most 3 lines. If one overflows, step down to 28.
- Use `text-wrap: balance` on headlines and `text-wrap: pretty` on body text.

### 2.5 Desktop type (outside the story frame)

| Element | Size | Style |
|---|---|---|
| Landing wordmark | 380 | 900, `Git` at 100%, `Wrap` fit |
| Landing username input | 84 | 800, 75%, then fit |
| Landing submit | 44 / 1.0 | 800, 75% |
| Landing intro | 22 / 1.35 | 500, 100% |
| Landing section heading | 56 / 1.0 | 800, 88% |
| Gallery slide title | 28 | `title` |
| Gallery labels and controls | 13 | `label` |

### 2.6 Numerals and icons

- Heroes use default proportional figures, which are tighter. Columns of numbers use `font-variant-numeric: tabular-nums`.
- Always show the exact number. No `2.8k`, except stars on slide 7 at 100,000 or more.
- Icons are inline SVG on a 16 grid, `stroke-width: 2`, `stroke-linecap: square`, `stroke-linejoin: miter`, `fill: none`:

| Icon | Path |
|---|---|
| Wrap | `M3 3H13V10H4M7 6.5L3.5 10L7 13.5` |
| Close | `M3 3L13 13M13 3L3 13` |
| Pause | `M5 3V13M11 3V13` |
| Play | `M4 3L13 8L4 13Z` (filled) |
| Next | `M6 3L11 8L6 13` |
| Previous | `M10 3L5 8L10 13` |

---

## 3. Colour

### 3.1 Tokens

```css
:root {
  --ink:       #0D0F12;  /* obsidian */
  --soot:      #1C1F24;  /* gallery wall, dark */
  --ash:       #8E9198;  /* secondary text on ink only */
  --bone:      #EFE8DA;  /* warm paper */
  --plaster:   #D6CEBD;  /* gallery wall, light */
  --flint:     #5C584F;  /* secondary text on bone only */
  --lime:      #C5F22B;
  --vermilion: #F53A0E;
  --cobalt:    #0A41E0;
  --ice:       #C3D0FF;  /* secondary text on cobalt only */
}
```

There are no gradients, shadows, glows, blurs or translucent panels anywhere. Colour is flat, like ink on paper.

### 3.2 Contrast

| Pair | Ratio | Allowed for |
|---|---|---|
| bone on ink | 15.7 | everything |
| lime on ink | 14.7 | everything |
| ink on lime | 14.7 | everything |
| ice on ink | 12.6 | everything |
| ash on ink | 6.1 | everything |
| cobalt on bone, bone on cobalt | 6.1 | everything |
| flint on bone | 5.8 | everything |
| lime on cobalt | 5.7 | everything |
| ink on vermilion, vermilion on ink | 5.0 | everything |
| ice on cobalt | 4.8 | everything |
| vermilion on bone | 3.1 | **bars, and type 24px or larger at 800+ only** |
| bone on vermilion | 3.1 | **bars only. Text on vermilion is ink.** |
| cobalt on ink | 2.6 | **never for text or thin marks** |
| lime on bone | 1.1 | **never** |
| vermilion on lime or cobalt | under 3 | **never for text** |

### 3.3 Schemes

Each slide uses one scheme: one flat field, one foreground, one signal colour. The signal marks *the single most important thing* on the slide.

| Scheme | Field | Foreground | Secondary | Signal |
|---|---|---|---|---|
| **Night Build** | ink | bone | ash | lime or vermilion |
| **Fresh Merge** | lime | ink | ink | none, one-colour print |
| **Hard Copy** | bone | ink | flint | vermilion or cobalt |
| **Deep Work** | cobalt | bone | ice | lime |
| **Hotfix** | vermilion | ink | ink | none, one-colour print |

### 3.4 Which slide uses which

| # | Slide | Scheme | Signal | Desktop wall |
|---|---|---|---|---|
| 1 | Opening | Night Build | lime | soot |
| 2 | Total | Fresh Merge | none | ink |
| 3 | Rhythm and streaks | Hard Copy | vermilion | plaster |
| 4 | Cadence | Deep Work | lime | ink |
| 5 | Languages | Night Build | band colours | soot |
| 6 | Shipped | Hotfix | none | ink |
| 7 | Collaboration | Hard Copy | cobalt | plaster |
| 8 | Archetype | **the user's colour** | none | ink |
| 9 | Achievements | Night Build | vermilion | soot |
| 10 | Finale | Hard Copy, card in **the user's colour** | none | plaster |

**The user's colour** is Fresh Merge, Hotfix or Deep Work, set by archetype (section 5.8). It colours slide 8 and every share card, so a feed full of GitWraps is not all one colour.

Two neighbouring slides never share a field. If skipping slides puts the archetype slide next to its own colour, move the user's colour to the next one in the order lime, vermilion, cobalt, and use that on the cards too.

Set `<meta name="theme-color">` to the current field on every slide change.

---

## 4. Layout

### 4.1 Scaling the story frame

A real phone browser with its toolbars showing is about 390×664, not 844. The width axis solves this: on a short screen, type gets shorter and **wider**, so it still fills the measure.

```css
.story {
  container-type: size;
  width: 100%;
  height: 100dvh;
}
.slide {
  --u: calc(100cqw / 390);                        /* horizontal unit */
  --v: calc(100cqh / 844);                        /* vertical unit */
  --t: min(var(--u), max(var(--v), 0.85 * var(--u))); /* text unit */
}
```

| Scales with | What |
|---|---|
| `--u` | x positions, widths, side margins, `label`, `body` |
| `--v` | y positions, bar heights, graphic heights, `hero` and `figure` font sizes |
| `--t` | `headline`, `title`, `lead` |

After sizing by `--v`, run `fit` against the `--u` width. When the frame is shorter than 600px, drop the elements marked *optional* on each slide.

### 4.2 Story zones (390×844)

| Zone | y | Contents |
|---|---|---|
| Progress | 12–16 | Segments |
| Chrome | 22–66 | Wordmark left, pause and close right |
| Content | 80–764 | The slide |
| Footer | 780–824 | Note left (max 232 wide), `Summary` right |

- Side margins are 24, so the measure is 342 (x 24 to 366).
- Bars may cross the margin only when they touch the screen edge. Text never crosses it.
- Add `env(safe-area-inset-top)` above the progress row and `env(safe-area-inset-bottom)` below the footer. The field colour fills both.
- Slides are left-aligned. Nothing is centred.

### 4.3 Story chrome

**Progress segments**
- One per slide actually shown, 4 tall, 4 gap, square ends, x 24 to 366.
- Foreground at 40% opacity when upcoming, 100% when done. The current one fills left to right over the slide's dwell time.
- Wrapper: `role="progressbar"`, `aria-valuetext="Slide 3 of 10: Rhythm"`.

**Controls**
- Wordmark at x 24, 16px. It links home.
- Pause/play and close are at the right, 16px icons in 44×44 hit areas. The close icon's right edge sits at x 366.
- `Summary` is a 12px `label`, underlined (2px thick, 4px offset), in a 44px-tall hit area at bottom right. It jumps to slide 10. It is hidden on slide 10.

**Tap zones**
- From y 72 to y 772. Left 30% goes back, right 70% goes forward. No visible affordance beyond the hint on slide 1.
- Real buttons and links sit above the tap zones.
- Press and hold for 200ms pauses and fades the chrome out over 120ms. Release resumes and does not advance.
- A horizontal swipe over 48px also navigates.
- Tapping forward during an entrance animation finishes the animation. The next tap advances.

**Keyboard:** `→` or `Space` next, `←` back, `P` pause, `End` summary, `Home` start, `Esc` close. When focus is on a button, `Space` activates the button.

**Focus ring:** 3px solid foreground, 3px offset, square corners.

**Auto-advance dwell**

| Slide | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Seconds | 6 | 7 | 8 | 9 | 8 | 8 | 8 | 9 | 10 | never |

The timer starts after the entrance finishes. It pauses when the tab is hidden, when a sheet is open, and when a control has keyboard focus. It is off under reduced motion.

**Screen readers:** each slide is a `<section>` with its headline as `<h2>`. Announce the headline in a polite live region on change. Every graphic has a text equivalent.

### 4.4 Mobile

The story is full-bleed with no frame, border, radius or page background. In phone landscape, show the gallery frame without wall text.

### 4.5 Desktop gallery (1440×900)

The story hangs on a wall as one print, and **the bars run out of the frame and across the wall**. This is the desktop signature.

- Use the gallery from 768px wide and 600px tall.
- Frame: `height: min(100vh - 96px, 920px)`, `aspect-ratio: 390 / 844`, centred. At 1440×900 that is 372×804, from x 534 to 906.
- The frame has square corners, no shadow and no phone bezel. The wall colour (section 3.4) does the separating.
- The wall colour changes with the slide transition, over 420ms.

**Wall text** (from 1100px wide, colour bone on dark walls and ink on plaster)

| Position | Contents |
|---|---|
| Top left, x 48 y 44 | Slide title (28), then `5 of 10` below it (13) |
| Top right, x 48 from right, y 46 | `All slides` button |
| Bottom left, y 834 | `Previous`, `Pause`, `Next`, 24px apart |
| Bottom right, y 834 | `Skip to summary` |

Slide titles: The opening, The count, The rhythm, The long line, The languages, The shipping, The company, The archetype, The record, The wrap.

When wall text is visible, hide the frame's own pause, close and `Summary` controls, and put `Close` beside `All slides`.

`All slides` opens a 360px panel from the right edge in solid ink: ten rows, 56px tall, `title` type, current row in lime. No thumbnails.

**Bars that cross the wall**

| Slide | What extends to the viewport edges |
|---|---|
| 1 | Top bar to the right, lower bar to the left |
| 5 | Every language band, both directions. Height carries the value, so width is free. |
| 6 | Each wrap mark, out to its own side |
| 8 | The emblem line, both ends |
| 2, 3, 4, 7, 9, 10 | Nothing. On 2, 3 and 7 bar length is data, so extending it would lie. |

Draw extensions in one layer that spans the viewport behind the frame, at matching y positions, and overlap the frame edge by 1px to avoid a hairline seam.

### 4.6 Landing page, desktop (1440×900)

Field: lime. Everything else: ink. **The wordmark is the form.** The bar after `Git` is the username field, and the bar before `Wrap` is the submit button. Read across, it says "Git *octocat* / Wrap".

Scale with `--lu: min(100vw / 1440, 100vh / 900)`. Bars always reach the real viewport edges.

| Element | Position and size |
|---|---|
| Top-left label | x 48, y 36. `Your GitHub year,` then a native year select showing `2026` |
| Top-right link | right 48, y 36. `See a sample` |
| `Git` | x 40, top 120, 380px, stretch 100% |
| Username bar | x 690 to right edge, y 120, height 262, ink |
| Field label | inside bar, x +40, y +32. `GitHub username`, bone |
| Input | inside bar, x +40, y +104. 84px, 800, bone. Placeholder `octocat` in ash |
| Submit bar | x 0 to 330, y 430, height 262, ink |
| Submit text | x 48, y +104. `Wrap my / 2026`, 44px, lime |
| `Wrap` | x 370, top 430, 380px, fit to the right margin (40) |
| Intro | x 48, bottom 48, 560 wide |
| Small print | right 48, bottom 48, 360 wide |

- Intro: "Every commit, review and 2 a.m. fix from your year, set as one long line and wrapped to fit your screen."
- Small print: "Public activity only. No sign-in. Not affiliated with GitHub."
- **As the user types, the name narrows to stay in the bar.** It starts at 75% stretch, narrows to 50%, then the size drops to a floor of 32px (24px on mobile). GitHub names can be 39 characters.
- The whole username bar is a `<label>`, so clicking anywhere focuses the input. On focus, the caret is lime and a 6px lime rule appears along the bar's bottom edge.
- Submit hover and focus: the bar extends 24px to the right over 180ms, into the gap before `Wrap`.
- Set `autocapitalize="none"`, `autocorrect="off"`, `spellcheck="false"`. Strip a leading `@` and accept a pasted `github.com/name` URL.
- Validation text replaces the field label, in bone: "Letters, numbers and single hyphens only."

**Below the fold** there is one section, on bone, padding 120 top and bottom, x 48:

- Heading: "What it reads"
- Two columns, 1fr 1fr, 48 gap, each row in 22px `body` with a 2px ink rule above and 16px padding.
- The left column's rows start with `+` in cobalt: public commits, pull requests, reviews and issues; languages in the repos you worked on; stars and forks on your repos.
- The right column's rows start with `−` in ink: private code; file contents; anything that needs your password.
- The engineer must check this list against what the app actually fetches.

Do not add testimonials, a feature grid, logos, a pricing block or a second call to action.

### 4.7 Landing page, mobile (390×844)

The wordmark takes three rows, and the middle one is the full-width field.

| Element | Position and size |
|---|---|
| Top label with year select | x 24, y 24 |
| `Git` | x 21, top 84, 150px, stretch 100% |
| Bar after `Git` | x 282 to right edge, y 84, height 104 |
| Username bar | full width, y 208, height 104. Label at +14, input at +42, 40px |
| Bar before `Wrap` | x 0 to 24, y 332, height 104 |
| `Wrap` | x 38, top 332, 150px, fit to x 366 |
| Intro | x 24, y 500, 19 / 1.35, 330 wide |
| Submit | x 24 to 366, y 640, height 64, ink, lime text, 22px |
| Small print | x 24, y 740 |
| `See a sample` | x 24, y 796 |

Below 700px tall, let the page scroll. Do not shrink the form. Keep the submit button in the document flow, not fixed.

---

## 5. The ten slides

Standard entrance, unless a slide says otherwise: field wipe (section 6.2), then headline, then hero, then supporting data, then footer.

Skipped slides disappear completely, including their progress segment, and the total count changes. Slides 1, 2, 8 and 10 always show when the user has at least one contribution.

### 5.1 Opening reveal (Night Build)

**Says:** this is your year, and here is the idea.
**Hero:** the year, wrapping around the screen.

| Element | Position and size |
|---|---|
| Username | `headline`, x 24, y 96. Fit down to 22px, then break at a hyphen |
| `20` | x 24, top 188, 236px, fit to 240 |
| Top bar | x 276 to right edge, y 188, height 163, lime |
| Lower bar | x 0 to 112, y 398, height 163, lime |
| `26` | x 130, top 398, 236px, fit to 236 |
| Lead | y 660, 300 wide, `lead` |
| Footer note | "Tap to turn. Hold to pause." in ash |

- Lead: "365 days, one line. We wrapped it to fit your phone." On desktop, end with "your screen." Use 366 in leap years.
- Desktop footer note: "Arrow keys to turn. P to pause."
- For other years, split the digits the same way.
- Do not show the avatar. A round photo breaks the poster.

**Motion:** `20` appears at once. The top bar shoots right (320ms). The lower bar then enters from the left (320ms) and pushes `26` in from 40px left. The lead fades in. Total 1.1s.

### 5.2 Total contributions (Fresh Merge)

**Says:** how much.
**Hero:** the total.

| Element | Position and size |
|---|---|
| Headline | y 96, 2 lines |
| Total | x 22, top 200, 205px, fit to 342 |
| Label | y 396, `label`. "contributions, Jan 1 to Dec 21" |
| Four rows | first at y 470, pitch 66 |
| Row bar | starts at x 0, height 8, length = value ÷ largest value × 366, minimum 4 |
| Row number | x 24, bar y + 16, 34px `figure-m`, prefixed `+` |
| Row name | x 170, on the number's baseline, 13px mono |
| Closing line | y 736, `body` |

- Headline: "You showed up / 2,847 times." With fewer than 100: "2026, in / 64 moves."
- Rows, in this order: commits, pull requests, reviews, issues. Omit zero rows and close the gap.
- With 3 or fewer digits, set the hero at 260px. `47` then fits at about 102% stretch. A single digit stops at 150% and leaves space on the right, and that is fine.
- If the total includes private contributions, add the row `+214 private`. The rows must add up to the total. If they cannot, add `+n other`.
- Closing line: "That's 7.8 a day, weekends included." Below 1 a day, use "Spread over 41 days." *(optional)*

**Motion:** digits rise from behind a clip at the baseline, 40ms apart, 480ms each. Then the bars grow from the left edge, 60ms apart. No counting up from zero, because it makes people wait for the one number they came for.

**Skip:** never.

### 5.3 Rhythm and streaks (Hard Copy)

**Says:** when you work.
**Hero:** the weekday stack. **Second:** the longest streak.

| Element | Position and size |
|---|---|
| Headline | y 96, 2 lines |
| Seven weekday rows | first at y 196, pitch 46, Mon to Sun |
| Weekday name | x 24, 48px, 900, 75%, cap height 33 |
| Value bar | x 128, height 33, length = value ÷ largest × 200, minimum 3 |
| Value | 8 after the bar, `label` |
| Streak number | x 22, top 560, 190px, stretch 75%, vermilion, max 200 wide |
| Streak text | right of the number + 14, y 612, `body`. "days in a row, Mar 3 to Mar 25" |
| Footer note | "Longest gap: 13 days in July." in flint *(optional)* |

- Names and bars share cap-top and baseline, so each row reads as one extruded word.
- The busiest day, name and bar, is vermilion. Everything else is ink. If days tie, highlight the first and use the tie headline.

| Condition | Headline |
|---|---|
| Clear busiest weekday | Tuesday did / the heavy lifting. |
| Weekend share 40% or more | Weekends did / the heavy lifting. |
| Top two within 3% | Tuesday and Thursday / split the work. |
| All seven within 15% | Every day looked / like a workday. |

- **Hours:** if there are reliable local commit times, add one line at y 740 in `body`: "Most commits landed between 10 p.m. and midnight." GitHub's calendar has no hours, and UTC times presented as local are wrong. If in doubt, leave it out.
- **Streak under 3 days:** replace the streak block with active days: `64`, "days with at least one contribution".
- **Skip** when there are fewer than 10 active days.

**Motion:** bars extrude from their names, top to bottom, 50ms apart, 420ms each. The busiest day turns vermilion last. Then the streak number appears.

### 5.4 Cadence: the long line (Deep Work)

**Says:** the shape of your year.
**Hero:** all 365 days as one line of strokes, wrapped every 28 days like a paragraph.

28 days is exactly four weeks, so weekdays line up vertically and quiet weekends become visible channels down the page. 365 is 13 × 28 + 1, so Dec 31 always lands alone on row 14. Typesetters call that a widow. Point it out.

| Element | Position and size |
|---|---|
| Headline | y 96. "Your year, set / 28 days to the line." |
| Rows | 14, first baseline at y 238, pitch 36 |
| Date gutter | x 24, `micro`, ice. First date in each row: `Jan 1`, `Jan 29`, `Feb 26`… |
| Day strokes | x = 78 + column × 10.29, width 7 |
| Stroke height | `max(4, 30 × sqrt(count ÷ max))` |
| Zero day | 7 × 2, ice, on the baseline |
| Future day | 7 × 6, 1px ice outline, no fill |
| Peak day | lime |
| Widow note | x 98 on row 14, `micro`, ice. "Dec 31 always gets its own line." |
| Caption | y 744, `body`. "41 on Oct 15." in lime, then "Your loudest day." in bone |

- Square ends, no rounded corners. This is a line of type, not a grid of tiles. No tinted cells and no 7-row layout.
- The square root keeps ordinary days visible next to a huge one. Say so in the info sheet: "Stroke height uses a square-root scale."
- Leap years put two days on row 14. Change the note to "Dec 30 and 31 get their own line."
- Render as a single SVG. The text equivalent is a visually hidden table of monthly totals.
- On desktop, hovering a stroke replaces the caption with "12 on Mar 4". On touch, no scrubbing, because it fights the tap zones.
- **Skip** when there are fewer than 10 active days.

**Motion:** the line is typed. A clip reveals each row left to right, 90ms per row, one after another (1.26s). The peak then turns lime and its caption appears. Animate 14 row clips, not 365 elements.

### 5.5 Languages (Night Build)

**Says:** what you wrote it in.
**Hero:** language names stacked like wood type. **Band height is the share.**

| Element | Position and size |
|---|---|
| Headline | y 96, 2 lines |
| Band stack | full width, y 196 to 756 (560 tall) |
| Band height | share × 560, minimum 44. Take the excess from the largest band |
| Name | x 24, fit to 274 |
| Percentage | right 24, 8 from the band's bottom, 12px mono |
| Footer note | how it was measured, in ash |

**Name size.** `(band height − 20) ÷ (0.69 × lines + 0.27 × lines containing g, j, p, q or y)`. The second part stops descenders hitting the next line or band. The first line's cap-top is 10 below the band's top. Then run `fit`.

**Two-line names.** If the band is at least 180 tall and the name has 8 or more characters, break it into two lines at an internal capital (`Type / Script`), otherwise at the middle. No hyphen. The gap between baseline and the next cap-top is 0.27em after a line with descenders, otherwise 14.

**Band colours are by rank, not by language.** Do not use GitHub's language colours.

| Rank | Band | Text |
|---|---|---|
| 1 | lime | ink |
| 2 | vermilion | ink |
| 3 | bone | ink |
| 4 | cobalt | bone |
| 5, or `Other` | ash | ink |

Show at most 5 bands. With 6 or more languages, show the top 4 and `Other`. Languages under 3% always go into `Other`.

| Condition | Headline |
|---|---|
| One language, or 90% or more | TypeScript. / Just TypeScript. |
| Top share 60–89% | Mostly TypeScript. |
| Top two within 8 points | TypeScript and Rust, / neck and neck. |
| Otherwise | TypeScript led. / Rust kept up. |

The footer must describe the real method, for example "By commits, using each repo's main language." or "By code size in repos you committed to." Do not imply line-by-line authorship.

**Skip** when no repo has a detected language.

**Motion:** bands wipe in from the left, largest first, 70ms apart, 420ms each. Each name goes from 50% stretch to its fitted width over 500ms as its band lands.

### 5.6 What you shipped (Hotfix)

**Says:** where the work went.
**Hero:** the top repository's name, huge, wrapped with visible wrap marks.

| Element | Position and size |
|---|---|
| Headline | y 96. "What you shipped" |
| Repo name | x 24, first line top 168, 104px, pitch 100, up to 3 lines, each fit to 322 |
| Exit mark | on every line but the last: x 356 to right edge, line top, height 72 |
| Entry mark | on every line but the first: x 0 to 14, line top, height 72 |
| Summary | y 476, `body`, 320 wide |
| Next 3 repos | first at y 580, pitch 48. Name in `title`, commits right-aligned in mono |
| Footer note | "commits, by repository" |

**Breaking the name:** break after `-`, `_` or `.` first, keeping the character. Merge short pieces while a line stays at 9 characters or fewer. If a piece is still over 10, break it in the middle. If it needs more than 3 lines, spread the characters evenly over 4 lines at 78px with a 75 pitch and 54-tall marks. Past 60 characters, end line 4 with an ellipsis. The summary starts 108 below the last line's top (y 476 for 3 or 4 lines), and the repo list starts 104 below that.

- Summary: "Your main act: 812 commits, 94 merged pull requests, 11 releases." Omit any part that is zero.
- Names are links to the repo, underlined on hover and focus only.
- Never show a private repo's name. Count it as "a private repo" in the list, and never make it the hero.
- Secondary repo names are cut with an ellipsis at 260 wide.
- One repo only: replace the list with "One repo. All year." in `title`.
- **Skip** when there are no commits to public repos.

**Motion:** line 1 wipes in left to right, its exit mark hits the edge, the entry mark appears one row down, line 2 wipes in, and so on. 260ms per line. This is the clearest showing of the wrap idea, so keep it crisp.

### 5.7 Open source and collaboration (Hard Copy, cobalt)

**Says:** what you gave and what came back.
**Hero:** the larger story of the two, in the headline. The graphic has bars entering from opposite edges.

| Element | Position and size |
|---|---|
| Headline | y 96, up to 3 lines, cobalt |
| `You gave` | x 24, y 232, `label`, cobalt |
| Given bars | start at x 0, first at y 260, pitch 66, height 40, cobalt |
| `You got` | right-aligned to x 366, y 500, `label`, ink |
| Got bars | start at the right edge, first at y 528, pitch 66, height 40, ink |
| Numbers | 10 beyond the bar's inner end, 34px `figure-m` |
| Row names | under the number, `label` |
| Closing line | y 740, `body`, ink. "Most time spent in vercel/next.js." *(optional)* |

- **Given:** reviews, PRs merged in other people's repos, issues opened in other people's repos.
- **Got:** stars, PRs from other people, forks.
- Bar length is value ÷ the largest *in its own group* × 180, minimum 8. Stars would flatten everything on a shared scale. The two groups use different colours and labels so they don't read as one chart.
- Label stars "stars gained" only if the app can count stars added this year. Otherwise write "stars, all time".
- Omit zero rows.

| Condition | Headline |
|---|---|
| 20 or more reviews | You read 176 pull / requests that / weren't yours. |
| 1 or more outside PRs merged | 38 of your pull / requests landed in / other people's repos. |
| Mostly received | 64 pull requests / arrived from / other people. |
| Issues only | You opened 21 / issues elsewhere. |

- **Empty:** if both groups are zero but the user has 50 or more contributions, show the solo version: "Solo album." in a fitted hero at y 200, then "No features this year. Every contribution was in your own repos." in `lead`. Otherwise skip.

**Motion:** given bars come in from the left, then got bars from the right, 60ms apart, 420ms each. Numbers fade in as each bar lands.

### 5.8 Developer archetype (the user's colour)

**Says:** what kind of year it was.
**Hero:** the archetype name and its emblem. The emblem is the line itself, bent into a shape. It enters at the left edge and leaves at the right.

| Element | Position and size |
|---|---|
| Label | y 96. "Your archetype" |
| Emblem | x 0 to 390, y 150 to 475 |
| `The` | x 23, top 530, 44px, stretch 100% |
| Name | x 22, top 574, 92px, fit to 342 |
| Reason | y 664, `body`, 330 wide, up to 3 lines |

**Emblem SVG:** `viewBox="0 0 120 100"`, `preserveAspectRatio="none"`, `fill="none"`, `stroke-width="8"`, `stroke-linejoin="miter"`, foreground colour.

Check in this order. The first match wins, so results are repeatable.

| # | Name | Rule | Colour | Path |
|---|---|---|---|---|
| 1 | The Night Shift | reliable hours, and 40% or more of commits from 10 p.m. to 5 a.m. | cobalt | `M0 40H30A30 30 0 0 0 90 40H120` |
| 2 | The Weekender | 40% or more on Sat and Sun | vermilion | `M0 90H62V20H77V90H92V20H107V90H120` |
| 3 | The Second Reader | 40 or more reviews, and 25% or more of the total | cobalt | `M0 20H100V50H20V80H120` |
| 4 | The Sprinter | busiest 10% of active days hold 45% or more | vermilion | `M0 90H70V10H86V90H120` |
| 5 | The Long Hauler | 70% or more of commits in one repo | vermilion | `M0 50H120` with `stroke-width="36"` |
| 6 | The Polyglot | 5 or more languages at 8% or more each | lime | `M0 90H24V70H48V50H72V30H96V10H120` |
| 7 | The Metronome | active on 65% or more of days, or a streak of 30 or more | lime | `M0 90H15V20H30V90H45V20H60V90H75V20H90V90H120` |
| 8 | The All-Rounder | everyone else | cobalt | `M0 90H95V20H25V90H120` |

The thresholds are starting points. Test them on real accounts, and adjust if any one archetype takes more than about a third of users.

| Archetype | Reason |
|---|---|
| Night Shift | 46% of your commits landed after 10 p.m. The build was quiet, at least. |
| Weekender | 44% of your work happened on a Saturday or Sunday. |
| Second Reader | 176 reviews. A lot of code got better because you read it first. |
| Sprinter | Your 14 busiest days hold half the year. |
| Long Hauler | 81% of your commits went to one repo. No turns. |
| Polyglot | Five languages, all of them in real use. |
| Metronome | You contributed on 241 of 355 days. |
| All-Rounder | 2,310 commits, 318 pull requests, 176 reviews. No single habit explains you. |

**Skip:** never. With fewer than 20 contributions, use The All-Rounder with the reason "Not much to go on yet, so here's an open one."

**Motion:** the emblem is revealed left to right by a clip (900ms, linear). The name goes from 50% stretch to fitted (500ms). The reason fades in. Use a clip rather than `pathLength`, because dashes break when the SVG is stretched.

### 5.9 Achievements (Night Build, vermilion)

**Says:** the moments worth remembering.
**Hero:** the single best record. The rest get smaller as they go, like credits on a gig poster. No badges, medals, icons or cards.

| Element | Position and size |
|---|---|
| Headline | y 96, vermilion. "For the record" |
| Record 1 | value x 22, top 160, 200px, stretch 75%, vermilion, max 342 wide |
| Record 1 text | y 330, `lead`, 320 wide |
| Record 2 | top 430, 96px |
| Record 3 | top 540, 72px |
| Record 4 | top 630, 56px |
| Record 5 | top 710, 56px *(optional)* |
| Records 2–5 | value at x 24 in bone (max 134 wide, shrink to fit), text at x 170, 196 wide, `body` |

Show 3 to 5, in this order of preference. Skip any already used as the hero of slide 3 or as the archetype reason.

| Record | Value | Text | Needs |
|---|---|---|---|
| Biggest day | `41` | contributions on Oct 15, your biggest day of the year. | 10 or more |
| Longest streak | `23` | days straight, your longest run | 7 or more |
| First outside merge | `1st` | merged PR in vercel/next.js | first ever, verified |
| Releases | `11` | releases published | 3 or more |
| New repos | `9` | new repos started | 3 or more |
| Languages | `5` | languages with real mileage | 4 or more |
| Busiest month | `Oct` | was your busiest month, with 412 | 100 or more in total |
| Merged PRs | `94` | pull requests merged | 10 or more |
| Active days | `241` | days with a contribution | 100 or more |
| Latest commit | `2:14` | a.m., your latest commit | reliable hours |
| Account age | `8` | years on GitHub | 5 or more |

No percentiles or rankings against other developers. The app has no data for that.

**Skip** when fewer than 3 qualify.

**Motion:** record 1 wipes in, then the others one at a time, 120ms apart, each sliding 24px from the left.

### 5.10 Finale (Hard Copy, card in the user's colour)

**Says:** take it with you.
**Hero:** the real share card, not a mock-up of it.

| Element | Position and size |
|---|---|
| Headline | y 88, 28px. "That's the year. / Pass it on." |
| Card preview | x 24, y 160, inside a 342 × 342 area |
| Format switch | y 518, three joined 114 × 44 buttons: `Square`, `Story`, `Wide` |
| `Share image` | y 582, 342 × 60, ink, bone text |
| `Download`, `Copy link` | y 654, two buttons 165 × 52, 12 apart, 2px ink border |
| `How this is counted` | y 730, left, `label`, underlined, opens the info sheet |
| `Replay` | y 780, left, text button |
| `Wrap someone else` | y 780, right, text button |

- The format switch is a radio group. Selected is solid ink with bone text. The preview changes shape inside the same area, left-aligned.
- `Share image` uses `navigator.share` with the PNG file. If file sharing isn't supported, it opens a sheet with `Post to LinkedIn`, `Post to X` and `Download for Instagram`.
- After copying, the label reads "Link copied" for 2 seconds. After download, "Saved".
- While the PNG is being made, the button reads "Making your image". If it fails: "That image didn't render. Try again."
- Prefilled post: "2,847 contributions, mostly TypeScript, apparently a Metronome. My 2026, wrapped:" and the link. It must be editable.
- Tap zones cover only y 72 to 150 here, so buttons can't be missed.
- Below the 600px cut-off, `Download` and `Copy link` stay and the preview shrinks.

**Motion:** the card drops in from 24px above, once. No confetti.

### 5.11 Info sheet

Slide 10 and the desktop wall link to "How this is counted". It is a solid bone sheet from the bottom (mobile) or right (desktop), listing the date range, time zone, data sources, the square-root scale, and what private activity does and doesn't show.

---

## 6. Motion

### 6.1 Principles

1. **Things travel sideways.** Lines go left to right and return on the left. No floating, drifting, pulsing or parallax.
2. **One thing at a time.** Only one element moves while the user is reading another.
3. **Land and stop.** No bounce, no idle loops. Once a slide settles, only the progress segment moves.
4. **Readable in one second.** The hero is legible within 1s and the whole slide is still within 2s.

### 6.2 Tokens

```ts
export const ease = {
  out:  [0.16, 1, 0.3, 1],   // arriving
  wipe: [0.7, 0, 0.2, 1],    // field changes
} as const;

export const duration = {
  tap: 0.12, fade: 0.2, enter: 0.42, stretch: 0.5, wipe: 0.42,
} as const;

export const stagger = { digit: 0.04, row: 0.06, record: 0.12 } as const;
```

**Slide change, the wrap:** the new slide sits on top and is revealed with `clip-path` from `inset(0 100% 0 0)` to `inset(0 0% 0 0)`, 420ms, `ease.wipe`. Going back starts from `inset(0 0 0 100%)`. The old slide stays still beneath. Its content does not animate out. Entrance animation begins 240ms into the wipe.

**What to animate:** `transform`, `opacity` and `clip-path`. Bars use `scaleX` with `transform-origin: left` (right for `You got`). `font-stretch` causes layout, so limit it to one element at a time (the bands on slide 5 are the exception), 500ms at most, with `contain: layout`.

**Rapid taps:** three quick taps must land three slides ahead. Cancel running animations and never queue them.

**Going back** to a slide already seen shows it in its finished state.

### 6.3 Reduced motion

Use `useReducedMotion()` and a CSS media query.

| Normal | Reduced |
|---|---|
| Wipe between slides | 120ms opacity fade |
| Entrances, stretches, staggers | Finished state immediately |
| Auto-advance | Off. The current segment is simply full |
| Press and hold | Still hides the chrome |
| Loading animation | Rows fill in steps, no sweep |
| Hover movement | Colour or underline change only |

Everything readable in the animated version must be readable in this one.

---

## 7. Share cards

The square, story and wide cards share one structure: wordmark, handle, total, the year as a paragraph, then three facts. The paragraph is unique to each person, and it is the reason to post.

Field and text come from the user's colour: lime with ink, vermilion with ink, or cobalt with bone. The cards are one-colour prints, so the peak day is not highlighted.

Positions are in final pixels. Text `top` values assume `line-height: 0.8` for the total and `1.02` or `1.2` elsewhere.

### 7.1 Square, 1080×1080 (LinkedIn, Instagram feed)

| Element | Position and size |
|---|---|
| Wordmark | x 64, y 64, 52px |
| Handle | right 64, y 70, 26px mono |
| Total | x 64, top 148, 300px, fit to 952 |
| Label | x 64, y 428, 40px, 800. "contributions in 2026" |
| Paragraph | x 64, y 502. 14 rows, pitch 25, stroke 16 wide, pitch 34.2, max height 22 |
| Facts | y 882, x 64 / 260 / 640. Value 46px, 800, 75%. Label 24px mono, 56 below |
| Link | x 64, y 992, 22px mono. `{SITE_HOST}/{handle}` |

### 7.2 Story, 1080×1920 (Instagram and LinkedIn stories)

Apps cover the top 250 and bottom 340 pixels. Content stays between y 260 and 1580. The two bars live in the covered areas and are safe to lose.

| Element | Position and size |
|---|---|
| Top bar | x 620 to 1080, y 72, height 112 |
| Wordmark | x 72, y 264, 60px |
| Handle | right 72, y 276, 30px mono |
| Total | x 72, top 380, 440px, fit to 936 |
| Label | x 72, y 790, 56px, 800 |
| Paragraph | x 72, y 892. 14 rows, pitch 36, stroke 16 wide, pitch 33.6, max height 32 |
| Facts | y 1432, x 72 / 290 / 640. Value 60px (third max 368 wide), label 28px mono, 72 below |
| Link | x 72, y 1550, 26px mono |
| Bottom bar | x 0 to 460, y 1700, height 112 |

### 7.3 Wide, 1200×630 (link previews, X)

| Element | Position and size |
|---|---|
| Wordmark | x 56, y 56, 44px |
| Handle | right 56, y 62, 24px mono |
| Total | x 56, top 136, 290px, fit to 560 |
| Label | x 56, y 404, 34px, 800 |
| Paragraph | x 664, y 140. 14 rows, pitch 21, stroke 8 wide, pitch 17.2, max height 18 |
| Facts | y 486, x 56 / 220 / 560. Value 44px, label 22px mono, 54 below |

No link line, because the platform shows the URL.

### 7.4 Contents

- **Facts, in order:** longest streak (`day streak`), top language (`top language`), archetype (`archetype`). If the streak is under 3, use active days (`active days`). If there is no language, use merged PRs. Each value shrinks to stay in its column.
- **Total with 3 or fewer digits:** cap at 150% stretch and leave the rest of the row empty.
- **Partial year:** future days are left blank on cards, with no outlines.
- **Paragraph:** same maths as slide 4, without gutter dates. Zero days are 3px high.
- **Handle:** shrink to fit 400px, then cut with an ellipsis.
- **Alt text:** "mutasim-rehman's 2026 on GitHub: 2,847 contributions, 23 day streak, mostly TypeScript. The Metronome."

**Site-level link preview** (no user): lime, 1200×630, the stacked wordmark at 250px with both bars bleeding off, and "Your GitHub year, wrapped." at x 56, y 540, 34px.

### 7.5 Rendering

- Variable fonts are unreliable in `next/og`. Use static TTF files. Google Fonts returns a static TTF for one instance when the CSS is requested without a browser user agent, for example `family=Anybody:wdth,wght@75,800`.
- Register each instance as its own family, such as `Anybody75x800`. The cards need 900 at every 10 points of width from 50 to 150, 800 at 75 and 88, and Martian Mono 500 at 75.
- For the total, pick the narrowest instance that is at least as wide as the measure at the specified size, then shrink the size until it fits. Never go above the specified size, or the comma hits the label. If 150% is still too short, use it as is.
- Anybody 900 advance widths in em, as an upper bound. Values between rows are linear:

| Stretch | Digit | Comma |
|---|---|---|
| 50% | 0.405 | 0.206 |
| 75% | 0.560 | 0.278 |
| 100% | 0.715 | 0.350 |
| 125% | 0.870 | 0.422 |
| 150% | 1.025 | 0.494 |

- The preview on slide 10 and the exported PNG must come from the same renderer.
- Export PNG at 1×. Filename: `gitwrap-2026-{handle}-square.png`.

---

## 8. System states

All states use the story frame on mobile and the full viewport on desktop, with the inline wordmark at x 24, y 30. Type is left-aligned. Every state offers a way forward.

### 8.1 Loading (Night Build)

- Headline y 96: "Reading / mutasim-rehman's 2026".
- The slide 4 layout, all days as 1px ash outlines. Rows fill with solid bone as real requests finish. Divide the 14 rows across the number of requests, so progress is honest.
- At y 744, the current step in `label`, ash: "Counting contributions", "Reading repositories", "Working out languages", "Setting the type".
- After 8 seconds, add "Big year. Still going."
- No spinner, no skeleton cards, no artificial delay. When data arrives, fill the remaining rows in 300ms and wipe into slide 1.
- Use `role="status"` and announce step changes.

### 8.2 User not found, 404 (Hotfix)

- `404` at x 22, top 188, 236px, fit to 342.
- Headline y 400: "Nobody on GitHub / goes by octocatt."
- Username field, ink bar, full width, y 520, height 104, filled with what they typed and selected.
- Submit button at y 648, same as mobile landing.
- Organisation accounts: "That's an organisation. / GitWrap reads people."

**Page not found:** same layout. Headline: "This line doesn't / go anywhere." One button: `Start over`.

### 8.3 Rate limit (Hard Copy)

- Clock time when it resets, such as `9:42`, at x 22, top 188, 200px, fit to 342, vermilion. Use the visitor's local time.
- Headline y 400: "GitHub asked us / to slow down."
- Body y 490: "We've used up our requests for now. This page will try again at 9:42."
- Retry automatically at reset, with a `Try again` button that is enabled once the time has passed.
- If a cached wrap exists, show the story instead, with the footer note "Counted Dec 20" on slide 1.
- No live countdown in seconds.

### 8.4 Empty year (Deep Work)

- `0` at x 22, top 188, 236px, stretch 150%.
- Headline y 400: "No public contributions / in 2026."
- Body y 490: "Private work doesn't show up here unless you turn it on in your GitHub profile settings."
- Buttons: `Try 2025` (or the latest year with activity), `Wrap someone else`.
- No jokes on this screen, and no share card.

### 8.5 Small year (1 to 19 contributions)

Show slides 1, 2, 8 and 10, plus any other slide that meets its own minimum. Slide 2 uses the "in 12 moves" headline. Do not comment on the size of the number.

### 8.6 GitHub down or offline (Night Build)

- Headline: "GitHub isn't / answering."
- Body: "It might be them, it might be your connection. Your username is saved."
- Button: `Try again`.

---

## 9. Engineer checklist

### Do

- [ ] Fill each slide with one flat field colour, edge to edge.
- [ ] Align every bar to the cap-top and baseline of the type beside it.
- [ ] Run brand bars all the way to the viewport edge.
- [ ] Use `font-stretch` to fill the measure. Check `7`, `847`, `2,847`, `12,408` and `104,512`.
- [ ] Clear commas and descenders by the amounts in section 2.2.
- [ ] Left-align everything.
- [ ] Keep square corners on everything, including buttons, inputs and focus rings.
- [ ] Use the signal colour once per slide.
- [ ] Leave empty space empty.
- [ ] Test at 390×844, 390×664, 375×667, 430×932, 768×1024, 1440×900 and 1920×1080.
- [ ] Test a 39-character username, a 60-character repo name, one language and a partial year.
- [ ] Test keyboard only, a screen reader, reduced motion and 200% zoom.

### Don't

- [ ] No gradients, glows, blurs, glass, grain, shadows or purple.
- [ ] No `border-radius` above 0.
- [ ] No cards, except the actual share card on slide 10.
- [ ] No pie, donut, radar or gauge charts, and no green contribution squares.
- [ ] No third typeface, and no `transform: scaleX()` on text.
- [ ] No icons beside headings or stats, and no emoji, badges, medals or confetti.
- [ ] No uppercase labels above headlines.
- [ ] No counting-up numbers and no looping animation.
- [ ] No vermilion small text on bone, no bone text on vermilion, no cobalt text on ink.
- [ ] No extending a data bar past its value to look better.
- [ ] No invented comparisons, percentiles or motives.
- [ ] No phone mock-up around the desktop story.

### Two quick tests

1. **Cover the wordmark.** A screenshot of any slide should still be recognisable as GitWrap, from the bars and the type alone.
2. **Swap the user.** Load two accounts side by side. Headlines, type widths, the paragraph and the archetype colour should all differ. If they don't, the slide is decoration.
