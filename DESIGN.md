---
name: "Mapper Keeper"
description: "Free map builder for tabletop RPGs"
colors:
  dark-surface-base: "#100d19"
  dark-surface-panel: "#1e1930"
  dark-surface-raised: "#272344"
  dark-surface-active: "#34294f"
  dark-surface-canvas: "#09070d"
  dark-surface-error: "#42232c"
  dark-text-primary: "#f6f3ff"
  dark-text-secondary: "#c4bdd7"
  dark-accent: "#b9a0ff"
  dark-action-primary: "#ff9569"
  dark-action-ink: "#201018"
  dark-border: "#817696"
  dark-focus: "#8dbbff"
  dark-danger: "#ffadad"
  dark-status-draft: "#a3a3a3"
  dark-status-review: "#38bdf8"
  dark-status-approved: "#34d399"
  dark-status-warning: "#fcd34d"
  light-surface-base: "#f7f5fb"
  light-surface-panel: "#ffffff"
  light-surface-raised: "#efebf7"
  light-surface-active: "#e3dcf2"
  light-surface-canvas: "#ebe8f0"
  light-surface-error: "#fbe4e6"
  light-text-primary: "#1e1930"
  light-text-secondary: "#4f4766"
  light-accent: "#6248b8"
  light-action-primary: "#d9652f"
  light-action-ink: "#201018"
  light-border: "#857a9a"
  light-focus: "#2f6fd6"
  light-danger: "#b3261e"
  light-status-draft: "#595959"
  light-status-review: "#075985"
  light-status-approved: "#047857"
  light-status-warning: "#92400e"
typography:
  heading:
    fontFamily: "Nunito Sans, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 600
    lineHeight: "30px"
  body:
    fontFamily: "Nunito Sans, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 400
    lineHeight: "28px"
  body-strong:
    fontFamily: "Nunito Sans, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: "28px"
  small:
    fontFamily: "Nunito Sans, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: "24px"
  label:
    fontFamily: "Nunito Sans, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 600
    lineHeight: "24px"
  caption:
    fontFamily: "Nunito Sans, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: "20px"
  page-display:
    fontFamily: "Nunito Sans, system-ui, sans-serif"
    fontSize: "68px"
    fontWeight: 600
    lineHeight: "71px"
  page-heading:
    fontFamily: "Nunito Sans, system-ui, sans-serif"
    fontSize: "44px"
    fontWeight: 600
    lineHeight: "50px"
  page-subhead:
    fontFamily: "Nunito Sans, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 600
    lineHeight: "34px"
  page-body:
    fontFamily: "Nunito Sans, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 400
    lineHeight: "30px"
  page-small:
    fontFamily: "Nunito Sans, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: "24px"
  page-display-phone:
    fontFamily: "Nunito Sans, system-ui, sans-serif"
    fontSize: "40px"
  page-heading-phone:
    fontFamily: "Nunito Sans, system-ui, sans-serif"
    fontSize: "32px"
rounded:
  control: "7px"
  panel: "12px"
spacing:
  space-1: "4px"
  space-2: "8px"
  space-3: "12px"
  space-4: "16px"
  space-6: "24px"
components:
  button-primary:
    backgroundColor: "{colors.dark-action-primary}"
    textColor: "{colors.dark-action-ink}"
    rounded: "{rounded.control}"
    height: "44px"
  button-secondary:
    backgroundColor: "{colors.dark-surface-raised}"
    textColor: "{colors.dark-text-primary}"
    rounded: "{rounded.control}"
    height: "44px"
  card:
    backgroundColor: "{colors.dark-surface-panel}"
    textColor: "{colors.dark-text-primary}"
    rounded: "{rounded.panel}"
---

# Design: Mapper Keeper

## Overview

Mapper Keeper is a map builder for tabletop role-playing games. It is used at the table, often in low light and often offline, so dark is the default theme and the font is bundled with the app.

The look is dark purple with a lavender accent and one orange action. The lavender matches the pin in the logo and the orange matches the key inside it.

This file is generated from GUI Joe, the design system shared by Mapper Keeper, WriteBrite and Origin Tale. Do not edit it by hand: change GUI Joe's tokens and rebuild it.

## Colors

Every color has a dark and a light value under the same name. Dark is the default. A screen uses one theme at a time and never mixes the two.

`accent` is for selection, links and brand moments. It is not a fill behind body text. `action-primary` fills the one main action on a screen and `action-ink` is the text on it. Errors are `danger` text on `surface-error`.

Status always shows a word, never color alone.

In the app, people choose Match device, Dark or Light in Project settings, and it starts on Dark. Two places stay dark in both themes on purpose: the area around the map, which uses the dark `surface-canvas` value because maps are art made for a dark surround, and the Welcome page, whose fog and pointer light were designed for dark. Text on the map surround uses the app's `text-on-canvas` color (#c4bdd7), the same in both themes.

| Token | Dark | Light | Used for |
|---|---|---|---|
| `surface-base` | #100d19 | #f7f5fb | Page background behind everything. |
| `surface-panel` | #1e1930 | #ffffff | Panels, dialogs and sidebars sitting on surface-base. |
| `surface-raised` | #272344 | #efebf7 | Controls and cards raised above a panel. |
| `surface-active` | #34294f | #e3dcf2 | Selected or pressed state of a control or list row. |
| `surface-canvas` | #09070d | #ebe8f0 | Work area behind the main content (in Mapper Keeper, the map canvas). |
| `surface-error` | #42232c | #fbe4e6 | Background for error messages; pair with danger text. |
| `text-primary` | #f6f3ff | #1e1930 | Main text and headings on any surface. |
| `text-secondary` | #c4bdd7 | #4f4766 | Supporting text, labels and hints. |
| `accent` | #b9a0ff | #6248b8 | Brand accent: links, selected outlines, the logo pin. Not for large text blocks. |
| `action-primary` | #ff9569 | #d9652f | Fill for the single main action on a screen. |
| `action-ink` | #201018 | #201018 | Text and icons on action-primary. |
| `border` | #817696 | #857a9a | Control borders and dividers (3:1 or better on panels). |
| `focus` | #8dbbff | #2f6fd6 | Keyboard focus ring. Never removed. |
| `danger` | #ffadad | #b3261e | Destructive actions and error text. |
| `status-draft` | #a3a3a3 | #595959 | Draft state label (WriteBrite episodes and scripts). |
| `status-review` | #38bdf8 | #075985 | In-review state label. |
| `status-approved` | #34d399 | #047857 | Approved state label; also success messages. |
| `status-warning` | #fcd34d | #92400e | Warnings that need attention but aren't errors. |

The same roles as CSS variables, default theme first:

```css
:root {
  --surface-base: #100d19;
  --surface-panel: #1e1930;
  --surface-raised: #272344;
  --surface-active: #34294f;
  --surface-canvas: #09070d;
  --surface-error: #42232c;
  --text-primary: #f6f3ff;
  --text-secondary: #c4bdd7;
  --accent: #b9a0ff;
  --action-primary: #ff9569;
  --action-ink: #201018;
  --border: #817696;
  --focus: #8dbbff;
  --danger: #ffadad;
  --status-draft: #a3a3a3;
  --status-review: #38bdf8;
  --status-approved: #34d399;
  --status-warning: #fcd34d;
  --font-body: "Nunito Sans", system-ui, sans-serif;
  --font-display: "Nunito Sans", system-ui, sans-serif;
  --radius-control: 7px;
  --radius-panel: 12px;
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-6: 24px;
  --target: 44px;
  --shadow-dialog: 0 10px 40px rgba(0, 0, 0, 0.6);
  --duration-press: 80ms;
  --duration-label: 120ms;
  --duration-hover: 150ms;
  --duration-settle: 450ms;
  --duration-spin: 800ms;
  --ease-standard: ease;
  --ease-press: ease-out;
  --ease-spring: linear(0, 0.069, 0.234, 0.443, 0.653, 0.838, 0.981, 1.079, 1.133, 1.153, 1.146, 1.122, 1.091, 1.059, 1.029, 1.006, 0.99, 0.981, 0.977, 0.977, 0.981, 0.985, 1);
}
[data-theme="mk-light"] {
  --surface-base: #f7f5fb;
  --surface-panel: #ffffff;
  --surface-raised: #efebf7;
  --surface-active: #e3dcf2;
  --surface-canvas: #ebe8f0;
  --surface-error: #fbe4e6;
  --text-primary: #1e1930;
  --text-secondary: #4f4766;
  --accent: #6248b8;
  --action-primary: #d9652f;
  --action-ink: #201018;
  --border: #857a9a;
  --focus: #2f6fd6;
  --danger: #b3261e;
  --status-draft: #595959;
  --status-review: #075985;
  --status-approved: #047857;
  --status-warning: #92400e;
}
```

## Typography

Nunito Sans for everything, in two weights only: 400 for text and 600 for emphasis and headings. No serif fonts, ever.

The six interface sizes are close together on purpose, because map toolbars are dense. Pages (the welcome page, the page-not-found page) use the larger page styles: 68px scaling down to 40px on phones, 44px (32px on phones), 28px (24px on phones), 20px and 17px.

| Role | Size | Line height | Weight | Used for |
|---|---|---|---|---|
| heading | 24px | 30px | 600 | Panel and dialog titles (was --fs-15 and --fs-16). |
| body | 20px | 28px | 400 | Main interface text, the app's default size (was --fs-13 and --fs-14). |
| body-strong | 20px | 28px | 600 | Emphasis at body size. |
| small | 17px | 24px | 400 | Toolbar labels and secondary text (was --fs-11 and --fs-12). |
| label | 17px | 24px | 600 | Field labels and tabs. |
| caption | 14px | 20px | 400 | Hints, counts and fine print (was --fs-9 and --fs-10). |

In the code these four sizes are `--text-caption`, `--text-small`, `--text-body` and `--text-heading` in `src/design-tokens.css`. The **Interface text size** setting multiplies all four.

Page styles:

| Role | Size | Line height | Weight | Used for |
|---|---|---|---|---|
| page-display | 68px | 71px | 600 | Page title, the big figures and one statement heading per page. Scales down to 40px on phones. |
| page-heading | 44px | 50px | 600 | Section headings. 32px on phones. |
| page-subhead | 28px | 34px | 600 | Headings inside a section. 24px on phones. |
| page-body | 20px | 30px | 400 | Page text. |
| page-small | 17px | 24px | 400 | Top bar, footer, map tabs and buttons (weight 600 on tabs and buttons). |

## Layout

Surfaces layer in order: `surface-canvas` (the map work area) under `surface-base` (the page), then `surface-panel`, then `surface-raised`. `surface-active` marks the selected item.

No control is smaller than 44px in either direction.

Buttons that sit side by side are the same width whatever their labels. If they will not fit at equal width, stack them at full width. Chips and tags that grow to fit a name are the exception.

| Step | Value | Used for |
|---|---|---|
| `space-1` | 4px | Gap between an icon and its label. |
| `space-2` | 8px | Gap between related controls. |
| `space-3` | 12px | Control padding. |
| `space-4` | 16px | Panel and card padding. |
| `space-6` | 24px | Space between sections. |

## Elevation & Depth

Depth comes from the surface layers, not from shadows. There is one shadow, for dialogs and menus floating over the page: `0 10px 40px rgba(0, 0, 0, 0.6)`. No colored glows.

## Shapes

Two corner sizes: 7px for buttons, fields and small controls, 12px for panels, cards and dialogs.

## Components

Button, TextField, Card, Tag, Dialog and Alert exist as plain HTML and CSS with `gj-` class names in GUI Joe's `components/bundle.css`.

One primary action per screen. Everything else is a quieter raised or outlined control. A screen may show two primaries, never more, when two actions are equally likely: Your maps does, with "Continue last map" and "Create map".

The focus ring uses `focus` and is never removed.

Settings that take effect the moment they are flipped use the lamp switch: a pill track and round knob (`accent` when on) with the word On or Off beside it. Lists you tick, and options that wait for an Apply or a main action, stay checkboxes. Tab rows use the filled chip: the row on `surface-base`, the current tab `surface-active` with a 2px `accent` ring.

The full rules for choosing, shaping, wording and placing controls are in GUI Joe's `controls.md`.

- Primary button: filled `action-primary`, label in `action-ink`, 7px corners, 44px tall or more.
- Secondary button: `surface-raised` or outlined with `border`, same corners and height.
- Card, panel, dialog: `surface-panel`, 12px corners.

## Motion

Motion is small and has a job: it shows that a press landed, that something is loading, or that it worked. It is for the pretty places only: pages people arrive on and the main actions on them. Working surfaces like the editor's toolbars stay still.

Only position, scale and opacity move, never layout. With reduced motion turned on nothing moves, and words and colors still change. Motion is never the only signal: a loading or success state always changes its word too.

Mapper Keeper's buttons use the "Set down" feel: they lift a little on hover and dip when pressed (`duration-press`, `ease-press`), then come straight back up (`duration-hover`, `ease-press`). Mapper Keeper does not use GUI Joe's release bounce (`ease-spring`, `duration-settle`): it was never seen, because those buttons open a dialog or leave the page. The amounts are in the app's `src/button-feel.css`.

Loading and success states are on the Export button and on "Save name and tags" in Your maps: a spinner and "Exporting" or "Saving" while it works, then a check and "Downloaded" or "Saved". The button keeps the width of its longest word.

| Token | Value | Used for |
|---|---|---|
| `duration-press` | 80ms | A button going down under a press. |
| `duration-label` | 120ms | One button label fading to the next (idle, loading, success). |
| `duration-hover` | 150ms | Hover color and lift. First shipped on the Mapper Keeper welcome page. |
| `duration-settle` | 450ms | A button coming back up after a press, and the settle when success lands. Used with ease-spring. |
| `duration-spin` | 800ms | One full turn of the loading spinner. |
| `ease-standard` | ease | Hover changes and label fades. |
| `ease-press` | ease-out | Going down under a press, and the release in apps with no bounce. |
| `ease-spring` | linear(0, 0.069, 0.234, 0.443, 0.653, 0.838, 0.981, 1.079, 1.133, 1.153, 1.146, 1.122, 1.091, 1.059, 1.029, 1.006, 0.99, 0.981, 0.977, 0.977, 0.981, 0.985, 1) | Mapper Keeper's release: a small bounce, like setting a token on the table. Made from a spring (stiffness 380, damping 20, mass 1) over duration-settle. Browsers that can't play it use ease-press. |

## Do's and Don'ts

### Do

- Use the token names; never type a color or a font directly.
- Keep text at 4.5:1 contrast or better on its surface, and borders, focus rings and icons at 3:1, in both themes.
- Use plain, friendly words and sentence case. Short labels that say what happens ("Start a map", not "Initialize project").
- Give every animation a reduced-motion fallback.

### Don't

- No serif fonts.
- No status shown by color alone.
- No third primary action on a screen, and no second one unless both are equally likely.
- No motion on working surfaces such as the editor's toolbars.
- No exclamation marks in the interface.
- No em dashes in any copy.

## Intentional choices

These are decisions, not accidents. A design tool reading this file should not report them as problems.

- **Purple palette.** The dark purple surfaces and lavender accent are the brand, taken from the logo. Design tools that treat purple as a machine-made tell should stand down: this file declares the purples on purpose.
- **One font family.** Nunito Sans carries the whole interface. That is a GUI Joe rule (one font per app), not an oversight.
- **Map grid in the fog.** On pages, sample maps can sit under fog that shows the map grid as faint lines, lit by the pointer. The grid is the product's own, so a two-axis grid-line background here is not decoration and should not be reported.
- **Parchment and map art.** The map itself, the "Dungeon Folio" parchment palette, the first-use illustration and exported maps use their own art colors. Those belong to the app's map art and are deliberately not in this file. Do not flag them as off-system, and do not use them for interface chrome.
- **Tool panels put everyday tools in view.** Build shows every tool as a button, and Decorate has one tab per job. Tokens and Markers cost one extra click, in exchange for no scrolling. One star for the chosen item replaces a Favorite button on every item (decided 2026-12-30).

## Open items

- None right now.

## Source

Generated from GUI Joe `tokens.json` (version 1, synced 2026-11-29, built from evillollive/Mapper-Keeper@998a82a). GUI Joe: https://claude.ai/artifact/1PtgvkK63GuiVHZ2XghJoU
