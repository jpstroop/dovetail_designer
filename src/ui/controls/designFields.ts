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
