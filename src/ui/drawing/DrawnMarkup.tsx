import { createElement } from "react";
import type { JSX } from "react";
import type { ReactNode } from "react";
import type { Markup } from "../../core/drawing/markup";

function propName(name: string): string {
  if (name === "class") {
    return "className";
  }
  if (name.startsWith("aria-")) {
    return name;
  }
  return name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
}

function drawn(item: Markup | string, key: number): ReactNode {
  if (typeof item === "string") {
    return item;
  }
  const props = Object.fromEntries(
    Object.entries(item.attributes).map(([name, value]) => [propName(name), value]),
  );
  return createElement(item.tag, { ...props, key }, ...item.content.map(drawn));
}

/** SVG elements given as markup, drawn as they are. */
export function DrawnMarkup({ markup }: { readonly markup: ReadonlyArray<Markup> }): JSX.Element {
  return <>{markup.map(drawn)}</>;
}
