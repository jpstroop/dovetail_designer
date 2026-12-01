# Example gallery

Each example below is a config in this folder, with its exploded 3D drawing and its dimensioned layout: the pattern to mark out on the tail board's face, with every pin, tail, depth and proud dimensioned, and each edge's running distance from the top edge. Open any of them live with:

```bash
pdm run dd render examples/half_blind_drawer.json --show
```

The drawings are rendered from the configs, so after changing a config or the drawing code, render them again with `pdm run gallery`.

## Half-blind drawer

[`half_blind_drawer.json`](half_blind_drawer.json): the classic drawer front. A half-blind joint with a 3/16" lap, so the tails don't show on the front, and an even layout: four equal tails between 1/2" pins, with half pins at the edges. 1/2" maple sides, 3/4" walnut front.

<p>
<img src="gallery/half_blind_drawer-exploded.svg" alt="Half-blind drawer, exploded" width="49%">
<img src="gallery/half_blind_drawer-layout.svg" alt="Half-blind drawer, layout" width="49%">
</p>

## London-pattern drawer

[`london_drawer.json`](london_drawer.json): a London layout's narrow pins, 1/4" at the baseline (about a chisel's width), between wide, equal tails. The end pins are given exactly, also 1/4". Thin 3/8" ash sides into a 3/4" mahogany front, with a 1/8" lap.

<p>
<img src="gallery/london_drawer-exploded.svg" alt="London-pattern drawer, exploded" width="49%">
<img src="gallery/london_drawer-layout.svg" alt="London-pattern drawer, layout" width="49%">
</p>

## Graduated drawer

[`graduated_drawer.json`](graduated_drawer.json): a graduated layout across 8", where each of the five tails is 1.25 times the one above it, so they shrink from the bottom of the drawer to the top. 5/8" oak sides into a 7/8" cherry front, with a 1/4" lap.

<p>
<img src="gallery/graduated_drawer-exploded.svg" alt="Graduated drawer, exploded" width="49%">
<img src="gallery/graduated_drawer-layout.svg" alt="Graduated drawer, layout" width="49%">
</p>

## Metric drawer

[`metric_drawer.json`](metric_drawer.json): a half-blind drawer in millimeters: 12 mm beech sides into a 20 mm walnut front, 140 mm wide, with a 4 mm lap and a 1:8 slope. The sizes are chosen so every pin and tail comes out a whole millimeter: 10 mm pins, 25 mm tails and 5 mm half pins at the baseline.

<p>
<img src="gallery/metric_drawer-exploded.svg" alt="Metric drawer, exploded" width="49%">
<img src="gallery/metric_drawer-layout.svg" alt="Metric drawer, layout" width="49%">
</p>

## Small box

[`small_box.json`](small_box.json): a through-dovetailed corner for a small box in 3/8" cherry, 3" tall: two tails between 3/8" pins, with full end pins. The pins and tails stand 3/16" proud, with a 3/32" chamfer around every proud end: half the proud, the default.

<p>
<img src="gallery/small_box-exploded.svg" alt="Small box, exploded" width="49%">
<img src="gallery/small_box-layout.svg" alt="Small box, layout" width="49%">
</p>

## Proud through dovetails

[`through_even.json`](through_even.json): a through joint, where pins and tails both show, with three even tails in 5/8" cherry and maple, with full end pins, standing 3/16" proud with a 3/32" chamfer around every proud end.

<p>
<img src="gallery/through_even-exploded.svg" alt="Through dovetails, slightly proud, exploded" width="49%">
<img src="gallery/through_even-layout.svg" alt="Through dovetails, slightly proud, layout" width="49%">
</p>

## Blanket chest corner

[`blanket_chest.json`](blanket_chest.json): a 16" corner in 7/8" pine, with eight even tails between 5/8" pins at a 1:6 slope, the steeper end of the usual range, as often used in softwoods. The end pins are 1/2". The pins and tails stand 3/16" proud, with a 3/32" chamfer around every proud end.

<p>
<img src="gallery/blanket_chest-exploded.svg" alt="Blanket chest corner, exploded" width="49%">
<img src="gallery/blanket_chest-layout.svg" alt="Blanket chest corner, layout" width="49%">
</p>

## Custom layout: smaller tails at the edges

[`tool_tote.json`](tool_tote.json): a custom layout in 5/8" ash and walnut, 7" wide. Every pin's width is given, 3/8" at the edges and 1/2" between, and the tails share the rest 2:3:3:2, so the outer tails are smaller than the middle ones.

<p>
<img src="gallery/tool_tote-exploded.svg" alt="Custom layout: smaller tails at the edges, exploded" width="49%">
<img src="gallery/tool_tote-layout.svg" alt="Custom layout: smaller tails at the edges, layout" width="49%">
</p>

## Random through dovetails

[`random_through.json`](random_through.json): a random layout across 8" of 3/4" padauk and maple. The interior pins are between 3/8" and 7/8", the end pins are half of the middle of that range (5/16"), and each tail's share is up to 40% above or below average. The seed makes it repeatable; change it for a different joint.

<p>
<img src="gallery/random_through-exploded.svg" alt="Random through dovetails, exploded" width="49%">
<img src="gallery/random_through-layout.svg" alt="Random through dovetails, layout" width="49%">
</p>

## Mitered box corner

[`mitered_box.json`](mitered_box.json): a through joint in 1/2" walnut and ash with both corners mitered, 1/2" at the top and 1/4" at the bottom, with even tails between them.

<p>
<img src="gallery/mitered_box-exploded.svg" alt="Mitered box corner, exploded" width="49%">
<img src="gallery/mitered_box-layout.svg" alt="Mitered box corner, layout" width="49%">
</p>
