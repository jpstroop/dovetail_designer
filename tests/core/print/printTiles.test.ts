import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { printTiles } from "../../../src/core/print/printTiles";
import { CONFIG } from "../../../src/core/config";

describe("printTiles", () => {
  it("keeps a figure that fits on one page, without marks", () => {
    const box = { x: -10, y: -20, width: 100, height: 120 };
    const tiling = printTiles(box);
    expect(tiling.tiles).toEqual([{ row: 0, column: 0, box }]);
    expect(tiling.marks).toEqual({ lines: [], crosses: [] });
  });

  it("tiles a big figure across overlapping pages with crosses along each overlap", () => {
    const box = { x: 0, y: 0, width: 300, height: 500 };
    const tiling = printTiles(box);
    expect(tiling.columns).toBe(2);
    expect(tiling.rows).toBe(3);
    expect(tiling.tiles).toHaveLength(6);
    const [first, second] = tiling.tiles;
    expect(first?.box).toEqual({
      x: 0,
      y: 0,
      width: CONFIG.print.area.width,
      height: CONFIG.print.area.height,
    });
    expect(second?.box.x).toBeCloseTo(CONFIG.print.area.width - CONFIG.print.overlap);
    expect(tiling.tiles.at(-1)?.box.y).toBeCloseTo(
      2 * (CONFIG.print.area.height - CONFIG.print.overlap),
    );
    expect(tiling.marks.lines).toHaveLength(1 + 2);
    const seam = CONFIG.print.area.width - CONFIG.print.overlap / 2;
    expect(tiling.marks.lines[0]?.[0]).toBeCloseTo(seam);
    expect(tiling.marks.crosses.length).toBeGreaterThan(3);
    for (const [x, y] of tiling.marks.crosses) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(500);
    }
  });

  it("puts one cross on each seam of a short figure", () => {
    const tiling = printTiles({ x: 0, y: 0, width: 300, height: 20 });
    expect(tiling.marks.crosses).toEqual([
      [CONFIG.print.area.width - CONFIG.print.overlap / 2, 10],
    ]);
  });
});
