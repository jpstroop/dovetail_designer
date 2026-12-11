import type { JSX } from "react";
import { useId } from "react";
import { jointOfType } from "../../core/design/designOfType";
import { withJoint } from "../../core/design/withJoint";
import type { JointType } from "../../core/joint/joint";
import { JOINT_LABELS } from "../../core/joint/joint";
import { JOINT_TYPES } from "../../core/joint/joint";
import type { DesignFieldsProps } from "../controls/designFieldsProps";
import { JointFields } from "../controls/JointControls";
import { ProudFields } from "../controls/SizeFields";

const DETAILS: Readonly<Record<JointType, string>> = {
  through: "pins and tails show on both outside faces",
  half_blind: "a lap on the pin board hides the tail ends, as on a drawer front",
  mitered: "a through joint with the top or bottom corner mitered, or both",
  mitered_half_blind:
    "the pins show on the tail board like a through dovetail's, but the tails and the pin " +
    "board's lap meet in a miter along the corner, so nothing shows on the pin board; either " +
    "end can be mitered",
  secret_mitered:
    "also called a full-blind dovetail: both boards are lapped and meet in a miter, so the " +
    "corner looks like a plain miter and the dovetails are hidden",
};

/**
 * The wizard's first screen: the joint type, each with what it looks like, then only the sizes
 * that type takes, and the proud and chamfer where something can stand proud.
 */
export function JointScreen({
  design,
  suggestions,
  evaluation,
  onChange,
}: DesignFieldsProps): JSX.Element {
  const name = useId();
  return (
    <>
      <fieldset className="options">
        <legend>Joint type</legend>
        {JOINT_TYPES.map((type) => (
          <label key={type} className="option">
            <input
              type="radio"
              name={name}
              value={type}
              checked={design.joint.type === type}
              onChange={() => {
                onChange(withJoint(design, jointOfType(design, type)));
              }}
            />
            <span className="option-label">{JOINT_LABELS[type]}</span>
            <span className="option-detail">{DETAILS[type]}</span>
          </label>
        ))}
      </fieldset>
      <JointFields
        design={design}
        suggestions={suggestions}
        evaluation={evaluation}
        onChange={onChange}
        miters="corners"
      />
      <ProudFields
        design={design}
        suggestions={suggestions}
        evaluation={evaluation}
        onChange={onChange}
        chamferRule="needsProud"
      />
    </>
  );
}
