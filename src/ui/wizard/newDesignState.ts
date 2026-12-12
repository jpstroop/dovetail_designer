import type { Design } from "../../core/design/design";
import type { WizardAction } from "../../core/wizard/wizardState";
import type { WizardState } from "../../core/wizard/wizardState";
import { startWizard } from "../../core/wizard/wizardState";
import { wizardReducer } from "../../core/wizard/wizardState";

/** A change to the New design dialog: the wizard started from a design, closed, or changed. */
export type NewDesignAction =
  WizardAction | { readonly type: "start"; readonly design: Design } | { readonly type: "close" };

/**
 * The New design dialog's wizard after an action: started afresh from a design, gone once closed,
 * or changed while open. A change with no wizard open leaves none.
 */
export function newDesignReducer(
  state: WizardState | undefined,
  action: NewDesignAction,
): WizardState | undefined {
  switch (action.type) {
    case "start":
      return startWizard(action.design);
    case "close":
      return undefined;
    case "design":
    case "name":
    case "go":
      return state === undefined ? undefined : wizardReducer(state, action);
  }
}
