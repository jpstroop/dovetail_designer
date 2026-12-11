import type { JSX } from "react";
import { useCallback } from "react";
import { useReducer } from "react";
import { useRef } from "react";
import { localStorageArea } from "dtaw-storage";
import { useDesignStorage } from "dtaw-storage";
import type { Design } from "../core/design/design";
import { DESIGN_APP } from "./designs/designApp";
import { designerReducer } from "./state/designer";
import { designerStart } from "./state/designer";
import { welcomes } from "./state/designer";
import type { StatusMessage } from "./state/designer";
import { StartDialog } from "./start/StartDialog";
import { MessageBar } from "./status/MessageBar";
import { loadTheme } from "./theme/theme";
import { saveTheme } from "./theme/theme";
import { NewDesign } from "./wizard/NewDesign";
import { AppHeader } from "./AppHeader";
import { usePrintTitle } from "./export/usePrintTitle";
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
  const [state, dispatch] = useReducer(designerReducer, localStorageArea, (area) =>
    designerStart(loadTheme(area)),
  );
  const wizard = useRef<NewDesignHandle>(null);
  const { design, message, theme } = state;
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
  const dismiss = useCallback((): void => {
    dispatch({ type: "message", message: undefined });
  }, []);
  const startNew = (): void => {
    wizard.current?.open();
  };

  usePrintTitle(design);

  return (
    <div className="dovetail-designer" data-theme={theme}>
      <AppHeader
        storage={storage}
        theme={theme}
        onNew={startNew}
        onTheme={(next) => {
          dispatch({ type: "theme", theme: next });
          saveTheme(localStorageArea, next);
        }}
      />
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
