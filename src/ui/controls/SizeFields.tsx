import type { JSX } from "react";
import { nothingProud } from "../../core/joint/joint";
import type { Units } from "../../core/units/length";
import { problemAt } from "../problem";
import type { DesignFieldsProps } from "./designFields";
import { NumberField } from "./NumberField";
import type { Segment } from "./Segmented";
import { Segmented } from "./Segmented";
import { lengthScale } from "./scales";
import { slopeScale } from "./scales";
import { SLIDERS } from "./sliders";

const UNIT_CHOICES: ReadonlyArray<Segment<Units>> = [
  { value: "in", label: "Inches" },
  { value: "mm", label: "Millimeters" },
];

/** Inches or millimeters, for reading and showing lengths. */
export function UnitsField({
  design,
  onChange,
}: Pick<DesignFieldsProps, "design" | "onChange">): JSX.Element {
  return (
    <Segmented
      label="Units"
      options={UNIT_CHOICES}
      value={design.units}
      onChange={(units) => {
        onChange({ ...design, units });
      }}
    />
  );
}

/** The joint's width, across the boards. */
export function WidthField({
  design,
  evaluation,
  onChange,
}: Pick<DesignFieldsProps, "design" | "evaluation" | "onChange">): JSX.Element {
  return (
    <NumberField
      label="Width"
      scale={lengthScale(design.units, SLIDERS.width)}
      value={design.width}
      onChange={(width) => {
        onChange({ ...design, width });
      }}
      problem={problemAt(evaluation, "width")}
    />
  );
}

/** The dovetails' slope. */
export function SlopeField({
  design,
  suggestions,
  evaluation,
  onChange,
}: DesignFieldsProps): JSX.Element {
  return (
    <NumberField
      label="Slope"
      scale={slopeScale(SLIDERS.slope)}
      value={design.slope ?? suggestions.slope}
      onChange={(slope) => {
        onChange({ ...design, slope });
      }}
      problem={problemAt(evaluation, "slope")}
    />
  );
}

/**
 * When the chamfer field shows: `needsProud` only while anything stands proud, setting the proud
 * to 0 dropping the chamfer; `keptWhileSet` also while the chamfer is set, whatever the proud.
 */
export type ChamferRule = "needsProud" | "keptWhileSet";

/**
 * How far the pins and tails stand proud, and the chamfer around their ends, for a joint where
 * something can stand proud, the chamfer shown by its {@link ChamferRule}.
 */
export function ProudFields({
  design,
  suggestions,
  evaluation,
  onChange,
  chamferRule,
}: DesignFieldsProps & { readonly chamferRule: ChamferRule }): JSX.Element | null {
  if (nothingProud(design.joint)) {
    return null;
  }
  const { units } = design;
  const proud = design.proud ?? suggestions.proud;
  const chamferNeedsProud = chamferRule === "needsProud";
  const chamfered = !chamferNeedsProud && design.chamfer !== undefined;
  return (
    <>
      <NumberField
        label="Proud"
        scale={lengthScale(units, SLIDERS.proud)}
        value={proud}
        onChange={(value) => {
          const dropped = chamferNeedsProud && value === 0;
          onChange({ ...design, proud: value, ...(dropped ? { chamfer: undefined } : {}) });
        }}
        problem={problemAt(evaluation, "proud")}
      />
      {(proud > 0 || chamfered) && (
        <NumberField
          label="Chamfer"
          scale={lengthScale(units, SLIDERS.chamfer)}
          value={design.chamfer}
          optional={{
            suggestion: suggestions.chamfer,
            onReset: () => {
              onChange({ ...design, chamfer: undefined });
            },
          }}
          onChange={(chamfer) => {
            onChange({ ...design, chamfer });
          }}
          problem={problemAt(evaluation, "chamfer")}
        />
      )}
    </>
  );
}
