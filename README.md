# Dovetail Designer

Model dovetail corners from small JSON files. You give it the parameters you choose, such as board thicknesses, joint width, slope and how the pins are spaced. It works out every other size, then:

- prints the pin and tail sizes,
- writes STEP and SVG files,
- draws a true-scale, dimensioned layout of the tail board's face,
- optionally shows the joint, assembled and exploded, in the OCP CAD Viewer.

It models only the corner. Each board extends from the joint by a length proportional to the width, and that length isn't configurable.

## Setup

Use [asdf](https://asdf-vm.com) for Python (version pinned in `.tool-versions`) and [PDM](https://pdm-project.org) for everything else:

```bash
asdf install
```

```bash
pdm install
```

Python is pinned to 3.14 because build123d's OCP wheels aren't published for newer versions yet.

## Usage

Commands run through PDM as `pdm run dd`, short for `pdm run dovetail-designer`, which takes the same arguments.

The easiest way to make a config is to answer questions:

```bash
pdm run dd new
```

Each answer decides what's asked next, so you only see questions that apply. Choosing a half-blind joint asks for the lap, and choosing a London layout asks for a pin width, suggesting your chisel. With a proud, it also asks for the chamfer once the layout is settled, suggesting the size that fits. Every answer is checked against the ones before it as you go. A lap must be thinner than the pin board, and miters have to leave room for the dovetails. Before anything is saved, it fits the layout and shows the pin and tail sizes. If the layout doesn't fit, it says why and asks the layout questions again.

Most questions suggest a value in [brackets], worked out from your earlier answers; press Enter to take it. When a setting is optional, an answer that matches its suggestion is left out of the file, so the file holds only your choices and those settings keep following the defaults if you change something else later. Required settings, such as the lap, miter widths and a custom layout's pin widths, are always written. At the end it suggests a file name made from the design, such as `designs/half-blind-london-6in.json` (with `-2` and so on added if that's taken). Press Enter to use it, type a name to save it in `designs/` under that name (`.json` is added if you leave it off), or type a path to save it somewhere else. If the file already exists, it asks before replacing it. You can also give the file up front: `pdm run dd new designs/drawer.json`. The file also gets a `"$schema"` line for editor help (see [Editing configs](#editing-configs)). Last, it asks whether to render it now: show it in the viewer and keep it updated as you edit the file (writing the files to `renders/` too, until Ctrl+C), just write the files, or not now. Press Ctrl+C before the file is saved to stop without saving anything.

Print the layout without modeling anything:

```bash
pdm run dd layout examples/half_blind_drawer.json
```

It lists every pin and tail from the bottom up. `from` is where each one starts, measured up from the bottom edge along the baseline; `baseline` is its width at the baseline; `end` is its width at the end of the tail board.

Model the joint and write its files to `renders/`, relative to where you run the command:

```bash
pdm run dd render examples/half_blind_drawer.json
```

Every file written is logged (`wrote renders/half_blind_drawer-layout.svg`, …). Use `--out <directory>` to write somewhere else.

Add `--show` to see the joint in the 3D viewer, live:

```bash
pdm run dd render examples/half_blind_drawer.json --show
```

It opens a browser page at <http://localhost:3939/viewer> if none is open, shows the joint, then keeps running and renders again every time you save the config. The page updates in place and keeps your camera angle. A save with a mistake in it, even before the first render, prints the error and keeps going, so fix it and save again. Press Ctrl+C to stop; the viewer stops with it, so nothing is left running. While it runs, reloading the page shows the joint again.

Without `--show`, `render` writes the files and exits, which suits scripts and batches. Add `--watch` to keep re-writing the files on every save without the viewer, say with the layout SVG open in another program.

To keep one viewer open while you work on several configs, run it in a terminal of its own:

```bash
pdm run dd viewer
```

`render --show` in other terminals then shows its joint there instead of starting a viewer of its own.

If `--show` says another viewer is using the port, it's a viewer this project didn't start, such as the VS Code extension's, or one an earlier version of this project left running in the background. That viewer can lose joints, so close it and render again. `pdm run viewer-stop` stops one left in the background.

### Output files

For a config named `joint.json`:

| File                                          | Contents                                                                                            |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `joint-assembled.step`, `joint-exploded.step` | Both boards, colored and named, for CAD                                                             |
| `joint-assembled.svg`, `joint-exploded.svg`   | Isometric line drawings, hidden lines in gray                                                       |
| `joint-layout.svg`                            | True-scale layout of the tail board's face, with dimensions and running distances from the top edge |

Every SVG is drawn on white, on a locked `background` layer. The layout SVG's drawing is in a `layout` layer, with the boards and dimensions in their own layers inside it (`tail-board`, `pin-board`, `dimensions`), so the dimensions can be hidden. The layout SVG is written whenever `"svg"` is among the exports. In the viewer, the dimensions are their own object in the tree, and you can turn them off there.

## Config files

Configs are JSON. `examples/` has configs for every joint type and several layouts, shown with their drawings in the [example gallery](examples/README.md). Only `width` is required; everything else has a default, so this is a complete config (a 6" through dovetail in 3/4" stock, with four equal tails):

```json
{ "width": "6" }
```

Add only what you want to change. For example, `{ "width": "6", "layout": { "type": "graduated" } }` grades the same four tails. A config with every field set:

```json
{
  "$schema": "../schema/dovetail-designer.schema.json",
  "units": "in",
  "width": "6",
  "slope": "1:7",
  "proud": "1/32",
  "tail_board": { "thickness": "1/2", "species": "maple" },
  "pin_board": { "thickness": "3/4", "species": "walnut" },
  "joint": { "type": "half_blind", "lap": "3/16" },
  "layout": { "type": "even", "tails": 4, "pin_width": "1/2" },
  "render": { "views": ["assembled", "exploded"], "exports": ["step", "svg"] }
}
```

### Editing configs

`schema/dovetail-designer.schema.json` is a [JSON Schema](https://json-schema.org) for config files. Point a config at it with a `"$schema"` line, as the examples do, and editors that understand JSON Schema (VS Code, JetBrains IDEs, Zed and others) will:

- suggest field names and values as you type,
- show each field's description when you hover over it,
- underline mistakes, such as a missing field, a misspelled one, or a length that isn't a length, before you render.

The path is relative to the config file, so adjust it for configs kept elsewhere, or use an absolute path; `dd new` writes the schema's full `file://` address into configs saved outside this project. Rendering ignores `"$schema"`.

Hovering over a field also shows its default. The schema can't check everything. Rules that compare fields, such as a lap thinner than the pin board or pins that fit in the width, are only checked when you render, so keep `render --show` running alongside it.

To write the schema somewhere else, or after changing the config models:

```bash
pdm run dd schema --out schema/dovetail-designer.schema.json
```

Without `--out` it prints the schema. A test fails if the committed schema is out of date.

### Lengths and units

`units` is `"in"` (default) or `"mm"`. A length can be:

- a number, in the config's units: `0.75` or `"0.75"`,
- a fraction or mixed number: `"3/4"`, `"1-1/2"`, `"1 1/2"`,
- any of those with its own unit, which overrides `units`: `"19mm"`, `"3/4in"`, `'3/8"'`.

Lengths can't be negative.

In inches, printed sizes round to the nearest 1/64", and a size marked `~` was rounded. In millimeters they print to the nearest 0.1 mm, unmarked.

### Top-level fields

| Field                     | Default                              | Meaning                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------------- | ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `units`                   | `"in"`                               | `"in"` or `"mm"`                                                                                                                                                                                                                                                                                                                                                                                                      |
| `width`                   | required                             | Width of the joint, across the boards                                                                                                                                                                                                                                                                                                                                                                                 |
| `slope`                   | `"1:7"`                              | Dovetail slope as `"1:N"`, where N is any number greater than zero, decimals included (`"1:6.5"`). Extremes are allowed, so you can see why 1:3 or 1:12 is a bad idea                                                                                                                                                                                                                                                 |
| `proud`                   | `0`                                  | How far pins and tails stand proud of the mating face. On a half-blind joint only the pins do, since the lap hides the tails. Proud tails make the gap between them at the end of the tail board smaller (see [Layouts](#layouts)), so narrow half end pins may need to become full ones                                                                                                                              |
| `chamfer`                 | half of `proud`, made smaller to fit | A 45° chamfer around every proud end, as is usual to stop the corners chipping: 1/8" for 1/4" proud, 3/32" for 3/16". It needs a `proud`, can be at most 9/10 of it, and must fit the narrowest proud end: at most 0.45 of that end's width, so the chamfers on its two sides don't meet. Left out, it's made smaller when a narrow end needs it, and the summary and layout drawing give the size used. `0` for none |
| `tail_board`, `pin_board` | 3/4" maple tails, 3/4" walnut pins   | `thickness` (default 3/4", 19.05 mm in a metric config) and `species`                                                                                                                                                                                                                                                                                                                                                 |
| `joint`                   | through                              | Joint type, see below                                                                                                                                                                                                                                                                                                                                                                                                 |
| `layout`                  | even                                 | Pin spacing, see below                                                                                                                                                                                                                                                                                                                                                                                                |
| `render`                  | both views, STEP and SVG             | What to render, see below                                                                                                                                                                                                                                                                                                                                                                                             |

### Species

`species` sets a board's color. Use a named wood, in any case (`ash`, `beech`, `cherry`, `mahogany`, `maple`, `oak`, `padauk`, `pine`, `purpleheart`, `walnut`, `wenge`) or a hex color such as `"#3b5b7a"`. By default the tail board is maple and the pin board is walnut.

### Joint types

| `type`       | Extra fields    | Joint                                                                                                                       |
| ------------ | --------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `through`    | none            | Pins and tails show on both faces                                                                                           |
| `half_blind` | `lap`           | The pin board keeps a lap of this thickness over the tail ends. The lap must be thinner than the pin board                  |
| `mitered`    | `top`, `bottom` | A through joint with the top and/or bottom corner mitered. The values are the miter bands' widths. At least one is required |

### Layouts

Layouts set pin widths exactly, and the tails share whatever width the pins leave. Pins and tails are counted from the bottom edge, the one a `bottom` miter sits on, to the top. A joint always has one more pin than tails, because there's a pin at each edge and one between every pair of tails.

Every layout except `custom` takes `tails`, the number of tails. Left out, it's about one tail per 1 1/2" of dovetailed width (after any miters), and never fewer than one. A pin width that's left out (`pin_width` in `even` and `graduated`) is half the pin board's thickness, 3/8" for 3/4" stock. `end_pins` is `"half"` (the default, except for `london`), half the width of the interior pins at the baseline, or `"full"`, the same width. An end pin's outer side is the straight board edge, so it slopes on one side only: a half pin is exactly half an interior pin, and a full one is in effect two half pins, wider than the others where it shows at the end. Alternatively, `end_pin_width` sets the end pins exactly. Pin widths are measured at the baseline, the pin's wide side on the tail board's face. `pdm run dd layout` prints both the baseline and end widths.

| `type`      | Fields                                                                          | Spacing                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ----------- | ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `even`      | `pin_width`                                                                     | Equal tails and equal pins                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `graduated` | `pin_width`, `ratio` (default 1.25)                                             | Each tail is `ratio` times the one above it, so the tails shrink from bottom to top; a `ratio` below 1 grows them instead                                                                                                                                                                                                                                                                                                                            |
| `london`    | `pin_width` (default 1/4")                                                      | Narrow interior pins between wide, equal tails. The waste is chopped at the baseline, so `pin_width` is often your narrowest chisel's width, plus any clearance you want so the chisel doesn't catch the sloping tail walls. End pins default to `"full"` here, since half of a pin this narrow is usually too narrow to cut.                                                                                                                        |
| `random`    | `seed` (default 1), `pin_width_min`, `pin_width_max`, `variation` (default 0.5) | Random pins and tails, the same for the same `seed`, so change the seed for a different joint. Interior pins fall between `pin_width_min` and `pin_width_max`, which default to a quarter and three quarters of the pin board's thickness; end pins follow `end_pins` using the middle of that range, or `end_pin_width`. `variation` (0 to \<1) sets how much tail widths vary: each tail's weight is drawn from 1 − `variation` to 1 + `variation` |
| `custom`    | `pin_widths`, optional `tail_weights`                                           | Every pin's width and every tail's relative size, set by hand; see below                                                                                                                                                                                                                                                                                                                                                                             |

Every pin must leave at least 1/16" between the tails on either side of it at the end of the tail board, where the gap is narrowest and is sawn and chopped. For an end pin, that's the gap between the tail and the board's edge. Proud tails keep widening past the pin board, so proud makes that gap smaller. If the pins can't fit in the width, or a pin is too narrow to leave that gap, the error says so, and says how wide the pin needs to be at the baseline.

#### Custom layouts

- `pin_widths` lists every pin's baseline width from the bottom up, end pins included. You need at least two.
- `tail_weights` (optional) sets the tails' sizes relative to each other: one weight per tail, also from the bottom up, so always one fewer than `pin_widths`. Every weight must be greater than zero. Leave it out to make the tails equal.

The weights are relative because the pins already fix how much width is left for the tails. The tails split it in proportion to their weights, so only the ratios matter: `[1, 1, 1]` and `[4, 4, 4]` give the same joint.

For example, a 6" joint with a 1/2" bottom miter leaves 5 1/2" for the pins and tails:

```json
"layout": {
  "type": "custom",
  "pin_widths": ["1/2", "1/2", "1/2", "1/2", "1/4"],
  "tail_weights": [1, 1, 1, 1]
}
```

The pins take 2 1/4", a full pin at the bottom and a half-size one at the top. That leaves 3 1/4" for the four tails, and equal weights make each one 13/16". With `[1, 2, 2, 1]`, the middle two tails would each be twice the width of the outer two (about 1 5/64" and 35/64"). Run `pdm run dd layout` on a config to see the exact sizes before you render it.

### Render options

| Field         | Default                     | Meaning                                                                            |
| ------------- | --------------------------- | ---------------------------------------------------------------------------------- |
| `views`       | `["assembled", "exploded"]` | Which views to render                                                              |
| `explode_gap` | a quarter of `width`        | How far the exploded view pulls the tail board away                                |
| `exports`     | `["step", "svg"]`           | `"step"`, `"svg"` or both; `[]` writes no files, for when you only want the viewer |

## Development

```bash
pdm run gates
```

This runs ruff format and mdformat (on the READMEs), ruff check, mypy (strict) and pytest, which requires 100% branch coverage. Each step also runs on its own: `pdm run fmt`, `lint`, `typecheck`, `test`.

After changing an example or how drawings look, render the gallery's drawings again with `pdm run gallery`. A test fails if an example is missing from the gallery or its drawings are.

Source layout under `src/dovetail_designer/`:

- `config/` – Pydantic models for the JSON format, lengths, slopes and species, and the JSON Schema built from them. Field descriptions in the schema come from the models' docstrings (the `Attributes:` sections), so write those for config authors
- `spacing/` – fits pins and tails across the width
- `geometry/` – builds the two board solids
- `drawing/` – plans the dimensions and draws the layout view
- `render/` – exports, the printed summary, the viewer and `--watch`. `viewer_host.py` runs the OCP viewer's server with two additions: it replays the last joint to any page that connects or reloads, and reports whether a page is connected. It hooks into that server's internals, so `ocp-viewer` is pinned to an exact version; its tests run the real server, so upgrade it deliberately and run the gates
- `wizard/` – the questions behind `new`
- `cli.py` – the `dovetail-designer` command (`dd` for short)

Each module holds one concept: its main type or function together with the small types that exist to support it, such as the enums, aliases and value types it uses and the members of a union. For example, `config/joints.py` holds the three joint models and the `Joint` union over them. Split a module when it passes about 300 lines or starts to hold two unrelated concepts. Tests mirror the modules, one test file per module.

`stubs/` holds type stubs for dependencies that ship no type information, so mypy can check calls into them strictly. `pyproject.toml` points mypy at it with `mypy_path`. Today it has one, `stubs/ocp_vscode/`, covering only the parts of `ocp_vscode` this project calls (`show`, `status`, `Camera`). Nothing checks a stub against the library, so when you upgrade `ocp_vscode` or start using more of it, update the stub to match its real signatures.

## License

AGPL-3.0-or-later.
