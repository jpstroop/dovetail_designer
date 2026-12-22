# Dovetail Designer

[![CI](https://github.com/jpstroop/dovetail_designer/actions/workflows/ci.yml/badge.svg)](https://github.com/jpstroop/dovetail_designer/actions/workflows/ci.yml) [![Coverage](https://codecov.io/gh/jpstroop/dovetail_designer/graph/badge.svg)](https://codecov.io/gh/jpstroop/dovetail_designer) [![License](https://img.shields.io/github/license/jpstroop/dovetail_designer)](LICENSE) [![Latest release](https://img.shields.io/github/v/tag/jpstroop/dovetail_designer?sort=semver&label=release)](https://github.com/jpstroop/dovetail_designer/tags)

Try it at [jopast.io/dtaw/dovetails](https://jopast.io/dtaw/dovetails/).

A browser tool for designing dovetail joints. Set the width, the boards, the slope, the kind of joint and how the pins and tails are spaced, and it shows the corner in 3D, draws a dimensioned layout of the tail board, and lists every pin and tail for marking out.

## Features

- Designs through, half-blind, mitered, mitered half-blind and secret mitered dovetails. The pins and tails of a through or mitered joint can stand proud of the faces, with chamfered ends. A mitered joint has either a half pin or a half tail beside each miter; a mitered half-blind joint ends in a butt end or a miter at each edge.
- Spaces the joint evenly, graduated, at random from a seed, or with every pin width you give.
- Shows the assembled corner in 3D in the woods' colors, and takes it apart.
- Draws the layout of the tail board's outside face, or of a secret mitered joint inside its laps, with every dimension, or with the distance of each edge from the top edge.
- Prints the layout on one US letter page, at full size when it fits and shrunk when it doesn't.
- Saves designs in the browser with New, Open, Save, Save as, Rename and Delete, and opens and downloads them as JSON files.

Lengths are in inches or millimeters.

## Use

**Controls.** Every field of the design has a control on the right, and every change shows at once. Type a length as `0.75`, `3/4`, `1-1/2` or `19mm`, or drag its slider. Fields marked "Suggested" follow the rest of the design, and "Use suggested" resets after you've played around. Pin widths are measured at the baseline, where each pin is at its widest, so you can set them to match the width a chisel. When a design doesn't work, an error message explains the problem and the views keep the last design that worked, dimmed.

**Sections.** Click any section's heading, such as 3D view, Layout, Pins and tails or Size, to fold it away with its buttons, and again to open it. Every section starts open, except the Layout drawing on a phone, which starts folded so the controls come sooner.

**End pins.** The pins at the top and bottom edges can be Half, half as wide as the other pins at the baseline, Full, as wide as the other pins, or Custom, a width you give in End pin width at baseline. Choosing Custom starts the width where the choice before it left the end pins; going back to Half or Full drops it. Half-blind and mitered half-blind joints start at Full, other joints at Half. In a design file, `"end_pins"` is `"half"`, `"full"` or `"custom"`; left out, it is `"full"` on `half_blind` and `mitered_half_blind` joints and `"half"` on others. `"end_pin_width"` goes with `"custom"` only, as in `{"type": "even", "end_pins": "custom", "end_pin_width": "1/2"}`. Joints whose edges end in half tails or full pins have no end pins, so the choice isn't shown.

**Random layouts.** A random layout varies the tails from a seed; the same seed always gives the same layout. By default All pins the same width is on: every pin between the tails is the width in Pin width at baseline, and only the tails vary, as in a graduated layout. Turn it off to vary the pins too, between Narrowest pin at baseline and Widest pin at baseline. By default the pins keep at least 1⁄8″ (3 mm) at their narrow end, at the end of the tail board, so none tapers to a needle. Half and Full end pins keep 1⁄8″ (3 mm) at the end where the tails can still land on the ruler's marks, or where no ruler will do, wherever the tails still have room; otherwise they stay plain half or full pins. Setting the pin width or Narrowest pin at baseline lower, or Widest pin at baseline below the narrowest, which brings the narrowest pin down too, lets pins go as low as leaves room to saw and chop. In a design file, `"same_pins": false` turns the option off, with `"pin_width_min"` and `"pin_width_max"`; left out, it is on, with `"pin_width"`.

**Starting.** With no design to reopen, it opens offering a new design or a file; close that to try a sample joint, "Untitled" until you save it. A file there can be a design or a backup.

**Your designs.** The header holds the file actions. Save saves your changes to the open design; a dot beside its name marks changes not yet saved, and New, Open and Delete ask before losing them, as does closing the page. Autosave, off until you turn it on, saves changes as you work instead. Save as saves a copy under a new name and opens it, leaving the original as it was last saved. Click the name, or use Rename, to rename the design. Delete deletes the open design and goes back to the sample, untitled. Open lists the saved designs, to open, download or delete one, and opens a design file, saved under the file's name. Designs stay in this browser on this device, and clearing the browser's data deletes them, so use Back up in Open now and then to keep a copy in one file; Restore… adds a backup's designs, skipping any already saved. A name that's already taken asks whether to replace the other design or keep both, which numbers the new name, such as "Box (2)". It reopens the design you had open on your next visit.

**New design.** New, at the top of the page or when starting, takes four steps. Joint: the units, the joint type, its sizes, such as the lap or which corners are mitered, and, for a through or mitered joint, how far the ends stand proud, with a chamfer when they do. Size and boards: the width, each board's thickness and wood (one thickness for both boards when the joint has a miter), and the slope. Layout: the layout type and its sizes beside a drawing of the layout as it stands; Next waits until the layout works. Name: a name, offered from the joint, such as "Through, 5 tails", and a summary of your choices, each with a way back to change it. Every field starts with a suggestion, so you can go straight through and refine the design in the controls later.

**3D view.** Drag to turn the corner, right-drag to move it, and scroll to zoom. Take apart pulls the tail board away from the pins; Put together brings it back. Hide pin board and Hide tail board take a board out of the view, assembled or apart, and Show brings it back. Reset view brings the camera back to its starting position and zoom, leaving the boards as they are.

**Layout.** The drawing is the tail board's outside face, with the pin board's end grain beside it. Above the drawing, choose what it shows: None, Dimensions, Distances from the top edge or Diagonal ruler. Dimension chains measure every pin and tail at the baseline and at the end of the board. A size several of them share is written once, followed by "typ.", as in "5⁄8″ typ.", and the others are left unlabeled. Where a size at either end of a chain is too big for its space, or two sizes there would print over each other, the sizes crowded at that end, a miter's included, sit off to the side past the end pin on leader lines. Distances from the top edge give each tail corner's distance from the top edge, with a line from the corner to its number, and arrows leading down from 0 at the top edge to each distance in turn. The diagonal ruler finds the tails' centers without measuring fractions: lay a ruler across the tail board with 0 on the bottom edge and the given span on the top edge. The span is between 1 1⁄4 and 2 times the board's width, in whole or half inches (whole centimeters), chosen so the center readings land on the coarsest easy marks it allows: 1⁄2″, 1⁄4″, 1⁄8″, 1⁄16″ or 1⁄32″ (5 mm, 1 mm or 0.5 mm), each within 1⁄64″ (0.25 mm) of the true center on the board. When the tails share the board evenly, each gets a whole number of inches (centimeters) of ruler wherever the span allows it. A random layout is laid out for the ruler: wherever its tails fit that way, each tail's center lands exactly on a 1⁄4″ (5 mm) mark of one of the shortest spans, so the readings need no rounding. The marks are those of the design's units, so switching between inches and millimeters gives a random layout different tails. Mark each tail's center at its reading on the ruler and square it across to the end of the board, then measure out from the center mark to each side by the distances shown past the end of the board, which are to the nearest 1⁄32″ (0.5 mm). The steps beside the drawing say when the distances are rounded and how far off the board a center can land. A `~` before a size means it is rounded to the nearest 1⁄64″. To read small labels, zoom in with + and − beside Show (or the + and − keys), pinch or Ctrl-scroll over the drawing, or double-click a spot; drag to move around, and Fit shows the whole drawing again. Zooming doesn't change the printed layout. Printing from the browser prints the layout whether it is folded or not.

**Mitered joints.** Miter the top corner, the bottom corner or both, and choose the miter style. Half-pin keeps an end pin beside each miter, so the miter is cut from what would be a wide end pin. Half-tail puts a half tail there instead, square on its outer side and running straight to the miter, so the miter is cut from what would be a wide end tail. With Half-tail, the Tails count is the number of full tails; each half tail takes half the share of the tail beside it, and the end pin settings apply only to an edge that isn't mitered. A custom layout keeps one more pin than full tails, but the pin beside a half tail slopes on both sides, and its tail weights get one more entry for each half tail: first for a half tail at the bottom edge, last for one at the top. In a design file, a mitered joint's `"miter_style": "half_tail"` chooses half tails; left out, it is `"half_pin"`. A joint with a miter needs both boards the same thickness, so the miter is a true 45°; a board whose thickness is left out takes the other's.

**Mitered half-blind joints.** The pins run through the tail board, square-ended like a through dovetail's, so their ends show on the tail board's outside face. The tails' ends, and the pin board's lap between the pins, are cut at 45° and meet in a miter running the length of the corner from the outer corner to the inner corner, so nothing shows on the pin board's outside face. Top end and Bottom end each choose one of three: Butt, where an end pin sized by End pins meets the tail board square; Half-pin miter, a plain miter across the end, cut from what would be a wide end pin; or Half-tail miter, a plain miter with a half tail beside it. Each mitered end takes its own width, and the Tails count is the number of full tails. Nothing stands proud. In a design file, the joint is `{"type": "mitered_half_blind"}` for butt ends, with `"top"` and `"bottom"` for a miter's width and `"top_style"` or `"bottom_style"` set to `"half_tail"` for a half tail beside it, as in `{"type": "mitered_half_blind", "top": "3/4", "bottom": "3/4", "bottom_style": "half_tail"}`.

**Secret mitered joints.** Also called a full-blind dovetail, this joint shows on neither face. Each board keeps a lap on its outside, the two laps meet in a 45° miter along the corner, and the dovetails sit between the laps: the tails are as long as the pin board's thickness less the lap, and the pins as deep as the tail board's less the lap. One Lap setting sets both laps; it is suggested at a third of the boards' thickness (1⁄4″ on 3⁄4″ stock) and must be thinner than the boards, which must be the same thickness. At each edge a plain miter runs through both boards before the first pin; Edge to first pin sets how far, measured at the baseline and the same at both edges. The joint always uses the even layout and the Tails count is the number of full tails. Left unset, each edge's miter is spaced like a half tail, half as wide as the tails; set, it is used as given and the pins and tails share the width left between the two miters. The pin beside each miter is a full pin, sloped on both sides, so there are no end pin settings. Nothing stands proud. Assembled, the corner looks like a plain miter; Take apart shows the dovetails. The layout drawing shows the joint inside the laps, which is what you mark out after rebating both ends: the pins on the pin board's end, and the tails on the tail board's inside face, where they read top for bottom. In a design file, the joint is `{"type": "secret_mitered", "lap": "1/4", "edge": "1/2"}`, with `edge` left out for half a tail, and the layout must be `even`.

**Files.** Download in Open saves one design as a file named after it, such as `blanket-chest-corners.json`, to keep or share. Back up saves every design in `dovetail-designer-backup.json`.

**File formats.** Design files and backups are JSON, described by two JSON Schemas: [`dovetail-design.schema.json`](https://jopast.io/dtaw/schemas/dovetail-design.schema.json) for one design and [`dovetail-designs.schema.json`](https://jopast.io/dtaw/schemas/dovetail-designs.schema.json) for a backup. They list every field, its allowed values and its default, for anyone writing or checking design files by hand. Downloaded files name their schema in a `"$schema"` field, so editors such as VS Code check and complete them as you type. The schemas are in `schema/` and ship with the package, as `dovetail-designer/schema/dovetail-design.schema.json` and `dovetail-designer/schema/dovetail-designs.schema.json`.

**Printing.** Print prints only the layout, on one US letter page: at full size when it fits, otherwise shrunk to fit. The heading gives the scale as a ratio, such as 1:1.72. With None chosen above the drawing, it prints without measurements. A wide drawing, such as one with the diagonal ruler, may be turned sideways on the page so that it prints larger. When shrinking would make the text too small to read, it is enlarged, so the print can be spaced differently from the screen. With the diagonal ruler, a small tail may then show one distance at its center instead of two: measure it from the center mark to each side.

## Running locally

It needs Node.js 24 or later. To start it locally:

```bash
npm install
npm run dev
```

Other commands:

- `npm test`: the unit and component tests.
- `npm run gates`: formatting, lint, type check, and the tests with coverage.
- `npm run build`: the static site, in `dist/`.
- `npm run build:lib`: the React component, in `lib/`.
- `npm run e2e`: browser smoke tests in Chrome, WebKit and Firefox (run `npx playwright install webkit firefox` once first).

## Deployment in another site

The package also builds a React component, `DovetailDesigner`, into `lib/` (`npm run build:lib`, which runs on install). Install it from GitHub at a release tag. It draws its 3D view with `three`, which installs with it. The page supplies React 19 and [`dtaw-common`](https://github.com/jpstroop/dtaw-common), which saves the designs and gives the look, as peer dependencies. The designer's `style.css` holds only its own styles: the page loads `dtaw-common`'s `tokens.css` and `components.css` before it, and puts `THEME_SCRIPT` in its head so the theme is set before the page draws. The designer follows the page's theme, and its theme switch changes it for the whole site.

```bash
npm install github:jpstroop/dovetail_designer#<tag> github:jpstroop/dtaw-common#v0.7.1
```

```tsx
import "dtaw-common/tokens.css";
import "dtaw-common/components.css";
import "dovetail-designer/style.css";
import { DovetailDesigner } from "dovetail-designer";

<DovetailDesigner />;
```

## Use in other programs

`dovetail-designer/core` is the designer without React, three.js or the browser, for programs such as a command-line tool that design and lay out dovetails the same way the app does. It runs in Node 24 and needs only `dtaw-common` beside it. Lengths are in millimeters throughout; a design's `units` only say how lengths are read and shown.

```bash
npm install github:jpstroop/dovetail_designer#<tag> github:jpstroop/dtaw-common#v0.7.1
```

What it gives:

- **The New design wizard as plain data.** `WIZARD_SCREENS` lists the screens in order and `screenHeading` gives each one's heading. `startWizard`, `wizardReducer`, `nextScreen` and `previousScreen` move through them, and `canGoOn` says when the app lets the wizard go on, with `layoutProblem` saying why not. `screenQuestions(screen, design, suggestions(design, evaluate(design)))` gives the screen's questions in the order the app asks them, each starting from the app's suggestion: number questions with their label and what they ask for, choices with each answer's label and any detail, check boxes, a board's wood, and actions such as New seed. Each answer makes the next design, so ask the screen's questions again after every answer. `wizardName`, `NAME_LABEL` and `wizardSummary` give the last screen.
- **Answers checked as the app checks them.** `answerNumber(question, text, units)` reads typed text and returns the design it makes, or refuses it with the message the app shows beside the field. `showQuantity` shows a value as the fields do, with inches in characters a keyboard types, as in `1 1/2"`. A wood is one of `SPECIES_KEYS` (shown with `speciesName`) or a `#rrggbb` color; `isSpecies` checks one and `unknownSpecies` says why one won't do.
- **Evaluation.** `evaluate(design)` fits the joint, or says why the design doesn't work in the app's words. A fitted design's `summary` has the lines describing the joint and a row for every pin and tail; `partName` and `SUMMARY_COLUMNS` name them as the app's table does, and `formatLength` shows a length as the table does, as in `1 1⁄2″`.
- **Design files.** `serializeDocument` writes a design as the app saves it, `designFileName(name)` names the file as the app downloads a design of that name, and `parseDocument` reads one back, rejecting a file that isn't a design with a `DocumentError`.
- **The layout drawing.** `layoutFigure(fitted, marking)` draws the layout with its dimensions, running distances, diagonal ruler or nothing, and `layoutSvg(figure)` writes it as an SVG file at full size, sized in millimeters and colored as the app prints it. `MARKINGS` lists the markings in the order the app offers them, `MARKING_LABELS` names them, and `CONFIG.marking` is the one the app starts with. `printPage(fitted, marking)` gives the one US letter page the app prints: the heading's `title`, `about` and `scaleNote`, the `scale` (1 at full size, less when shrunk to fit), the `drawing`, sized in inches at that scale, and the `orientation`, `"portrait"` or `"landscape"`, whichever prints the drawing larger. In a shrunk drawing, text that would print less than `CONFIG.print.leastText` high (7 points, in millimeters) is enlarged when the page has room, so the `drawing` can be spaced differently from `layoutFigure`'s. A drawing at full size keeps its usual text, which is smaller on narrow boards. `CONFIG.print` also has the page's size, margin and heading height, and the drawing's `area` in each orientation. Write the `drawing` as SVG with `markupText`, or as a file of its own with `standaloneSvg`. `printTitle(design)` gives the title the app prints the page under, which browsers use to name a saved PDF.

```ts
import { evaluate } from "dovetail-designer/core";
import { layoutFigure } from "dovetail-designer/core";
import { layoutSvg } from "dovetail-designer/core";
import { newDesign } from "dovetail-designer/core";

const fitted = evaluate(newDesign(152.4, "in"));
if (fitted.kind === "fitted") {
  console.log(layoutSvg(layoutFigure(fitted, "dimensions")));
}
```

## License

GNU Affero General Public License, `AGPL-3.0-or-later`.
