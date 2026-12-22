import test from "node:test";
import assert from "node:assert/strict";
import { buildChartGeometry } from "../src/chartGeometry.js";

test("zero clicks produce a finite flat path at the padded bottom", () => {
  const result = buildChartGeometry([{ day: "2026-01-01", clicks: 0 }, { day: "2026-01-02", clicks: 0 }]);
  assert.match(result.path, /^M /);
  assert.equal(result.points[0].y, 152);
  assert.equal(result.points[1].y, 152);
  assert.doesNotMatch(result.path, /NaN|Infinity/);
});

test("one point produces a finite path and centered point", () => {
  const result = buildChartGeometry([{ day: "2026-01-01", clicks: 3 }]);
  assert.match(result.path, /^M .* L /);
  assert.equal(result.points[0].x, 300);
  assert.doesNotMatch(result.path, /NaN|Infinity/);
});

test("normal data produces a finite smooth path", () => {
  const result = buildChartGeometry([{ day: "2026-01-01", clicks: 2 }, { day: "2026-01-02", clicks: 9 }, { day: "2026-01-03", clicks: 5 }]);
  assert.match(result.path, / C /);
  assert.equal(result.max, 10);
  assert.doesNotMatch(result.path, /NaN|Infinity/);
});
