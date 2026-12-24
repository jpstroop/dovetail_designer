import type { JSX } from "react";
import { useReducer } from "react";
import { useRef } from "react";
import { MessageBar } from "dtaw-common";
import type { StatusMessage } from "dtaw-common";
import { useDesignStorage } from "dtaw-common";
import { usePrintTitle } from "dtaw-common";
import type { Design } from "../core/design/design";
import { printTitle } from "../core/print/printTitle";
import { DESIGN_APP } from "./designs/designApp";
import { designerReducer } from "./state/designer";
import { DESIGNER_START } from "./state/designer";
import { welcomes } from "./state/designer";
import { StartDialog } from "./start/StartDialog";
import { NewDesign } from "./wizard/NewDesign";
import { AppHeader } from "./AppHeader";
import { DesignViews } from "./workspace/DesignViews";
import type { NewDesignHandle } from "./wizard/NewDesign";

/**
 * The dovetail designer: a 3D view, the dimensioned layout and the pin and tail table beside live
 * controls, every view derived from the design through the core. Designs are saved in this
 * browser with the file actions in the header; it opens the design open on the last visit, or
 * with none, offers a new design or a file, and shows the sample, untitled. A design whose views
 * fail to render says so instead of blanking the page, leaving the header to open another.
 */
export function DovetailDesigner(): JSX.Element {
  const [state, dispatch] = useReducer(designerReducer, DESIGNER_START);
  const wizard = useRef<NewDesignHandle>(null);
  const { design, message } = state;
  const storage = useDesignStorage({
    app: DESIGN_APP,
    document: design,
    setDocument: (next: Design) => {
      dispatch({ type: "open", design: next });
    },
  });
  const report = (next: StatusMessage): void => {
    dispatch({ type: "message", message: next });
  };
  const dismiss = (): void => {
    dispatch({ type: "message", message: undefined });
  };
  const startNew = (): void => {
    wizard.current?.open();
  };

  usePrintTitle(printTitle(design));

  return (
    <div className="dovetail-designer">
      <AppHeader storage={storage} onNew={startNew} />
      {storage.ready && <DesignViews state={state} dispatch={dispatch} onNew={startNew} />}
      <NewDesign
        ref={wizard}
        design={design}
        onFinish={(next, name) => storage.create(name, next)}
      />
      {welcomes(state, storage.ready, storage.id) && (
        <StartDialog storage={storage} onNew={startNew} onMessage={report} />
      )}
      <MessageBar message={message} onDismiss={dismiss} />
    </div>
  );
}
