import type { JSX } from "react";
import type { ReactNode } from "react";
import { useId } from "react";
import { useState } from "react";
import { Icon } from "../Icon";

/**
 * One section of the controls in a panel of its own. Its heading is a button that shows and hides
 * the fields. It starts open, and opens again when the design fails on a field inside it.
 */
export function ControlSection({
  title,
  failing,
  children,
}: {
  readonly title: string;
  readonly failing: boolean;
  readonly children: ReactNode;
}): JSX.Element {
  const [open, setOpen] = useState(true);
  const [failed, setFailed] = useState(failing);
  if (failing !== failed) {
    setFailed(failing);
    if (failing) {
      setOpen(true);
    }
  }
  const id = useId();
  const headingId = `${id}-heading`;
  const bodyId = `${id}-body`;
  return (
    <section className="dtaw-panel section" aria-labelledby={headingId}>
      <h2 id={headingId} className="dtaw-heading">
        <button
          type="button"
          className="section-toggle"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={() => {
            setOpen(!open);
          }}
        >
          <Icon className="chevron" box={12} size={12}>
            <path
              d="M2 4l4 4 4-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Icon>
          {title}
        </button>
      </h2>
      <div id={bodyId} className="group section-body" hidden={!open}>
        {children}
      </div>
    </section>
  );
}
