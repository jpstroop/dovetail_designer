import type { JSX } from "react";
import type { ReactNode } from "react";

/**
 * A small square drawing beside a control's text, hidden from assistive technology: its shapes
 * drawn on a `box` by `box` grid and shown `size` pixels square.
 */
export function Icon({
  className,
  box,
  size,
  children,
}: {
  readonly className: string;
  readonly box: number;
  readonly size: number;
  readonly children: ReactNode;
}): JSX.Element {
  return (
    <svg
      className={className}
      viewBox={`0 0 ${box} ${box}`}
      width={size}
      height={size}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}
