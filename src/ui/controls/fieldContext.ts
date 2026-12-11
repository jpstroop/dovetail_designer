import { createContext } from "react";
import { useContext } from "react";
import type { Design } from "../../core/design/design";
import type { Suggestions } from "../../core/design/suggestions";
import type { Evaluation } from "../../core/evaluate";

/**
 * What a group of design fields takes: the design, its suggestions and evaluation, and a setter.
 */
export interface DesignFieldsProps {
  readonly design: Design;
  readonly suggestions: Suggestions;
  readonly evaluation: Evaluation;
  readonly onChange: (design: Design) => void;
}

/**
 * A prefix for the ids of the fields inside it, so the same fields can show in two places on the
 * page, such as the controls and the New design dialog, without their ids clashing.
 */
export const FieldScope = createContext("");

/** A field's id inside the nearest {@link FieldScope}. */
export function useFieldId(id: string): string {
  return `${useContext(FieldScope)}${id}`;
}
