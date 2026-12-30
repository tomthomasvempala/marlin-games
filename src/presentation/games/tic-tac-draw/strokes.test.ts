import { describe, expect, it } from "vitest";
import { TicTacDraw } from "@/domain/games/tic-tac-draw/TicTacDraw";
import { MAX_POINTS_PER_STROKE } from "@/domain/games/tic-tac-draw/TicTacDrawState";
import { simplifyStroke, strokePath, type Point } from "./strokes";

describe("simplifyStroke", () => {
  it("collapses a straight line to its endpoints", () => {
    const line: Point[] = Array.from({ length: 50 }, (_, i) => ({ x: 100 + i * 10, y: 300 }));
    expect(simplifyStroke(line)).toEqual([100, 300, 590, 300]);
  });

  it("keeps the shape of a curve", () => {
    const circle: Point[] = Array.from({ length: 200 }, (_, i) => {
      const angle = (i / 199) * Math.PI * 2;
      return { x: 500 + Math.cos(angle) * 200, y: 500 + Math.sin(angle) * 200 };
    });
    const flat = simplifyStroke(circle);
    expect(flat.length / 2).toBeGreaterThan(8);
    expect(flat.length / 2).toBeLessThanOrEqual(MAX_POINTS_PER_STROKE);
  });

  it("caps very long scribbles", () => {
    const scribble: Point[] = Array.from({ length: 2000 }, (_, i) => ({
      x: 500 + Math.sin(i / 3) * 400,
      y: (i / 2000) * 1000,
    }));
    expect(simplifyStroke(scribble).length / 2).toBeLessThanOrEqual(MAX_POINTS_PER_STROKE);
  });

  it("clamps to the canvas and rounds to integers", () => {
    expect(simplifyStroke([{ x: -20.4, y: 10.6 }, { x: 1200, y: 999.5 }])).toEqual([0, 11, 1000, 1000]);
  });

  it("keeps a tap as a single point", () => {
    expect(simplifyStroke([{ x: 10, y: 10 }, { x: 10.2, y: 9.9 }])).toEqual([10, 10]);
  });

  it("always produces a stroke the rules accept", () => {
    const game = new TicTacDraw();
    const start = game.start([
      { id: "a", displayName: "A" },
      { id: "b", displayName: "B" },
    ]);
    const wild: Point[] = Array.from({ length: 500 }, (_, i) => ({ x: Math.sin(i) * 1500, y: Math.cos(i * 1.7) * 1500 }));
    const outcome = game.applyAction(start, "a", { type: "draw", stroke: { id: "w", points: simplifyStroke(wild) } });
    expect(outcome.ok).toBe(true);
  });
});

describe("strokePath", () => {
  it("draws dots, segments and smooth curves", () => {
    expect(strokePath([])).toBe("");
    expect(strokePath([5, 6])).toBe("M5 6l0.01 0");
    expect(strokePath([0, 0, 10, 10])).toBe("M0 0L10 10");
    expect(strokePath([0, 0, 10, 0, 10, 10])).toBe("M0 0Q10 0 10 5L10 10");
  });
});
