import type { JSX } from "react";
import { useCallback } from "react";
import { useEffect } from "react";
import { useReducer } from "react";
import { useRef } from "react";
import { useState } from "react";
import { DesignStatus } from "dtaw-storage";
import { localStorageArea } from "dtaw-storage";
import { Toolbar } from "dtaw-storage";
import { useDesignStorage } from "dtaw-storage";
import type { Design } from "../core/design/design";
import { DesignName } from "./designs/DesignName";
import { DESIGN_APP } from "./designs/designApp";
import { printTitle } from "./export/printTitle";
import { Help } from "./help/Help";
import { designerReducer } from "./state/designer";
import { INITIAL_STATE } from "./state/designer";
import type { StatusMessage } from "./state/designer";
import { StartDialog } from "./start/StartDialog";
import { MessageBar } from "./status/MessageBar";
import type { Theme } from "./theme/theme";
import { loadTheme } from "./theme/theme";
import { saveTheme } from "./theme/theme";
import { ThemeToggle } from "./theme/ThemeToggle";
import { NewDesign } from "./wizard/NewDesign";
import { DesignBoundary } from "./workspace/DesignBoundary";
import { Workspace } from "./workspace/Workspace";
import type { NewDesignHandle } from "./wizard/NewDesign";

/**
 * The dovetail designer: a 3D view, the dimensioned layout and the pin and tail table beside live
 * controls, every view derived from the design through the core. Designs are saved in this
 * browser with the file actions in the header; it opens the design open on the last visit, or
 * with none, offers a new design or a file, and shows the sample, untitled. A design whose views
 * fail to render says so instead of blanking the page, leaving the header to open another.
 */
export function App(): JSX.Element {
  const [theme, setTheme] = useState<Theme>(() => loadTheme(localStorageArea));
  const [state, dispatch] = useReducer(designerReducer, INITIAL_STATE);
  const [welcome, setWelcome] = useState<boolean | undefined>(undefined);
  const wizard = useRef<NewDesignHandle>(null);
  const { design, shown, message, marking } = state;
  const storage = useDesignStorage({
    app: DESIGN_APP,
    document: design,
    setDocument: (next: Design) => {
      dispatch({ type: "open", design: next });
    },
  });
  if (storage.ready && welcome === undefined) {
    setWelcome(storage.id === undefined);
  }
  const report = (next: StatusMessage): void => {
    dispatch({ type: "message", message: next });
  };
  const dismiss = useCallback((): void => {
    dispatch({ type: "message", message: undefined });
  }, []);
  const startNew = (): void => {
    wizard.current?.open();
  };

  const pageTitle = printTitle(design);
  useEffect(() => {
    const title = document.title;
    const before = (): void => {
      document.title = pageTitle;
    };
    const after = (): void => {
      document.title = title;
    };
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return (): void => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
    };
  }, [pageTitle]);

  return (
    <div className="dovetail-designer" data-theme={theme}>
      <header className="header">
        <div className="header-title">
          <h1>Dovetail Designer</h1>
          {storage.ready && (
            <DesignStatus
              storage={storage}
              name={
                <DesignName
                  key={storage.id}
                  name={storage.name}
                  onRename={(name) => {
                    void storage.rename(name);
                  }}
                />
              }
            />
          )}
        </div>
        <div className="header-actions">
          <Toolbar storage={storage} onNew={startNew} />
          <Help />
          <ThemeToggle
            theme={theme}
            onChange={(next) => {
              setTheme(next);
              saveTheme(localStorageArea, next);
            }}
          />
        </div>
      </header>
      {storage.ready && (
        <DesignBoundary design={design} onNew={startNew}>
          <Workspace
            design={design}
            shown={shown}
            marking={marking}
            onChange={(next) => {
              dispatch({ type: "design", design: next });
            }}
            onMarking={(next) => {
              dispatch({ type: "marking", marking: next });
            }}
          />
        </DesignBoundary>
      )}
      <NewDesign
        ref={wizard}
        design={design}
        onFinish={(next, name) => storage.create(name, next)}
      />
      {welcome === true && <StartDialog storage={storage} onNew={startNew} onMessage={report} />}
      <MessageBar message={message} onDismiss={dismiss} />
    </div>
  );
}
