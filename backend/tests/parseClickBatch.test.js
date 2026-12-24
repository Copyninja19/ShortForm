const test = require("node:test");
const assert = require("node:assert/strict");
const { parseClickBatch } = require("../batch/parseClickBatch");

test("separates daily clicks and visitor timestamps", () => {
  const first = "2026-12-01T01:00:00.000Z";
  const last = "2026-12-02T02:00:00.000Z";
  const batch = parseClickBatch([
    "2026-12-01|abc", "2", "v|abc|visitor", `${first}|${last}`,
    "2026-12-02|abc", "3",
  ]);
  assert.deepEqual(batch.shortCodes, ["abc", "abc"]);
  assert.deepEqual(batch.days, ["2026-12-01", "2026-12-02"]);
  assert.deepEqual(batch.counts, [2, 3]);
  assert.deepEqual(batch.visitorCodes, ["abc"]);
  assert.deepEqual(batch.visitorIds, ["visitor"]);
  assert.deepEqual(batch.firstSeen, [first]);
  assert.deepEqual(batch.lastSeen, [last]);
});

test("accepts legacy pending fields using the supplied fallback time", () => {
  const fallback = "2026-12-03T00:00:00.000Z";
  const batch = parseClickBatch(["abc", "4", "v|abc|visitor", "2"], fallback);
  assert.deepEqual(batch.days, ["2026-12-03"]);
  assert.deepEqual(batch.firstSeen, [fallback]);
  assert.deepEqual(batch.lastSeen, [fallback]);
});
