const ACCENTS = /[\u0300-\u036f]/g;

const OTHER_THAN_LETTERS_AND_DIGITS = /[^a-z0-9]+/g;

const END_HYPHENS = /^-+|-+$/g;

/**
 * The designer's name, used as the fallback file name and as the namespace its designs are kept
 * under.
 */
export const DESIGN_NAMESPACE = "dovetail-designer";

/**
 * The name a design's file is saved under, as the app downloads it: the design's name in
 * lowercase letters, digits and hyphens, as in `chest-corners.json`, or `dovetail-designer.json`
 * when nothing of the name is left.
 */
export function designFileName(name: string): string {
  const slug = name
    .normalize("NFKD")
    .replace(ACCENTS, "")
    .toLowerCase()
    .replace(OTHER_THAN_LETTERS_AND_DIGITS, "-")
    .replace(END_HYPHENS, "");
  return `${slug === "" ? DESIGN_NAMESPACE : slug}.json`;
}
