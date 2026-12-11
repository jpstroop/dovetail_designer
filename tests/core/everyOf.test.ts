import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { everyOf } from "../../src/core/everyOf";

describe("everyOf", () => {
  it("gives back the list it is given, in order", () => {
    const list = ["b", "a"] as const;
    expect(everyOf<"a" | "b">()(list)).toBe(list);
  });
});
