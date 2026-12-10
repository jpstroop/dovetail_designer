import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { uniqueName } from "../../../src/ui/state/uniqueName";

describe("uniqueName", () => {
  it("keeps a free name and numbers a taken one", () => {
    expect(uniqueName("Box", [])).toBe("Box");
    expect(uniqueName("Box", ["Box"])).toBe("Box (2)");
    expect(uniqueName("Box", ["Box", "Box (2)", "Box (3)"])).toBe("Box (4)");
  });

  it("numbers a taken name that is already numbered afresh", () => {
    expect(uniqueName("Box (2)", ["Box"])).toBe("Box (2)");
    expect(uniqueName("Box (2)", ["Box", "Box (2)"])).toBe("Box (3)");
    expect(uniqueName("Box (3)", ["Box", "Box (2)", "Box (3)"])).toBe("Box (4)");
    expect(uniqueName("Box (2)", ["Box (2)"])).toBe("Box (3)");
    expect(uniqueName("Box (12)", ["Box", "Box (12)"])).toBe("Box (2)");
    expect(uniqueName("Box(2)", ["Box(2)"])).toBe("Box(2) (2)");
  });
});
