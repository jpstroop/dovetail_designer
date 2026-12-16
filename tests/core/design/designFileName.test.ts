import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { designFileName } from "../../../src/core/design/designFileName";
import { DESIGN_NAMESPACE } from "../../../src/core/design/designFileName";

describe("designFileName", () => {
  it.each([
    ["Chest corners", "chest-corners.json"],
    ["Blanket chest", "blanket-chest.json"],
    ["Café chest, No. 2", "cafe-chest-no-2.json"],
    ["Résumé box", "resume-box.json"],
    ["  --Drawer (walnut)!  ", "drawer-walnut.json"],
    ["ＢＯＸ ２", "box-2.json"],
    ["Through, 5 tails", "through-5-tails.json"],
  ])("names the file of a design named %j %j", (name, file) => {
    expect(designFileName(name)).toBe(file);
  });

  it.each(["", "   ", "日本", "—"])(
    "names the file after the designer when nothing of the name %j is left",
    (name) => {
      expect(designFileName(name)).toBe("dovetail-designer.json");
    },
  );

  it("keeps the designs under the designer's name", () => {
    expect(DESIGN_NAMESPACE).toBe("dovetail-designer");
  });
});
