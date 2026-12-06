import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { StoreError } from "../../../src/ui/state/designStore";
import { OPEN_DESIGN_KEY } from "../../../src/ui/state/openDesign";
import { loadOpenId } from "../../../src/ui/state/openDesign";
import { saveOpenId } from "../../../src/ui/state/openDesign";
import { memoryStorage } from "./memoryStorage";

describe("the open design's id", () => {
  it("is remembered between visits", () => {
    const storage = memoryStorage();
    expect(loadOpenId(storage)).toBeUndefined();
    saveOpenId(storage, "id-1");
    expect(storage.items.get(OPEN_DESIGN_KEY)).toBe("id-1");
    expect(loadOpenId(storage)).toBe("id-1");
  });

  it("reports blocked storage", () => {
    const storage = memoryStorage();
    storage.refuse("SecurityError");
    expect(() => loadOpenId(storage)).toThrow(StoreError);
    expect(() => {
      saveOpenId(storage, "id-1");
    }).toThrow(StoreError);
  });
});
