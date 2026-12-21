import { jointLayoutDefaults } from "../joint/fitJoint";
import type { Joint } from "../joint/joint";
import type { JointType } from "../joint/joint";
import { suggestedMiter } from "../joint/jointFrame";
import type { Layout } from "../layout/layout";
import type { LayoutType } from "../layout/layout";
import type { Design } from "./design";
import { settle } from "./design";
import { suggestedLap } from "./suggestions";

/** A joint of the given kind for a design, its required sizes set to their suggestions. */
export function jointOfType(design: Design, type: JointType): Joint {
  switch (type) {
    case "through":
      return { type };
    case "half_blind":
      return { type, lap: suggestedLap(settle(design), type) };
    case "mitered":
      return { type, bottom: suggestedMiter(settle(design), 0) };
    case "mitered_half_blind":
      return { type };
    case "secret_mitered":
      return { type, lap: suggestedLap(settle(design), type) };
  }
}

/**
 * A custom layout's suggested pin widths, one more than its suggested full tails: half the pin
 * board's thickness, or for an end pin, as the joint's end pin rule sizes it. A pin beside a half
 * tail is a full pin.
 */
function customPinWidths(design: Design): ReadonlyArray<number> {
  const { pinWidth, tails, halfTails: ends, endPins } = jointLayoutDefaults(settle(design));
  const interior = Array.from({ length: tails - 1 }, () => pinWidth);
  const endPin = endPins === "full" ? pinWidth : pinWidth / 2;
  const end = (half: boolean): number => (half ? pinWidth : endPin);
  return [end(ends.bottom), ...interior, end(ends.top)];
}

/** A layout of the given kind for a design, a custom layout's pins set to their suggestions. */
export function layoutOfType(design: Design, type: LayoutType): Layout {
  if (type !== "custom") {
    return { type, endPins: undefined };
  }
  return { type, pinWidths: customPinWidths(design) };
}
