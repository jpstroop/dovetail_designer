import type { JSX } from "react";
import { useEffect } from "react";
import { useMemo } from "react";
import { useReducer } from "react";
import { useRef } from "react";
import { useState } from "react";
import { suggestions } from "../core/design/suggestions";
import { serializeDocument } from "../core/document/writeDocument";
import { evaluate } from "../core/evaluate";
import { ControlsPanel } from "./controls/ControlsPanel";
import { LayoutDrawing } from "./drawing/LayoutDrawing";
import { layoutFigure } from "./drawing/layoutFigure";
import { printTitle } from "./export/download";
import { PrintTemplate } from "./export/PrintTemplate";
import { Help } from "./help/Help";
import { generalProblem } from "./problem";
import { DesignName } from "./designs/DesignName";
import type { DesignNameHandle } from "./designs/DesignName";
import { MyDesigns } from "./designs/MyDesigns";
import { designerReducer } from "./state/designer";
import { INITIAL_STATE } from "./state/designer";
import type { StatusMessage } from "./state/designer";
import { StartDialog } from "./start/StartDialog";
import { MessageBar } from "./status/MessageBar";
import { useLastFitted } from "./state/lastFitted";
import { localDesignStore } from "./state/localDesignStore";
import { useSavedDesigns } from "./state/savedDesigns";
import { PinTable } from "./summary/PinTable";
import type { Theme } from "./theme/theme";
import { loadTheme } from "./theme/theme";
import { saveTheme } from "./theme/theme";
import { ThemeToggle } from "./theme/ThemeToggle";
import { CornerView } from "./view3d/CornerView";
import { NewDesign } from "./wizard/NewDesign";
import type { NewDesignHandle } from "./wizard/NewDesign";

/**
 * The dovetail designer: a 3D view, the dimensioned layout and the pin and tail table beside live
 * controls, every view derived from the design through the core. Designs are saved in this
 * browser as they change; it opens the one last worked on, or with none saved, offers a new
 * design or a file, and shows the sample until it changes.
 */
export function App(): JSX.Element {
  const [theme, setTheme] = useState<Theme>(() => loadTheme(window.localStorage));
  const [store] = useState(() => localDesignStore(window.localStorage));
  const [state, dispatch] = useReducer(designerReducer, INITIAL_STATE);
  const wizard = useRef<NewDesignHandle>(null);
  const nameField = useRef<DesignNameHandle>(null);
  const { design, message, marking } = state;
  const evaluation = useMemo(() => evaluate(design), [design]);
  const offered = useMemo(() => suggestions(design), [design]);
  const json = useMemo(() => serializeDocument(design), [design]);
  const report = (next: StatusMessage): void => {
    dispatch({ type: "message", message: next });
  };
  const designs = useSavedDesigns({
    store,
    storage: window.localStorage,
    design,
    json,
    setDesign: (next) => {
      dispatch({ type: "design", design: next });
    },
    report,
  });
  const fitted = useLastFitted(evaluation, designs.shown);
  const figure = useMemo(
    () =>
      fitted === undefined ? undefined : layoutFigure(fitted.view, fitted.dimensions, marking),
    [fitted, marking],
  );
  const works = evaluation.kind === "fitted";
  const problem = designs.problem ?? generalProblem(evaluation);
  const openFile = (text: string, fileName: string): void => {
    void designs.openFile(text, fileName).then(({ message: outcome }) => {
      if (outcome !== undefined) report(outcome);
    });
  };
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
    return () => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
    };
  }, [pageTitle]);

  return (
    <div className="dovetail-designer" data-theme={theme}>
      <header className="header">
        <div className="header-title">
          <h1>Dovetail Designer</h1>
          {designs.ready && (
            <DesignName
              ref={nameField}
              name={designs.name}
              saving={designs.saving}
              onRename={(name) => {
                void designs.renameOpen(name);
              }}
            />
          )}
        </div>
        <div className="header-actions">
          <button type="button" className="button" onClick={startNew}>
            New design
          </button>
          <button
            type="button"
            className="button"
            onClick={() => {
              void designs.saveAsNew().then((name) => {
                if (name !== undefined) nameField.current?.rename(name);
              });
            }}
          >
            Save as new
          </button>
          <MyDesigns designs={designs} onNew={startNew} />
          <Help />
          <ThemeToggle
            theme={theme}
            onChange={(next) => {
              setTheme(next);
              saveTheme(window.localStorage, next);
            }}
          />
        </div>
      </header>
      {designs.ready && (
        <div className="workspace">
          <main className={works ? "views" : "views stale"}>
            {fitted === undefined || figure === undefined ? (
              <div className="panel empty">
                <p>Nothing to show until the design works.</p>
                {problem !== undefined && (
                  <p className="problem" role="alert">
                    {problem}
                  </p>
                )}
              </div>
            ) : (
              <>
                <CornerView corner={fitted.corner} problem={problem} />
                <LayoutDrawing
                  figure={figure}
                  printable={works}
                  onMarking={(next) => {
                    dispatch({ type: "marking", marking: next });
                  }}
                />
                <section className="panel" aria-labelledby="pins-heading">
                  <h2 id="pins-heading" className="heading">
                    Pins and tails
                  </h2>
                  <PinTable summary={fitted.summary} units={fitted.design.units} />
                </section>
              </>
            )}
          </main>
          <ControlsPanel
            design={design}
            suggestions={offered}
            evaluation={evaluation}
            onChange={(next) => {
              dispatch({ type: "design", design: next });
            }}
          />
        </div>
      )}
      {designs.ready && fitted !== undefined && figure !== undefined && (
        <PrintTemplate figure={figure} lines={fitted.summary.lines} units={fitted.design.units} />
      )}
      <NewDesign
        ref={wizard}
        design={design}
        onFinish={(next, name) => {
          void designs.create(next, name).then(() => {
            report({ text: "New design ready.", error: false });
          });
        }}
      />
      {designs.starts > 0 && (
        <StartDialog key={designs.starts} onNew={startNew} onOpen={openFile} onMessage={report} />
      )}
      <MessageBar
        message={message}
        onDismiss={() => {
          dispatch({ type: "message", message: undefined });
        }}
      />
    </div>
  );
}
