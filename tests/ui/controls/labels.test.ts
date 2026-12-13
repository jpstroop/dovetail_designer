import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { CORNER_CHOICES } from "../../../src/ui/controls/labels";
import { END_PIN_CHOICES } from "../../../src/ui/controls/labels";
import { JOINT_CHOICES } from "../../../src/ui/controls/labels";
import { JOINT_END_CHOICES } from "../../../src/ui/controls/labels";
import { LAYOUT_CHOICES } from "../../../src/ui/controls/labels";
import { MARKING_CHOICES } from "../../../src/ui/controls/labels";
import { MITER_STYLE_CHOICES } from "../../../src/ui/controls/labels";
import { UNIT_CHOICES } from "../../../src/ui/controls/labels";
import type { Segment } from "../../../src/ui/controls/Segmented";

function labels<T extends string>(choices: ReadonlyArray<Segment<T>>): ReadonlyArray<string> {
  return choices.map((choice) => `${choice.value}: ${choice.label}`);
}

describe("labels", () => {
  it("labels each joint and layout type, the default first", () => {
    expect(labels(JOINT_CHOICES)).toEqual([
      "through: Through",
      "half_blind: Half-blind",
      "mitered: Mitered",
      "mitered_half_blind: Mitered half-blind",
      "secret_mitered: Secret mitered",
    ]);
    expect(labels(LAYOUT_CHOICES)).toEqual([
      "even: Even",
      "graduated: Graduated",
      "random: Random",
      "custom: Custom",
    ]);
  });

  it("labels the miters' choices", () => {
    expect(labels(MITER_STYLE_CHOICES)).toEqual(["half_pin: Half-pin", "half_tail: Half-tail"]);
    expect(labels(CORNER_CHOICES)).toEqual(["bottom: Bottom", "top: Top", "both: Both"]);
    expect(labels(JOINT_END_CHOICES)).toEqual([
      "butt: Butt",
      "half_pin: Half-pin miter",
      "half_tail: Half-tail miter",
    ]);
  });

  it("labels the end pins, units and markings", () => {
    expect(labels(END_PIN_CHOICES)).toEqual(["half: Half", "full: Full", "custom: Custom"]);
    expect(labels(UNIT_CHOICES)).toEqual(["in: Inches", "mm: Millimeters"]);
    expect(labels(MARKING_CHOICES)).toEqual([
      "none: None",
      "dimensions: Dimensions",
      "distances: Distances from the top edge",
      "ruler: Diagonal ruler",
    ]);
  });
});
