import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { markup } from "../../../src/core/drawing/markup";
import { markupText } from "../../../src/core/drawing/markup";

describe("markup", () => {
  it("holds nothing unless given content", () => {
    expect(markup("path", { d: "M 0,0" })).toEqual({
      tag: "path",
      attributes: { d: "M 0,0" },
      content: [],
    });
  });
});

describe("markupText", () => {
  it("writes an element with nothing inside as self-closing", () => {
    expect(markupText(markup("path", { class: "seam", "stroke-width": 0.5 }))).toBe(
      '<path class="seam" stroke-width="0.5"/>',
    );
  });

  it("writes text and elements inside, in order", () => {
    const group = markup("g", {}, [markup("text", { x: 1 }, ["1″"]), markup("rect", {})]);
    expect(markupText(group)).toBe('<g><text x="1">1″</text><rect/></g>');
  });

  it("escapes text and attribute values", () => {
    const text = markup("text", { "aria-label": 'Tom & "Jerry" <3' }, ['a < b & c > d "e"']);
    expect(markupText(text)).toBe(
      '<text aria-label="Tom &amp; &quot;Jerry&quot; &lt;3">a &lt; b &amp; c &gt; d "e"</text>',
    );
  });
});
