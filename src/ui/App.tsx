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
import { FileActions } from "./export/FileActions";
import { PrintTemplate } from "./export/PrintTemplate";
import { Help } from "./help/Help";
import { generalProblem } from "./problem";
import { designerReducer } from "./state/designer";
import { initialState } from "./state/designer";
import { loadDesign } from "./state/designStorage";
import { saveDesign } from "./state/designStorage";
import { StartDialog } from "./start/StartDialog";
import { useLastFitted } from "./state/lastFitted";
import { PinTable } from "./summary/PinTable";
import type { Theme } from "./theme/theme";
import { loadTheme } from "./theme/theme";
import { saveTheme } from "./theme/theme";
import { ThemeToggle } from "./theme/ThemeToggle";
import { CornerView } from "./view3d/CornerView";
import { NewDesign } from "./wizard/NewDesign";
import type { NewDesignHandle } from "./wizard/NewDesign";

const MESSAGE_MS = 6000;

/**
 * The dovetail designer: a 3D view, the dimensioned layout and the pin and tail table beside live
 * controls, every view derived from the design through the core. With no design saved in this
 * browser, it opens offering a new design or a design file.
 */
export function App(): JSX.Element {
  const [theme, setTheme] = useState<Theme>(() => loadTheme(window.localStorage));
  const [saved] = useState(() => loadDesign(window.localStorage));
  const [state, dispatch] = useReducer(designerReducer, saved, initialState);
  const wizard = useRef<NewDesignHandle>(null);
  const { design, message, marking } = state;
  const evaluation = useMemo(() => evaluate(design), [design]);
  const offered = useMemo(() => suggestions(design), [design]);
  const fitted = useLastFitted(evaluation);
  const json = useMemo(() => serializeDocument(design), [design]);
  const figure = useMemo(
    () =>
      fitted === undefined ? undefined : layoutFigure(fitted.view, fitted.dimensions, marking),
    [fitted, marking],
  );
  const works = evaluation.kind === "fitted";
  const problem = generalProblem(evaluation);

  useEffect(() => {
    saveDesign(window.localStorage, json);
  }, [json]);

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

  useEffect(() => {
    if (message === undefined) return;
    const timer = setTimeout(() => {
      dispatch({ type: "message", message: undefined });
    }, MESSAGE_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [message]);

  return (
    <div className="dovetail-designer" data-theme={theme}>
      <header className="header">
        <h1>Dovetail Designer</h1>
        <div className="header-actions">
          <NewDesign
            ref={wizard}
            design={design}
            onFinish={(next) => {
              dispatch({ type: "design", design: next });
              dispatch({ type: "message", message: { text: "New design ready.", error: false } });
            }}
          />
          <FileActions design={design} json={json} works={works} dispatch={dispatch} />
          <ThemeToggle
            theme={theme}
            onChange={(next) => {
              setTheme(next);
              saveTheme(window.localStorage, next);
            }}
          />
          <Help />
        </div>
      </header>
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
      {fitted !== undefined && figure !== undefined && (
        <PrintTemplate figure={figure} lines={fitted.summary.lines} units={fitted.design.units} />
      )}
      {saved === undefined && (
        <StartDialog
          onNew={() => {
            wizard.current?.open();
          }}
          dispatch={dispatch}
        />
      )}
      <p className={`status ${message?.error === true ? "level-err" : "level-ok"}`} role="status">
        {message?.text}
      </p>
    </div>
  );
}
