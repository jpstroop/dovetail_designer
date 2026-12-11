import type { JSX } from "react";
import type { ReactNode } from "react";
import type { Ref } from "react";
import { useId } from "react";

/** A line under a dialog's heading, and whether it describes the dialog to assistive technology. */
export interface DialogHint {
  readonly text: string;
  readonly describes: boolean;
}

/**
 * A modal dialog's shell, opened through `ref`: a heading naming it, a button that closes it and
 * an optional hint, above its contents. With `pressOutsideCloses`, a press outside the panel closes
 * it too. Its ids are its own, so any number can share a page.
 */
export function Dialog({
  ref,
  className,
  title,
  closeLabel,
  hint,
  pressOutsideCloses,
  children,
}: {
  readonly ref: Ref<HTMLDialogElement>;
  readonly className: string;
  readonly title: string;
  readonly closeLabel: string;
  readonly hint?: DialogHint | undefined;
  readonly pressOutsideCloses: boolean;
  readonly children: ReactNode;
}): JSX.Element {
  const id = useId();
  const titleId = `${id}-title`;
  const hintId = `${id}-hint`;
  return (
    <dialog
      ref={ref}
      className={`dialog ${className}`}
      aria-labelledby={titleId}
      aria-describedby={hint?.describes === true ? hintId : undefined}
      onClick={(ev) => {
        if (pressOutsideCloses && ev.target === ev.currentTarget) {
          ev.currentTarget.close();
        }
      }}
    >
      <div className="dialog-body">
        <header className="dialog-head">
          <h2 id={titleId}>{title}</h2>
          <button
            type="button"
            className="button"
            onClick={(ev) => {
              ev.currentTarget.closest("dialog")?.close();
            }}
          >
            {closeLabel}
          </button>
        </header>
        {hint !== undefined && (
          <p id={hintId} className="hint">
            {hint.text}
          </p>
        )}
        {children}
      </div>
    </dialog>
  );
}
