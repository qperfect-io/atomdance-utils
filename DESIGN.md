---
name: AtomDance Player
description: Docked pro-tool chrome for playing, scrubbing and inspecting neutral-atom scenes.
colors:
  ground: "#111215"
  panel: "#18191d"
  raised: "#202126"
  border: "#2a2b31"
  border-strong: "#3a3b43"
  hover: "rgba(255, 255, 255, 0.055)"
  pressed: "rgba(255, 255, 255, 0.09)"
  row-alt: "rgba(255, 255, 255, 0.022)"
  text: "#e7e7ea"
  text-2: "#a6a7b0"
  text-3: "#85878f"
  accent: "#4b8bff"
  accent-fill: "#2563eb"
  accent-soft: "rgba(75, 139, 255, 0.16)"
  on-accent: "#ffffff"
  ok: "#3fb67a"
  warn: "#e8a33d"
  danger: "#f2555a"
  ground-light: "#e6e7ea"
  panel-light: "#f7f7f8"
  raised-light: "#ffffff"
  border-light: "#dcdde1"
  border-strong-light: "#c3c5cc"
  hover-light: "rgba(0, 0, 0, 0.045)"
  pressed-light: "rgba(0, 0, 0, 0.08)"
  row-alt-light: "rgba(0, 0, 0, 0.025)"
  text-light: "#1b1c20"
  text-2-light: "#4f525a"
  text-3-light: "#686b74"
  accent-light: "#2563eb"
  accent-soft-light: "rgba(37, 99, 235, 0.12)"
  ok-light: "#1e8a52"
  warn-light: "#a8660c"
  danger-light: "#cf2f35"
typography:
  headline:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, sans-serif"
    fontSize: "18px"
    fontWeight: 600
    lineHeight: 1.4
  title:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.4
    fontFeature: "tnum"
  body:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.4
    fontFeature: "tnum"
  label:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.4
    fontFeature: "tnum"
  section:
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, sans-serif"
    fontSize: "11px"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "0.04em"
  mono:
    fontFamily: "ui-monospace, SF Mono, JetBrains Mono, Menlo, Consolas, monospace"
    fontSize: "12px"
    fontWeight: 400
rounded:
  xs: "2px"
  sm: "4px"
  md: "6px"
  lg: "10px"
  full: "9999px"
spacing:
  xxs: "2px"
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
components:
  menubar:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.text}"
    height: "36px"
    padding: "0 8px 0 12px"
  context-line:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.text-2}"
    typography: "{typography.label}"
    height: "28px"
    padding: "0 12px"
  dock:
    backgroundColor: "{colors.panel}"
    width: "300px"
  transport:
    backgroundColor: "{colors.panel}"
    height: "44px"
    padding: "0 12px"
  play-button:
    backgroundColor: "{colors.accent-fill}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.full}"
    size: "32px"
  button:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.text}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    height: "26px"
    padding: "0 10px"
  button-quiet:
    backgroundColor: "transparent"
    textColor: "{colors.text-2}"
    rounded: "{rounded.sm}"
    height: "26px"
    padding: "0 10px"
  button-quiet-hover:
    backgroundColor: "{colors.hover}"
    textColor: "{colors.text}"
  button-primary:
    backgroundColor: "{colors.accent-fill}"
    textColor: "{colors.on-accent}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    height: "32px"
    padding: "0 14px"
  icon-button:
    backgroundColor: "transparent"
    textColor: "{colors.text-2}"
    rounded: "{rounded.sm}"
    size: "28px"
  icon-button-hover:
    backgroundColor: "{colors.hover}"
    textColor: "{colors.text}"
  icon-button-toggle-on:
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.accent}"
  menu-title:
    backgroundColor: "transparent"
    textColor: "{colors.text}"
    rounded: "{rounded.sm}"
    height: "26px"
    padding: "0 9px"
  menu-popup:
    backgroundColor: "{colors.raised}"
    rounded: "{rounded.md}"
    padding: "4px"
    width: "240px"
  menu-item:
    backgroundColor: "transparent"
    textColor: "{colors.text}"
    rounded: "{rounded.sm}"
    height: "28px"
    padding: "0 8px 0 6px"
  menu-item-active:
    backgroundColor: "{colors.accent-fill}"
    textColor: "{colors.on-accent}"
  dock-tab:
    backgroundColor: "transparent"
    textColor: "{colors.text-2}"
    height: "36px"
    padding: "0 8px"
  dock-tab-selected:
    textColor: "{colors.text}"
  op-row:
    backgroundColor: "transparent"
    textColor: "{colors.text}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "4px 8px"
  op-row-selected:
    backgroundColor: "{colors.accent-soft}"
  speed-segment-active:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.text}"
    rounded: "{rounded.sm}"
    height: "22px"
  input-select:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.text}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    height: "26px"
    padding: "0 8px"
  tooltip:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.text}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "7px 9px"
  toast:
    backgroundColor: "{colors.raised}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    height: "36px"
  dialog:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
    width: "460px"
---

# Design System: AtomDance Player

## Overview

**Creative North Star: "The Docked Instrument"**

The category standard for pro media and trace tools (Blender, Figma, Linear, Perfetto), done carefully. The scene owns the centre; every control has a fixed home in a docked frame around it: a menubar on top, an inspector dock on the right, a timeline dock along the bottom. Nothing floats over the scene except transient popups, tooltips and toasts.

The chrome is graphite and quiet: four surface steps, three text steps, hairline borders, compact 12-13px type with tabular figures. One blue accent marks the things that are live or chosen (playhead, selection, focus, play). All other colour belongs to the scene: entity, lane and bar colours come from the scene's theme and data, never from the chrome palette.

The chrome follows the render theme's luminance. A dark render theme gets the dark chrome; a light one gets the light mirror (`data-ui-theme="light"`). The same layout and tokens carry over to the native player and the library viewer, built in egui, so every token is a plain colour or a pixel size.

**Key Characteristics:**
- Docked shell: 36px menubar, 300px right dock, bottom timeline dock (44px transport row over the lanes).
- Graphite neutrals in four steps (ground, panel, raised, border) and text in three.
- One accent, reserved for playhead, selection, focus and the play button.
- Scene-owned colour for entities, lanes and bars.
- Flat surfaces with hairline borders; shadows only on things that float.
- Dark and light chrome, chosen by the render theme's luminance.

## Colors

Graphite neutrals with a single blue accent; every saturated colour beyond that comes from the scene.

### Primary
- **Signal Blue** (accent): the playhead line and its time flag, the scrub fill and thumb ring, the selected-tab underline, the selected-operation ring, focus outlines, menu check marks, the lanes resize hint.
- **Deep Signal Blue** (accent-fill): solid accent surfaces carrying white text: the play button, the primary button, the highlighted menu item, checkbox fill. In light chrome accent and accent-fill are the same value.
- **Signal Wash** (accent-soft): selected rows and pressed toggles, text selection, the drop-target overlay.

### Neutral
- **Ground** (ground): the page behind the scene and around the shell; the speed control's inset well.
- **Panel** (panel): menubar, context line, inspector dock, timeline dock.
- **Raised** (raised): buttons, selects, popups, tooltips, toasts, dialogs, the active speed segment.
- **Hairline** (border): every divider between docks, sections and rows.
- **Strong Hairline** (border-strong): control outlines, popup and dialog edges, the scrub track.
- **Hover / Pressed / Row Alt** (hover, pressed, row-alt): translucent overlays on whichever surface sits below; row-alt stripes every other lane.
- **Ink, Ink 2, Ink 3** (text, text-2, text-3): primary text; secondary text and idle icons; labels, units, keys and disabled text.

### Status
- **OK, Warn, Danger** (ok, warn, danger): toast icons and the error toast's border only.

Every neutral and status colour has a light-chrome twin (keys ending in `-light`).

### Named Rules
**The One Accent Rule.** The accent marks only what is live or chosen: playhead, selection, focus, the play button, and solid accent surfaces that carry an action (primary button, highlighted menu item). It never decorates.

**The Scene Owns Colour Rule.** Entity colours, lane swatches and Gantt bars take their colour from the scene. The chrome palette never tints scene content, and scene colours never style chrome.

**The Running Bar Rule.** Idle lane bars are a tint of the lane colour (24% in dark chrome, 18% in light) with a 1px edge in the full colour. A bar running at the playhead fills solid, with black or white text chosen for contrast. Selection is a 2px accent ring drawn outside the bar, so it reads on any lane colour.

**The Accent Distance Rule.** A lane colour within RGB distance 90 of the accent is swapped for teal (rgb(45, 190, 200)) in lane bars, gutter swatches and inspector swatches, so a running bar never reads as the accent.

**The Luminance Follow Rule.** The chrome mode follows the render theme's luminance, never a separate setting.

## Typography

**UI Font:** system-ui (with -apple-system, Segoe UI, Roboto, Helvetica Neue, sans-serif)
**Mono Font:** ui-monospace (with SF Mono, JetBrains Mono, Menlo, Consolas), for code and file paths only.

**Character:** The platform's own UI face at desktop-tool density. No display face; hierarchy comes from weight and the three ink steps.

### Hierarchy
- **Headline** (600, 18px): empty-state, splash and fallback-page titles.
- **Title** (600, 14px): dialog titles and the current time in the transport.
- **Body** (400, 13px, 1.4): the base size of the chrome: menus, tabs, buttons in the primary size.
- **Label** (400, 12px): property lists, operation rows, context line, tooltips, toasts, ruler and lane text in the Gantt canvas.
- **Section** (600, 11px, uppercase, 0.04em): inspector section headings and shortcut-group headings. Fine print uses 11px at 400 in Ink 3.

### Named Rules
**The Tabular Figures Rule.** Every number in the chrome uses tabular figures (`font-variant-numeric: tabular-nums` on the body), so times and counts don't jitter while playing.

**The Platform Face Rule.** Chrome text uses the system UI face at 11-14px. Larger sizes (18px) appear only on full-stage states with no scene loaded.

## Layout

A CSS grid shell: columns `1fr | 300px`, rows `36px | 1fr | auto`, areas menu / stage + dock / timeline. The stage holds the canvas with a 28px context line (file name, counts, view) across its top. The timeline dock stacks a 44px transport row (prev, play, next; time readout; scrub with marker ticks; speed presets; loop) over the lanes: a 24px ruler, 22px rows, a 148px gutter of lane names, each after an 8px lane-colour swatch (116px when the lanes are under 600px wide), and a 6px drag handle on top to resize the lanes.

The scene refits to the stage on every stage resize (dock, lanes, window) until the user pans or zooms; Fit scene (F) re-arms it. On a portrait stage the fit widens so the content fits the width.

States change the grid, not the layout: with no document, the dock, timeline and context line are hidden and the empty state fills the stage; closing the dock collapses its column; presenting hides everything but the stage.

Spacing runs on small steps: 2px between grouped controls, 4px inside popups and tab rows, 8px between menubar items, 12px shell padding and transport gaps, 14-16px inside dock sections and dialogs. Property lists use an 84px label column.

Responsive: below 900px the dock becomes a fixed drawer from the right (min(340px, 88vw)) opened from a menubar button. Below 640px the product name, speed presets, step buttons and scene counts hide; the menus, play button, time and scrub stay.

## Elevation & Depth

Flat and tonal. Depth inside the shell comes from the surface steps (ground, panel, raised) and hairline borders. Shadows appear only on elements that float above the shell, and nothing uses blur.

### Shadow Vocabulary
- **Float** (`0 10px 30px rgba(0,0,0,0.45), 0 2px 6px rgba(0,0,0,0.3)`; light: `0 10px 30px rgba(20,22,30,0.16), 0 2px 6px rgba(20,22,30,0.08)`): menu popups, tooltips, toasts, dialogs, the narrow-screen dock drawer.
- **Segment** (`0 1px 2px rgba(0,0,0,0.25), inset 0 0 0 1px border-strong`): the active speed preset.
- **Thumb** (`0 1px 3px rgba(0,0,0,0.35)`): the scrub thumb.

### Named Rules
**The Docked, Not Floating Rule.** Persistent controls live in a dock. Only transient UI (popups, tooltips, toasts, dialogs) floats, and only it carries the Float shadow.

## Shapes

Small, consistent corners. Controls, menu items, rows and tags use 4px; popups, tooltips, toasts and the speed control use 6px; dialogs and the empty-state drop zone use 10px. Lane bars use 3px, swatches 2px. The play button and scrub thumb are the only circles. Borders are 1px hairlines; the drop zone and drop overlay use dashed borders. Focus is a 2px accent outline offset 1px.

The Tracing A mark appears as a rounded navy tile (favicon.svg) in the menubar at 22px, the About dialog and the empty state; mark.svg is the transparent version. The QPerfect logo appears only in the About dialog, under "Developed by": a mask (qperfect.svg) filled with Ink, so it takes the chrome's ink in both modes.

## Components

### Buttons
- **Shape:** 4px corners.
- **Default:** Raised fill, 1px Strong Hairline border, Ink text, 12px, 26px tall. Hover lifts the border to Ink 3; active uses the Pressed overlay.
- **Quiet:** transparent, Ink 2 text; hover adds the Hover overlay and Ink text.
- **Primary:** Deep Signal Blue fill, white 13px/500 text, 32px tall, an inline shortcut hint at 72% white. Hover brightens by 8%. Used once per view (the empty state's Open).
- **Icon button:** 28px square, transparent, Ink 2 glyph; Hover overlay on hover. A pressed toggle (loop) shows Signal Wash with an accent glyph.

### Play button
The one solid accent control in the docked shell: a 32px circle in Deep Signal Blue at the left of the transport row, filled play/pause glyph. Hover brightens 10%, active scales to 95%, disabled drops to Raised with Ink 3.

### Menubar and menus
Tracing A tile and "AtomDance Player" at left, File / Playback / View / Help titles (26px, Hover overlay when open). On narrow windows the inspector toggle sits at right. Popups are Raised, 6px corners, Float shadow, 4px padding, at least 240px wide, and pop in over 140ms. Items are 28px rows in three columns: check mark, label, shortcut in Ink 3. The hovered or focused item fills Deep Signal Blue with white text. Small Ink 3 headings group radio sets (Speed, Theme). Every entry is a command, so its shortcut matches its key binding.

### Inspector dock
Two tabs (Inspector | Scene) in a 36px tab row; the selected tab is Ink with a 2px accent underline. Sections are separated by hairlines, padded 14px, with a Section-style heading. Content is property lists (84px Ink 3 label column, Ink values) and operation rows: an 8px lane-colour swatch, title, lane name and time left in Ink 3. A selected row gets an accent border over Signal Wash.

### Transport and scrub
Scrub: a 4px Strong Hairline track, accent fill to the playhead, 1px Ink 3 marker ticks, and a 12px white thumb ringed in accent that grows from 85% to full size on hover, drag or focus. Speed presets sit in a segmented control set into Ground; the active segment is Raised with the Segment shadow.

### Lanes (Gantt)
Drawn on canvas from the chrome tokens. The ruler shows the unit and ticks in Ink 2/3; the playhead is a 1.5px accent line. On the ruler it carries a time flag: an accent pill (3px corners, with a small pointer down to the line) holding the time in white tabular figures, kept inside the plot; tick labels under the flag are hidden. Alternate rows take Row Alt. Lane names sit in the gutter after an 8px lane-colour swatch (2px corners), Ink 2, or Ink when the lane holds the selection. Bars follow the Running Bar and Accent Distance Rules; titles centre on the visible part of the bar and hide when they don't fit.

### Inputs
Selects match the default button: Raised, Strong Hairline border, 4px corners, 26px tall, 12px text. Checkboxes are 14px, filled Deep Signal Blue. Keyboard keys in dialogs render as small Panel caps with a 2px bottom border.

### Feedback
Toasts stack at the top centre, under the context line: Raised, 6px corners, Float shadow, a status-coloured icon, sliding in over 200ms. Errors also tint the border towards Danger. Dialogs are 460px (560px for shortcuts), 10px corners, a 44px header with a hairline under it, and a 50% dark backdrop.

## Do's and Don'ts

### Do:
- **Do** give every control a fixed home in the menubar, the dock or the transport row, and give every action a command with a menu entry and a key.
- **Do** keep chrome colours to the token set: four surfaces, three inks, hairlines, one accent.
- **Do** take entity, lane and bar colours from the scene.
- **Do** use tabular figures for every time, count and coordinate.
- **Do** switch the chrome with the render theme's luminance and check both modes.
- **Do** keep tokens as plain colours and pixel sizes, so the egui player and viewer can use the same values.
- **Do** keep the working UI AtomDance-only: the Tracing A mark in the menubar and on the launch screen. Credit QPerfect in the About dialog alone. In the library viewer, show only a small, hideable Tracing A mark and no QPerfect branding. AtomDance is released as open source, and a vendor logo in the chrome discourages others from adopting and embedding it.

### Don't:
- **Don't** float persistent controls over the scene or use glass or blur effects.
- **Don't** nest toggle menus; a setting is a checked menu item or a control in the Scene tab.
- **Don't** use the accent for decoration, category colour or anything that is not live, selected, focused or the play action.
- **Don't** colour scene content from the chrome palette.
- **Don't** add shadows to docked surfaces; they are flat and divided by hairlines.
