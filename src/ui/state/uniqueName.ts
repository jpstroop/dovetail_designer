const NUMBERED = / \(\d+\)$/;

/**
 * A name not among those taken: the name itself, or the name with the first free number after it,
 * as in "Box (2)". A taken name already numbered is numbered afresh, so "Box (2)" becomes
 * "Box (3)" rather than "Box (2) (2)".
 */
export function uniqueName(name: string, taken: ReadonlyArray<string>): string {
  const used = new Set(taken);
  if (!used.has(name)) return name;
  const base = name.replace(NUMBERED, "");
  let count = 2;
  while (used.has(`${base} (${count})`)) count += 1;
  return `${base} (${count})`;
}
