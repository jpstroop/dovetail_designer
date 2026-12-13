/** One of the two boards' fields in a design document. */
export type BoardPath = "tail_board" | "pin_board";

/** A layout field that holds a single value. */
export type LayoutKey =
  | "type"
  | "tails"
  | "pin_width"
  | "ratio"
  | "seed"
  | "same_pins"
  | "pin_width_min"
  | "pin_width_max"
  | "variation"
  | "end_pin_width";

/** A layout field that holds a list of values. */
export type LayoutListKey = "pin_widths" | "tail_weights";

/**
 * A field of a design document, as a path such as `layout.pin_width` or `layout.pin_widths.2`,
 * naming where a problem with a design lies.
 */
export type FieldPath =
  | "width"
  | "slope"
  | "proud"
  | "chamfer"
  | BoardPath
  | `${BoardPath}.${"thickness" | "species"}`
  | "joint"
  | `joint.${"lap" | "top" | "bottom" | "edge"}`
  | "layout"
  | `layout.${LayoutKey | LayoutListKey}`
  | `layout.${LayoutListKey}.${number}`;
