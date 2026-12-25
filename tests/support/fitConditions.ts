/** The selector of the designer, which sets the page's font. */
export const DESIGNER = ".dovetail-designer";

/** The selector of the element under the header. */
export const WORKSPACE = ".workspace";

/**
 * The page's own font, the generic families a browser may put in its place, and a wide sans-serif
 * that a phone or a Linux machine may use.
 */
export const FONTS = [
  undefined,
  "sans-serif",
  "serif",
  "monospace",
  'Verdana, "DejaVu Sans", sans-serif',
] as const;

/** Phone widths, in CSS pixels, from the narrowest in use to a large Android phone. */
export const PHONE_WIDTHS = [320, 375, 412] as const;
