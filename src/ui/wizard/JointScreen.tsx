import type { JSX } from "react";
import { useId } from "react";
import { jointTypeQuestion } from "../../core/questions/jointQuestions";
import type { DesignFieldsProps } from "../controls/designFieldsProps";
import { JointFields } from "../controls/JointControls";
import { ProudFields } from "../controls/SizeFields";
import { UnitsField } from "../controls/SizeFields";

/**
 * The wizard's first screen: the units its lengths are shown in, the joint type, each with what it
 * looks like, then only the sizes that type takes, and the proud and chamfer where something can
 * stand proud.
 */
export function JointScreen({
  design,
  suggestions,
  evaluation,
  onChange,
}: DesignFieldsProps): JSX.Element {
  const name = useId();
  const { label, choices, chosen } = jointTypeQuestion(design);
  return (
    <>
      <UnitsField design={design} onChange={onChange} />
      <fieldset className="options">
        <legend>{label}</legend>
        {choices.map((choice) => (
          <label key={choice.value} className="option">
            <input
              type="radio"
              name={name}
              value={choice.value}
              checked={chosen === choice.value}
              onChange={() => {
                onChange(choice.choose());
              }}
            />
            <span className="option-label">{choice.label}</span>
            <span className="option-detail">{choice.detail}</span>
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
