// Run: node --test test/   (Node >= 18, no dependencies)
const test = require("node:test");
const assert = require("node:assert/strict");
const R = require("../src/rules.js");

const NOW = new Date("2030-03-10T08:00:00"); // frozen clock for reproducibility
const base = (over) => ({ start: "2030-03-10T10:30", durationMin: 60, blocked: false, bookings: R.DEFAULT_BOOKINGS, now: NOW, ...over });

test("T1 valid free interval -> Available", () => {
  const r = R.checkAvailability(base({ start: "2030-03-10T13:30", durationMin: 60 }));
  assert.equal(r.available, true); assert.equal(r.reason, "OK_FREE");
});
test("T2 overlap with existing booking -> Unavailable", () => {
  const r = R.checkAvailability(base({ start: "2030-03-10T09:30", durationMin: 60 }));
  assert.equal(r.available, false); assert.equal(r.reason, "OVERLAP"); assert.match(r.message, /Study group A/);
});
test("T3 blocked room -> Unavailable", () => {
  const r = R.checkAvailability(base({ start: "2030-03-10T13:30", blocked: true }));
  assert.equal(r.available, false); assert.equal(r.reason, "ROOM_BLOCKED");
});
test("T4 duration = 0 -> validation error", () => {
  const r = R.checkAvailability(base({ durationMin: 0 }));
  assert.equal(r.available, false); assert.equal(r.reason, "ERR_DURATION_RANGE");
});
test("T5 duration = 121 -> validation error", () => {
  const r = R.checkAvailability(base({ durationMin: 121 }));
  assert.equal(r.available, false); assert.equal(r.reason, "ERR_DURATION_RANGE");
});
test("T6 past start time -> validation error", () => {
  const r = R.checkAvailability(base({ start: "2030-03-10T07:00" }));
  assert.equal(r.available, false); assert.equal(r.reason, "ERR_START_IN_PAST");
});
test("T7 adjacent non-overlapping interval -> Available", () => {
  // BK-1 ends 10:30, BK-2 starts 12:00 -> 10:30..12:00 touches both, overlaps neither
  const r = R.checkAvailability(base({ start: "2030-03-10T10:30", durationMin: 90 }));
  assert.equal(r.available, true); assert.equal(r.reason, "OK_FREE");
});
test("T8 booking data unchanged after checks", () => {
  const before = JSON.stringify(R.DEFAULT_BOOKINGS);
  for (const d of [0, 30, 60, 121]) R.checkAvailability(base({ durationMin: d }));
  R.checkAvailability(base({ start: "2030-03-10T09:30" }));
  assert.equal(JSON.stringify(R.DEFAULT_BOOKINGS), before);
  assert.equal(R.DEFAULT_BOOKINGS.length, 3);
  assert.ok(Object.isFrozen(R.DEFAULT_BOOKINGS));
});

// Extra robustness checks (beyond the 8 required cases)
test("X1 empty / non-numeric / fractional duration -> validation error", () => {
  for (const d of ["", "abc", 1.5, null]) {
    assert.equal(R.checkAvailability(base({ durationMin: d })).reason, "ERR_INVALID_DURATION", String(d));
  }
});
test("X2 invalid start -> validation error", () => {
  assert.equal(R.checkAvailability(base({ start: "" })).reason, "ERR_INVALID_START");
  assert.equal(R.checkAvailability(base({ start: "not-a-date" })).reason, "ERR_INVALID_START");
});
test("X3 duration = 120 boundary -> allowed", () => {
  assert.equal(R.checkAvailability(base({ start: "2030-03-10T17:00", durationMin: 120 })).available, true);
});
