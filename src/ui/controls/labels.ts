import type { JointEnd } from "../../core/joint/joint";
import type { JointType } from "../../core/joint/joint";
import type { MiterStyle } from "../../core/joint/joint";
import type { MiteredCorners } from "../../core/joint/joint";
import { JOINT_END_NAMES } from "../../core/joint/joint";
import { JOINT_ENDS } from "../../core/joint/joint";
import { JOINT_LABELS } from "../../core/joint/joint";
import { JOINT_TYPES } from "../../core/joint/joint";
import type { EndPins } from "../../core/layout/layout";
import type { LayoutType } from "../../core/layout/layout";
import { LAYOUT_TYPES } from "../../core/layout/layout";
import type { Units } from "../../core/units/length";
import { capitalize } from "../../core/capitalize";
import type { Marking } from "../../core/drawing/marks";
import type { Segment } from "./Segmented";

/** Each layout type's label, as the controls show it. */
export const LAYOUT_LABELS: Readonly<Record<LayoutType, string>> = {
  even: "Even",
  graduated: "Graduated",
  random: "Random",
  custom: "Custom",
};

/** The joint types to choose from, the default first. */
export const JOINT_CHOICES: ReadonlyArray<Segment<JointType>> = JOINT_TYPES.map((value) => ({
  value,
  label: JOINT_LABELS[value],
}));

/** The layout types to choose from, the default first. */
export const LAYOUT_CHOICES: ReadonlyArray<Segment<LayoutType>> = LAYOUT_TYPES.map((value) => ({
  value,
  label: LAYOUT_LABELS[value],
}));

/** What a mitered joint puts beside its miters. */
export const MITER_STYLE_CHOICES: ReadonlyArray<Segment<MiterStyle>> = [
  { value: "half_pin", label: "Half-pin" },
  { value: "half_tail", label: "Half-tail" },
];

/** Which corners a mitered joint miters. */
export const CORNER_CHOICES: ReadonlyArray<Segment<MiteredCorners>> = [
  { value: "bottom", label: "Bottom" },
  { value: "top", label: "Top" },
  { value: "both", label: "Both" },
];

/** How each end of a mitered half-blind joint finishes. */
export const JOINT_END_CHOICES: ReadonlyArray<Segment<JointEnd>> = JOINT_ENDS.map((value) => ({
  value,
  label: capitalize(JOINT_END_NAMES[value]),
}));

/** How wide a spaced layout's end pins are. */
export const END_PIN_CHOICES: ReadonlyArray<Segment<EndPins>> = [
  { value: "half", label: "Half" },
  { value: "full", label: "Full" },
  { value: "custom", label: "Custom" },
];

/** The units lengths are read and shown in. */
export const UNIT_CHOICES: ReadonlyArray<Segment<Units>> = [
  { value: "in", label: "Inches" },
  { value: "mm", label: "Millimeters" },
];

/** What the layout drawing marks on the boards. */
export const MARKING_CHOICES: ReadonlyArray<Segment<Marking>> = [
  { value: "none", label: "None" },
  { value: "dimensions", label: "Dimensions" },
  { value: "distances", label: "Distances from the top edge" },
  { value: "ruler", label: "Diagonal ruler" },
];
