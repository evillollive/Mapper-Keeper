# Changelog

All notable changes to this project are documented in this file.

## [Unreleased]

- The **Build** and **Decorate** panels are shorter and need far less scrolling. Building tools are buttons instead of a dropdown. **Decorate** is split into **Stamps**, **Tokens**, **Markers** and **More**, and each stamp and material no longer carries its own **Favorite** button: pick one, then use the star. Stamp categories are a dropdown.
- Fixed: opening **Decorate** left the last building tool on, so a click on the map could paint over it. **Decorate** now starts with **Select**, and **Build** gives your tool back.
- **Notes**, **Encounter** and **Map info** no longer leave an empty panel on the left, so the map has more room.
- Fixed: dropdowns in the tool panels were too short in Safari, and a panel could open partway down.
- Fixed: **Undo** no longer puts back the fog switches, the art style settings or the background image's position when it reverses another edit. Adding or removing a background image, reordering or clearing the turn order, and resetting explored areas are now their own **Undo** steps.
- Fixed: on a phone, **Copy** and **Cut** could not be reached. The panel that opens when you select an area now has **Copy region**, **Cut region** and **Paste here**, on every screen size.
- Fixed: making a level smaller left notes from the removed part outside the map, where they could not be seen. They now move to the nearest free square. A published note that moves becomes private, so it cannot appear in an area players already see.
- Fixed: **Undo** after renaming a level or changing its tile size also took back the name or size. It now reverses only the last edit. A theme change is always its own **Undo** step.
- Fixed: **Escape** now closes the Custom Theme Builder, and asks first if you have unsaved changes.
- Fixed: in a running session with fog off, one **Reveal** or **Hide** covered the rest of the level for players. **Hide** now covers only the squares you pick, and **Reveal** says there is nothing to reveal.
- Fixed: changing the theme could delete generated room notes you had written in. Those notes now stay, and **Undo** reverses a theme change that renamed or removed notes.
- Fixed: after **Clear level** and **Undo**, a new note, room, river, path, wall line or drawing could share an ID with an old one, so deleting one deleted both.
- The interface now uses one text scale of four sizes, 14, 17, 20 and 24px, instead of eleven. They were set at the sizes people already saw, so nothing gets smaller; text that was 16px is now 17px, and some labels grew by up to a pixel and a half. The **Interface text size** setting still scales all four.
- The token icon picker uses the app's colors, so it follows the light theme. Its icon names no longer break in the middle of a word, its title reads **Choose token icon**, and **No icon** and **Cancel** are the same width.
- Warnings use the warning color and errors the error color: the fog-off notice in **Prepare session**, the note in the share dialog and the notices in **Generate** no longer look like errors, and the delete button in **Scene templates** uses the app's error color. The draft and review status colors are now in the app's color names too.
- Settings that take effect at once are now switches that say **On** or **Off**: paper texture, edge blending, hand-drawn style, lighting, keeping painted tiles on a theme change, fog preview, fog of war and dynamic fog. Options that wait for **Apply** or a main action (the inspector, Export, Generate, sharing) stay checkboxes.
- The level tabs, stamp categories and Generate tabs share one look: the current tab is a filled chip with an accent ring, at least 44px tall.
- The Export button and **Save name and tags** in **Your maps** now show their progress on the button: a spinner and **Exporting**, **Downloading** or **Saving** while they work, then a check and **Downloaded** or **Saved**. After a save, the form closes a moment later so the word can be read. The words change too, so nothing depends on motion, and with reduced motion on nothing moves.
- The main buttons on the Welcome page and Your maps still lift on hover and dip when pressed, but no longer bounce on release. The bounce was never seen, because those buttons open a dialog or leave the page.
- GitHub checks now run the browser journeys in Chromium and WebKit only. Firefox, which never blocked a merge, runs locally before every push instead.
- New light theme. **Project settings** now has **Interface colors**, next to text size, with **Match device**, **Dark** and **Light**. It starts on Dark and is saved on this device, and the page opens in the chosen colors with no flash of the other theme. The area around the map and the Welcome page stay dark in both themes, because the maps and the Welcome page's fog were made for a dark surround. Every color now comes from the shared color names, including the dialogs, **Your maps**, the offline panel and the scrollbars, and the installed app and browser bar match the theme. Captions on the map previews in **Your maps** and the create dialog now use a fixed light color, so they stay readable on the dark surround.
- The editor's styles use the app's shared color names instead of typed-in colors, the first step toward a light theme. Visible changes: the zoom readout on the map lost a stray white frame, the command palette and the Generate dialog's current tab dropped leftover blue for the app's colors, and the Generate dialog's warnings match the other dialogs. Styles for parts of the editor that no longer exist were removed, and so was the UX-00 research prototype, which nothing in the app used (it is still in the history at commit 604bf10).
- Added `DESIGN.md`: the app's colors, type, spacing, button rules and motion in one file that design tools can read. It is generated from the GUI Joe design system.
- More buttons brought in line with the written guide. Every button is now at least 44px tall and wide: the stamp filter tabs, the measurement and marker shape buttons, **Add note**, the add level tab, and the text size, seed and **Reset** buttons in **Generate**. Button labels are one weight and two sizes across the editor, **Your maps**, the create dialog and the session screens. The reorder buttons in **Encounter** use the app's colors, **Clear** there now looks like the destructive action it is, and the selected starting point in the create dialog uses the app's selected color.
- On **Your maps**, buttons that sit side by side are now the same width.
- Wording: **Clear All** is now **Clear all**, **Open Fog setup** is now **Open fog setup**, and the **Theme** stamp tab no longer has an emoji in its name.
- The **Export** dialog now uses the app's own colors, with an orange main button and its two bottom buttons at the same width. The preview keeps its paper look, since it shows what will be printed or shared.
- Buttons are being brought in line with one written guide. In **Generate**, the bottom buttons are now full height and the same width, with the main one in orange. In **Your maps**, only **Continue last map** and **Create map** are orange; the button on each map card is a standard one.
- Wording: the Welcome page button now reads **Create map** like the rest of the app, **+ Add Note** is now **Add note**, and the **Sample Maps** tab is now **Sample maps**.
- The main buttons on the **Welcome** page and **Your maps** now dip when pressed and come back with a small bounce, and lift a little on hover. Nothing moves when reduced motion is on, and the editor's tool buttons are unchanged.
- Redesigned the **Welcome** page. Three sample maps now sit on a shelf under fog, and moving the pointer across them lights them the way players see a map. Until then the light drifts slowly across the maps, and it stays still when reduced motion is on (phones and touch screens show the maps without fog). The headline is now "Map it today, play it tonight."
- The Welcome page no longer embeds the trailer. The walkthrough video stays under See how it works, and the footer still links to the trailer on YouTube.
- Welcome page buttons, links and map tabs now react to the pointer, a skip link is the first stop for the Tab key, and Get started moved to the end of the page.
- New page-not-found page in the app's own look, with the logo and links back in.
- Added link preview tags and image, a sitemap and a robots file, and the headline and description now read without scripts.
- Dialogs, panels, fields and buttons that still used the old navy colors now use the app's purple theme colors, so every screen matches. Map art and exports are unchanged.
- The README now notes that Mapper Keeper isn't affiliated with Trapper Keeper or its makers.

## [Version 1.1] - 2026-12-01

- Renamed the app from Dungeon Mapper to **Mapper Keeper**, because another map tool already uses the old name. The repository is now `evillollive/Mapper-Keeper`. Maps saved in your browser carry over, and shared map packages from earlier versions still import, because their storage keys and package formats are unchanged.
- The app now lives at its own address, `https://mapperkeeper.com/`, served from the site root. The old `evilolive.com` addresses are no longer used.
- Art credits, notices and new creator packages now use the Mapper Keeper name. Your settings and creator packages made with earlier versions keep working.
- New logo: the same map pin, now holding an orange key with a d20 bow in place of the D-shaped door. It replaces the browser tab icon, the installed-app and phone icons, and the README logo.
- Fixed: two stamps placed back to back after opening a backup could get the same ID, so selecting or removing one affected the other (#208).

## [Version 1] - 2026-11-14

- The Welcome page now plays the trailer (muted, at the top) and embeds the walkthrough video under See how it works.
- New logo: a map pin with a D-shaped dungeon door, standing on a map square. It replaces the default Vite icon in the browser tab and the installed-app icons, and adds an iPhone home screen icon and a separate Android icon. The installed app's name, description and the page title now use the Welcome page copy.
- Rewrote the README as a landing page with the new logo, the Welcome page headline and intro, and shorter setup notes. Release and qualification detail stays in the linked docs.
- New **Welcome** page for people with no maps yet: what the app does, that it's free, how it works in three steps, and two ways to start. Returning users go straight to **Your maps**, which has a **Welcome** button. Video slots for the trailer and explainer stay hidden until their YouTube IDs are set in `src/welcomeMedia.ts`. Replaces the collapsible overview.
- The interface font is now Nunito Sans, bundled with the app so it works offline and looks the same on every device, in two weights (regular and semibold). Map labels use it too: door, trap and treasure letters, token letters and note numbers draw in Nunito Sans semibold on screen, in print and in exports, and SVG exports embed the font so they look the same anywhere (#202).
- Renamed DM view to **Fog setup** and described it as map preparation: it sets the fog players start with and saves to the map, while Run is the screen for play. No controls moved or removed.
- The published app address is now `https://evilolive.com/Dungeon-Mapper/`. The post-deploy check expects that address and reads the published files over HTTPS.
- Fixed: dragging with the Select tool now selects a tile region even when the drag starts on a room, token, note, stamp or river, so Copy, Cut and Scene templates work on finished rooms. A click without a drag still picks the object (#195).
- Run now has measure shapes (circle, cone, line), line of sight, area markers, a defog brush and a dynamic fog switch, so a GM no longer leaves the session for them. Measurements and line of sight stay on the private Run map; markers and fog changes are undoable session actions that go through the player projection. DM view is unchanged (#194).
- Batch adjacent dynamic-fog cells into horizontal canvas fills to reduce draw calls on dense maps.

## [Version 0.5 alpha] - 2026-10-24

Early-access alpha. Physical-paper print qualification, hosted device/browser qualification and the UX-09 items remain open (see the README and UX-09 handoff); known low-impact issues are documented there.

Highlights: original token, icon, stair and first-use artwork; authored launch encounters; creator-sharing packages (local only, no GitHub upload); safer export cancellation and failed-startup recovery; reliable token placement and drag previews.

### Added
- A local fake-publication engine with create-only branches, exact package readback, unrelated-file preservation and SQLite metadata-only restart receipts. With an explicit local journal, authenticated browser simulation adds confirmation, account-bound progress, cancellation and read-only recovery. Lost responses never trigger automatic repeat writes. Real GitHub publication remains disabled.
- Browser-local creator ZIP review, destination planning and separately consented loopback server validation in the publisher prototype. A bounded native Node child independently checks package contents and images, with session/digest/base binding and cancellation. No remote upload, real GitHub access or branch writes.
- A separate loopback-only Node publisher authentication prototype with an explicit simulated provider, session/state/PKCE/CSRF controls and local browser checks. No real GitHub connection, hosting or publication is enabled.
- Offline comparison of creator package versions against the original import receipt, with file/declared-license changes and independent new-project import. Local edits are never overwritten; package IDs and version labels are not treated as verified publisher identity.
- Local creator-sharing packages with separately reviewed layout/DM-encounter profiles, explicit contribution licenses, inherited notices, bounded ZIP/folder import and independent Library copies. No GitHub authentication or upload is enabled.
- Three authored launch encounters: The Lantern Crypt, Alder Crossing and Kestrel Docking Bay, with player-safe creation previews and independent editable copies containing public and private notes.
- Original monochrome print companions for materials, connected walls, doors, stairs and legacy token affiliations, plus a quarter-inch overview scale for A4/Letter output. Digital artwork is owner-approved; physical-paper qualification remains open.
- Three owner-approved Folio first-use illustrations for the empty map collection, private project backup and local player display, with solid monitor stands, clear dashed connectors and monochrome/forced-color treatments.
- A consistent family of 32 original line icons for navigation, project actions, save/offline status, export and player-display controls, with text-scaled SVG artwork and unchanged accessible control names.
- Twelve original, owner-approved Folio token designs with shape-coded affiliation frames, monochrome print companions and two furnished sample scenes.

### Fixed
- Export cancellation now shows immediate pending feedback while keeping output controls locked until the current operation finishes. Dense F05 coverage verifies selected PNGs, allocation limits, cancellation cleanup, encoding-failure retry and unchanged project data.
- Keep keyboard-focused controls fully visible in short contextual sheets, including Firefox at 200% interface text. Preserve fractional inspector coordinates without native number-input rounding. Local results and outstanding hosted qualification are tracked in the UX-09 handoff.
- Keep failed-startup recovery controls available when another tab restores the same project first, instead of showing a blank editor. The original remains downloadable and Retry restore opens the newer saved project.
- Reserve unique token IDs before queued React updates so consecutive placements remain independently selectable and removable.

### Changed
- Restored full-canvas token-drag preview redraws in every browser after Linux WebKit exceeded the unchanged pixel-fidelity limit with regional painting. The owner chose correctness over the preview speedup. Existing caches and coordinate-only hover behavior remain; earlier speed measurements are historical, not current performance claims.
- Owner-approved monochrome stair symbols with shared sloping arrow sides: five treads join the directional outline and central shaft. Color art and stair links are unchanged; physical-paper acceptance remains open.
- Added role-specific purpose and usage guidance to all 35 bundled samples in both sample pickers and the DM Notes of new copies. Generated examples and art references are no longer described as universally ready-to-play encounters. Saved projects and sample layouts are unchanged.
- Clarified Kestrel Docking Bay as a rescue encounter, with a locked crew-room entrance, explicit extraction objective, quiet control-room release and cargo-tool bypass. New sample copies receive the revised notes; existing projects and gameplay systems are unchanged.
- Owner-approved thin print contours between wood, earth and stone floor materials. Matching floor tiles gain no new lines; existing water, wall and doorway contours, color art and map behavior are unchanged.
- Owner-approved stronger outer contours and interior strokes for all 24 monochrome Folio furnishings. Color artwork, path geometry, saved IDs, tokens and map symbols are unchanged; physical-paper acceptance remains open.
- Locally implemented exact-artifact Pages gating: one production build is verified and consumed by each browser engine before eligible main runs can package and deploy it. Required check names and suites are preserved. Hosted enforcement and publication remain unverified.
- Reconciled public guides and in-app shortcut help with Your maps, Edit, Prepare, Run and the local player display. Documented private project backup versus session recovery scope, explicit import copies, offline readiness and unqualified release/device limits.
- Owner-approved print door revision: capital H/V overlays without the center line, matched letter clearance, and clean lock/trap symbols retaining their outer orientation posts.
- Print furnishings use neutral charcoal ink, and print fog uses neutral gray with crisp edges. Approved furnishing/token geometry and color-mode artwork are unchanged.
- Avoid full map/art repaints when only cursor coordinates change, while retaining live tool previews. Added repeatable F05 dense-map diagnostics; painting and representative-device performance qualification remain open.
- Refreshed `README.md` as a shareable landing page while preserving the detailed tool reference in `docs/FEATURES.md`.
- Added `docs/DEVELOPMENT.md` for setup/test details and `docs/SHARING.md` for launch positioning, demo scripts, repo metadata, and follow-up sharing work.

## [2026-05-16]

### Added
- `CONTRIBUTING.md` with setup, validation, and PR guidance
- `CODE_OF_CONDUCT.md`
- `docs/ARCHITECTURE.md` and `docs/README.md` for docs navigation
- Issue templates under `.github/ISSUE_TEMPLATE/`
- `PULL_REQUEST_TEMPLATE.md`

### Changed
- README front matter refreshed with badges, quick start, feature highlights, theme gallery, and docs links
- Roadmap updated to mark Phase 12.3 as complete
