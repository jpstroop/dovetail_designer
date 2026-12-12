/**
 * An SVG element as plain data: its tag, its attributes under their SVG names, and what it holds,
 * text or more elements, in order.
 */
export interface Markup {
  readonly tag: string;
  readonly attributes: Readonly<Record<string, string | number>>;
  readonly content: ReadonlyArray<Markup | string>;
}

/** An element of the given tag, attributes and content. */
export function markup(
  tag: string,
  attributes: Readonly<Record<string, string | number>>,
  content: ReadonlyArray<Markup | string> = [],
): Markup {
  return { tag, attributes, content };
}

function escapedText(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function escapedValue(value: string | number): string {
  return escapedText(String(value)).replaceAll('"', "&quot;");
}

/** An element written out as SVG text, with its text and attribute values escaped. */
export function markupText({ tag, attributes, content }: Markup): string {
  const written = Object.entries(attributes)
    .map(([name, value]) => ` ${name}="${escapedValue(value)}"`)
    .join("");
  const opening = `<${tag}${written}`;
  if (content.length === 0) {
    return `${opening}/>`;
  }
  const inner = content
    .map((item) => (typeof item === "string" ? escapedText(item) : markupText(item)))
    .join("");
  return `${opening}>${inner}</${tag}>`;
}
