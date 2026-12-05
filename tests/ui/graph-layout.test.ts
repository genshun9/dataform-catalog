import { describe, expect, it } from "vitest";
import { nodeWidth, packShelves, shiftToReveal } from "../../src/ui/utils/graph-layout.js";

describe("nodeWidth", () => {
  it("counts a full-width character as two", () => {
    expect(nodeWidth("予算", "full")).toBe(nodeWidth("abcd", "full"));
  });

  it("never goes below the minimum width", () => {
    expect(nodeWidth("a", "mini")).toBe(60);
  });
});

describe("packShelves", () => {
  const box = { w: 100, h: 50 };

  it("puts boxes side by side while they fit, then starts a new shelf", () => {
    // 面積から決まる棚の幅は約 325。3つ目までは収まり、4つ目で次の段へ送られる
    expect(packShelves([box, box, box, box], 4, 10)).toEqual([
      { x: 0, y: 0 },
      { x: 110, y: 0 },
      { x: 220, y: 0 },
      { x: 0, y: 60 },
    ]);
  });

  it("makes the shelf at least as wide as the widest box", () => {
    expect(packShelves([{ w: 1000, h: 10 }], 0.01, 10)).toEqual([{ x: 0, y: 0 }]);
  });

  it("returns nothing for no boxes", () => {
    expect(packShelves([], 1, 10)).toEqual([]);
  });
});

describe("shiftToReveal", () => {
  const cover = { left: 600, top: 0, right: 900, bottom: 300 };

  it("does not move a target the cover leaves visible", () => {
    expect(shiftToReveal({ left: 100, top: 100, right: 200, bottom: 150 }, cover, 24)).toEqual({ x: 0, y: 0 });
  });

  it("moves a covered target the shorter way out, left or down", () => {
    expect(shiftToReveal({ left: 580, top: 100, right: 680, bottom: 150 }, cover, 24)).toEqual({ x: -104, y: 0 });
    expect(shiftToReveal({ left: 700, top: 260, right: 800, bottom: 310 }, cover, 24)).toEqual({ x: 0, y: 64 });
  });
});
