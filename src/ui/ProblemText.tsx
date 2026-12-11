import type { JSX } from "react";

/** A problem, announced as it appears; nothing when there is none. */
export function ProblemText({
  text,
  id,
}: {
  readonly text: string | undefined;
  readonly id?: string | undefined;
}): JSX.Element | null {
  if (text === undefined) {
    return null;
  }
  return (
    <p id={id} className="dtaw-problem" role="alert">
      {text}
    </p>
  );
}
