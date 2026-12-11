/** A problem with a document or design: a message for the user and the field at fault. */
export interface FieldProblem {
  readonly message: string;
  /** The field at fault, as a path such as `layout.pin_width`, when there is one. */
  readonly field: string | undefined;
}

/** A problem as text, the field at fault before the message: `layout.pin_width: must be …`. */
export function problemText({ message, field }: FieldProblem): string {
  return field === undefined ? message : `${field}: ${message}`;
}

/** The path of `field` inside the object at `path`, or `path` itself when there is no field. */
export function joinPath(path: string, field: string | undefined): string | undefined {
  if (field === undefined) {
    return path === "" ? undefined : path;
  }
  return path === "" ? field : `${path}.${field}`;
}
