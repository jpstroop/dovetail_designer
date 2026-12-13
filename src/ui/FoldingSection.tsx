import type { JSX } from "react";
import type { ReactNode } from "react";
import { useId } from "react";
import { useState } from "react";
import { Icon } from "./Icon";

/**
 * A section in a panel of its own whose heading is a button that folds and unfolds everything
 * below it. It starts open, or folded while the media query `foldedOn` matches, and opens again
 * when `failing` turns true, as when the design fails on a field inside it. It is a region named
 * by its heading, or by `label` when given, and `className` adds classes of its own. Its `tools`,
 * when given, sit in a row beside the heading and fold away with the rest. Its `notice`, when
 * given, stays under the heading whether the section is folded or not.
 */
export function FoldingSection({
  title,
  label,
  className,
  failing = false,
  foldedOn,
  tools,
  notice,
  children,
}: {
  readonly title: string;
  readonly label?: string;
  readonly className?: string;
  readonly failing?: boolean;
  readonly foldedOn?: string;
  readonly tools?: ReactNode;
  readonly notice?: ReactNode;
  readonly children: ReactNode;
}): JSX.Element {
  const [open, setOpen] = useState(
    () => foldedOn === undefined || !window.matchMedia(foldedOn).matches,
  );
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
  const classes = tools === undefined ? "dtaw-panel section" : "dtaw-panel section with-tools";
  return (
    <section
      className={className === undefined ? classes : `${classes} ${className}`}
      aria-labelledby={label === undefined ? headingId : undefined}
      aria-label={label}
    >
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
      {notice}
      <div id={bodyId} className="group section-body" hidden={!open}>
        {tools !== undefined && <div className="actions">{tools}</div>}
        {children}
      </div>
    </section>
  );
}
