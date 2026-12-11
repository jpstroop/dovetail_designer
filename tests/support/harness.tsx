import type { JSX } from "react";
import { useMemo } from "react";
import { useState } from "react";
import type { Design } from "../../src/core/design/design";
import { suggestions } from "../../src/core/design/suggestions";
import { evaluate } from "../../src/core/evaluate";
import { ControlsPanel } from "../../src/ui/controls/ControlsPanel";
import type { DesignFieldsProps } from "../../src/ui/controls/designFieldsProps";

/** The controls panel over a design it keeps, reporting each change. */
export function Harness({
  start,
  onDesign,
}: {
  readonly start: Design;
  readonly onDesign: (design: Design) => void;
}): JSX.Element {
  const [design, setDesign] = useState(start);
  const evaluation = useMemo(() => evaluate(design), [design]);
  return (
    <ControlsPanel
      design={design}
      suggestions={suggestions(design, evaluation)}
      evaluation={evaluation}
      onChange={(next) => {
        setDesign(next);
        onDesign(next);
      }}
    />
  );
}

/** Any group of design fields over a design it keeps, reporting each change. */
export function FieldsHost({
  start,
  onDesign,
  fields,
}: {
  readonly start: Design;
  readonly onDesign: (design: Design) => void;
  readonly fields: (props: DesignFieldsProps) => JSX.Element | null;
}): JSX.Element {
  const [design, setDesign] = useState(start);
  const evaluation = useMemo(() => evaluate(design), [design]);
  return (
    fields({
      design,
      suggestions: suggestions(design, evaluation),
      evaluation,
      onChange: (next) => {
        setDesign(next);
        onDesign(next);
      },
    }) ?? <></>
  );
}
