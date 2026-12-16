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
 * it too. Escape closes only it, even when it was opened from another dialog. Its ids are its own,
 * so any number can share a page.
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
      className={`dtaw-dialog ${className}`}
      aria-labelledby={titleId}
      aria-describedby={hint?.describes === true ? hintId : undefined}
      onCancel={(ev) => {
        ev.stopPropagation();
      }}
      onClick={(ev) => {
        if (pressOutsideCloses && ev.target === ev.currentTarget) {
          ev.currentTarget.close();
        }
      }}
    >
      <div className="dtaw-dialog-body">
        <header className="dtaw-dialog-head">
          <h2 id={titleId} className="dtaw-dialog-title">
            {title}
          </h2>
          <button
            type="button"
            className="dtaw-button"
            onClick={(ev) => {
              ev.currentTarget.closest("dialog")?.close();
            }}
          >
            {closeLabel}
          </button>
        </header>
        {hint !== undefined && (
          <p id={hintId} className="dtaw-hint">
            {hint.text}
          </p>
        )}
        {children}
      </div>
    </dialog>
  );
}
