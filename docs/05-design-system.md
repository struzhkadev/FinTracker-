# Design system

Tokens, typography, surfaces, components and the layout rules every screen follows. Everything here
is taken from the designer's mockups; when a value looks arbitrary, it was measured on a picture.

- [1. Sources](#1-sources)
- [2. Colors](#2-colors)
- [3. Typography](#3-typography)
- [4. Surfaces, radii and shadows](#4-surfaces-radii-and-shadows)
- [5. Backgrounds and image assets](#5-backgrounds-and-image-assets)
- [6. Icons](#6-icons)
- [7. Components](#7-components)
- [8. Screen composition](#8-screen-composition)
- [9. Bottom sheets and dialogs](#9-bottom-sheets-and-dialogs)
- [10. Navigation bar](#10-navigation-bar)
- [11. Accessibility](#11-accessibility)
- [12. Adding to the system](#12-adding-to-the-system)

---

## 1. Sources

| What | Where | Notes |
| --- | --- | --- |
| Color tokens | [`src/theme/design.ts`](../src/theme/design.ts) | Picked from the mockups with a color picker |
| Card shadow | same file, `cardShadow` | One shared shadow for every white card |
| Fonts | [`src/theme/fonts.ts`](../src/theme/fonts.ts) | Rubik, loaded from the npm package |
| Legacy palette | [`src/theme/palette.ts`](../src/theme/palette.ts) | Older screens still reference it; new code uses `design` |
| Background images | [`assets/ui/`](../assets/ui) | Page gradient, balance-card pattern |
| Navigation icons | [`assets/Icons/`](../assets/Icons) | SVG sources + rasterised PNG used by the app |

Rule of thumb: **new code imports `design` and `fonts`**, never hard-coded hex values, and never the
legacy `palette` unless the file already depends on it.

## 2. Colors

```ts
design.page      #CFDFFA   page background (also the color behind the tab bar)
design.card      #2E4C8C   dark-blue surface: hero cards, primary buttons, active states
design.tile      #EBF1FC   light-blue tile: icon backgrounds, secondary buttons, keys
design.surface   #FFFFFF   white cards, sheets, chips
design.border    #D9E5F8   hairline borders and dividers on white
design.ink       #111418   primary text (headings, amounts)
design.muted     #828B9B   secondary text (captions, hints, inactive icons)
design.red       #EA4E40   expense, danger, destructive actions, errors
design.green     #34B86B   income, completed goals, confirm-positive actions
design.redSoft   #FDE8E6   soft red tile background
design.greenSoft #E3F6EC   soft green tile background
design.neutralSoft #EDEFF3 soft neutral tile background
```

Semantic usage:

| Meaning | Color |
| --- | --- |
| Money in | `green` |
| Money out | `red` |
| Neutral actions, active tab, primary CTA | `card` |
| Secondary buttons, keypads, icon tiles | `tile` |
| Muted labels, placeholders, captions | `muted` |
| Card outlines, dividers | `border` |

Accent colors on top of the dark-blue card are whites with opacity: `rgba(255,255,255,0.72–0.92)`
for labels, `0.18–0.5` for dividers.

## 3. Typography

Rubik, four weights, exposed by purpose rather than by weight name:

```ts
fonts.regular  = 'Rubik_400Regular'
fonts.medium   = 'Rubik_500Medium'
fonts.semibold = 'Rubik_600SemiBold'
fonts.bold     = 'Rubik_700Bold'
```

Scale in use across the app:

| Role | Size | Weight | Example |
| --- | --- | --- | --- |
| Screen title | 28–30 | `bold` | "Home", "Profile", "Categories" |
| Section heading | 16 | `bold` | "Upcoming payments", "Reminders" |
| Card title / row title | 15–15.5 | `semibold` | subscription name, goal name |
| Body / list value | 14 | `medium` | payment row, notification body |
| Money on a hero card | 32 | `bold` | available amount |
| Money in a list | 14–15 | `bold` | amounts in rows and cards |
| Caption / hint | 12–12.5 | `regular` | "Cards, accounts, cash" |
| Micro label (on dark) | 11 | `medium` | "Spent this month" |

Notes:

- Font sizes may be fractional (15.5, 12.5) — they are points, and half-points keep the rhythm of the
  mockups.
- Never set `fontWeight` on Rubik text, always `fontFamily: fonts.*`. Mixing both produces a
  synthesised bold that looks heavier than the mockup.
- Line height is set explicitly where the text is multi-line (sheets, cards), otherwise the platform
  default is fine.
- Numbers use the locale separator: `12 345,67` in Russian, `12,345.67` in English
  (`lib/format.ts`).

## 4. Surfaces, radii and shadows

| Surface | Radius | Shadow |
| --- | --- | --- |
| Hero card (dark blue) | 24 | none — the color itself lifts it |
| White card in a list (payments, goals, actions) | 20 | `cardShadow` |
| Compact card / keypad key | 14–16 | `cardShadow` or none |
| Bottom sheet | 26 (top corners) | none, backdrop dims |
| Dialog | 18–24 | none, backdrop dims |
| Pill button / chip | height / 2 | none |
| Icon tile | 12–14 | none, or `cardShadow` when it floats |

`cardShadow` (shared):

```ts
shadowColor: design.card,   // blue-tinted shadow, not grey
shadowOpacity: 0.1,
shadowRadius: 10,
shadowOffset: { width: 0, height: 6 },
elevation: 3,
```

On Android `shadow*` is ignored, hence `elevation`. Both are always set together.

Spacing rhythm: `4 / 6 / 8 / 10 / 12 / 14 / 16 / 18 / 20 / 24`. Screen padding is **18**, gap between
blocks **12–18**, gap between list items **10**, inner card padding **12–16**.

## 5. Backgrounds and image assets

### Page gradient

`assets/ui/page-gradient.png` — a 8×900 vertical gradient, white at the top (`#E9F0FB`) down to light
blue (`#B3CDF8`). It is stretched with `resizeMode="stretch"` (not `cover`: the image is narrow and
tall, `cover` would show only its top strip and the page would look flat).

The gradient lives **once**, in `src/app/(app)/_layout.tsx`, wrapping both the content and the
navigation bar. Screens must not paint their own gradient: otherwise the gradient stops at the
content edge and the area behind the tab bar shows a flat strip of a different colour.

Fallback color for the moment before the image is decoded: `design.page`.

### Balance card pattern

`assets/ui/card-pattern.png` — a fragment of the dark-blue card artwork (waves and soft light
shapes). Rendered as an `Image` with `StyleSheet.absoluteFill` inside a `overflow: 'hidden'` card.
Used by the balance hero and the home hero so both cards belong to the same family.

### Service logos

`assets/services/*.png` — white glyphs on a transparent background, tinted at render time
(`ServiceBadge`). How to add one: see [`assets/services/README.txt`](../assets/services/README.txt).

## 6. Icons

Three sources, picked by complexity:

1. **`@expo/vector-icons`** — default choice for UI glyphs: `Feather` (bell, chevron, calendar,
   credit-card, target, log-out, plus/minus) and `MaterialCommunityIcons` (calculator, wallet).
   Size 18–28, color `design.ink`, `design.card` or `design.surface`.
2. **`react-native-svg`** — shapes that must stay vector and precise: progress rings
   (`RoundedDonut`), the goal ring, the sign-out tile, the vertical fade.
3. **Raster PNG from an SVG mockup** — navigation icons. React Native cannot render SVG through
   `Image`, so the designer's files in `assets/Icons/*.svg` are rasterised 6–8× into PNG next to the
   source and rendered with `tintColor`, which recolours the glyph for the active/inactive tab.

Rules:

- An icon never draws text or an emoji as a substitute.
- An icon inside a tile is 18–26 inside a 28–46 tile, and the tile carries the color, not the glyph
  (except on dark surfaces).
- `tab-icons.tsx` keeps all navigation glyphs in one place: swapping to `react-native-svg` later
  touches a single file.

## 7. Components

`src/components` — shared primitives:

| Component | Purpose |
| --- | --- |
| `Screen` | Base wrapper: safe area + theme background + horizontal padding (auth screens) |
| `BackButton` | White rounded tile with a `corner-up-left` arrow, used on sub-screens |
| `TabBar` / `TabIcon` | Floating blurred navigation bar and its glyphs |
| `Button` | Solid / outline button used by older forms |
| `Chip` | Filter chip |
| `Section` | Titled block with an optional link |
| `StatTile` | Small metric tile |
| `ProgressBar` | Thin progress track (older screens) |
| `EmptyState` | Title + description for empty lists |
| `HintCard` | Soft card with an icon, text and an action |
| `OfflineBadge` | Clock mark shown next to data that came from the cache |
| `VerticalFade` | SVG vertical fade used to soften scrolling edges |
| `ConfirmDialog` | Two-button confirmation (backdrop dims, card centred) |
| `ActionDialog` | Choice list in a dialog (currency, language, date shift) |
| `MessageDialog` | Single-button information / error dialog |
| `CalendarSheet` | Month calendar in a bottom sheet |
| `MoneyEntryForm` | Shared expense/income form (`add-*`, `edit-*`) |
| `TextField` | Labelled input with error state |
| `StateScreen` | Full-screen loading / error / empty state |
| `Toast` | Short confirmation messages |

Domain components live with their feature, e.g. `features/subscriptions/components/subscription-card.tsx`,
`features/home/components/home-hero.tsx`, `features/profile/components/user-card.tsx`.

## 8. Screen composition

Every screen follows the same skeleton:

```tsx
<SafeAreaView style={styles.flex} edges={['top']}>
  {/* header: title, optional BackButton / action icon */}
  <View style={styles.header}>
    <Text style={styles.title}>{t('screen.title')}</Text>
  </View>

  <ScrollView
    contentContainerStyle={styles.content}
    showsVerticalScrollIndicator={false}>
    {/* cards */}
  </ScrollView>
</SafeAreaView>
```

```ts
header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingTop: 8, paddingBottom: 16 },
title:  { color: design.ink, fontFamily: fonts.bold, fontSize: 30, letterSpacing: -0.5 },
content:{ paddingHorizontal: 18, paddingBottom: 16, gap: 12 },
```

Conventions:

- Page titles are left-aligned; only screens with a back button centre the title next to it.
- Lists inside a card are separated by `StyleSheet.hairlineWidth` dividers in `design.border`.
- Amounts are right-aligned, labels left-aligned.
- Numbers always go through `formatMoney` / `formatAmount` — never string concatenation.
- A screen renders no gradient, no page background and no tab bar — all three come from the layout.

## 9. Bottom sheets and dialogs

Sheets (`Modal` + `animationType="slide"`) share one shell:

```tsx
<Modal transparent visible animationType="slide" onRequestClose={onClose}>
  <View style={styles.backdrop}>            {/* rgba(15,23,42,0.45), justifyContent: 'flex-end' */}
    <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
    <View style={styles.sheet}>             {/* #F5F8FE, top radius 26 */}
      <View style={styles.handle} />        {/* 40×4, design.border */}
      …
    </View>
  </View>
</Modal>
```

- Title: 20, `fonts.bold`, `design.ink`.
- Inputs: 56 tall, white, 1px `design.border`, radius 14, amount text 20–22 in `design.card`.
- Primary action: filled `design.card` with white label; positive money action (deposit) uses
  `design.green`; destructive is a red text button.
- Secondary action: `design.tile` background with `design.card` label.
- Sheets are scrollable and respect the keyboard (`keyboardShouldPersistTaps="handled"`).

Dialogs use a dimmed centred card: `ConfirmDialog` (two buttons), `ActionDialog` (list of choices),
`MessageDialog` (single button). The sign-out confirmation goes a step further: a salmon icon tile on
the left, the question on the right, and two pill buttons underneath.

## 10. Navigation bar

- Floating pill: `MARGIN_H 16`, `MARGIN_BOTTOM 8`, height **64**, radius **30**.
- Implemented with `expo-blur`: `BlurView` + a very light white tint (`rgba(255,255,255,0.033)`) and a
  `hairlineWidth` white border. On Android the blur needs an explicit target view, passed down from
  the layout as `blurTarget`.
- Five tabs in a fixed order: Balance, Analytics, Home, Subscriptions, Profile.
- The active tab is a glass circle (76) with the icon and label inside; inactive tabs show the icon
  only (label stays for screen readers).
- Tabs are switched with `router.replace` — no history, no back-stack growth.
- Sub-screens that logically belong to a tab (`/goals`, `/notifications`, `/categories`,
  `/subscription-profile`, add/edit forms) are listed in the tab's `owns` array so the right tab stays
  highlighted.

## 11. Accessibility

- Every interactive element has `accessibilityRole="button"` (or `"tab"`) and an
  `accessibilityLabel` built from the same translation keys as the visible text.
- Toggles expose `accessibilityState={{ selected }}` so screen readers announce the state.
- Small icon buttons use `hitSlop` (10–12) to reach a ~44pt touch target.
- Contrast: white text on `design.card` and on `red`/`green` passes; `design.muted` is only used for
  secondary text, never for the only copy of important information.

## 12. Adding to the system

### A new token

Add it to `src/theme/design.ts` with a comment naming the mockup element it came from. Do not add
one-off hex values in screens: if a value repeats, it is a token.

### A new screen

Follow [§8](#8-screen-composition). Checklist: title 30/bold, padding 18, cards with radius 20 and
`cardShadow`, no own background, keys in both dictionaries, `accessibilityLabel` on every pressable.

### A new icon

1. Simple glyph → `@expo/vector-icons`. Check the name exists in Feather first, then
   MaterialCommunityIcons.
2. Shape that must scale or be coloured precisely → `react-native-svg` component next to its feature.
3. Delivered as SVG → keep the `.svg` in `assets/Icons/`, rasterise to PNG at 6–8× and render through
   `Image` with `tintColor`.

### A new bottom sheet

Copy an existing one (`features/balance/components/money-sheet.tsx` is the smallest complete
example): backdrop, handle, title, fields, primary/secondary actions.
