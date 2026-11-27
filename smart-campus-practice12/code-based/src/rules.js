/**
 * Smart Campus Room Availability Checker — deterministic rule engine.
 * Pure functions only: no DOM, no network, no Date.now() inside rules.
 * The caller passes `now` so tests are reproducible.
 *
 * Contract
 *   input : { start: Date|string, durationMin: number, blocked: boolean, bookings: Booking[], now: Date }
 *   output: { available: boolean, reason: ReasonCode, message: string }
 */

const MAX_DURATION_MIN = 120;

const REASON = Object.freeze({
  OK_FREE: "OK_FREE",
  ERR_INVALID_START: "ERR_INVALID_START",
  ERR_START_IN_PAST: "ERR_START_IN_PAST",
  ERR_INVALID_DURATION: "ERR_INVALID_DURATION",
  ERR_DURATION_RANGE: "ERR_DURATION_RANGE",
  ROOM_BLOCKED: "ROOM_BLOCKED",
  OVERLAP: "OVERLAP",
});

// Fictional data only (AC5: never mutated). Room "B-204 (fictional)".
const DEFAULT_BOOKINGS = Object.freeze([
  Object.freeze({ id: "BK-1", title: "Study group A", start: "2030-03-10T09:00:00", end: "2030-03-10T10:30:00" }),
  Object.freeze({ id: "BK-2", title: "Robotics club", start: "2030-03-10T12:00:00", end: "2030-03-10T13:00:00" }),
  Object.freeze({ id: "BK-3", title: "Exam prep", start: "2030-03-10T15:00:00", end: "2030-03-10T17:00:00" }),
]);

// ---------- 1. Validation (AC1, AC2, AC6) ----------
function validate({ start, durationMin, now }) {
  const startDate = start instanceof Date ? start : new Date(start);
  if (start === "" || start == null || Number.isNaN(startDate.getTime())) {
    return { ok: false, reason: REASON.ERR_INVALID_START, message: "Please enter a valid start date and time." };
  }
  if (startDate.getTime() <= now.getTime()) {
    return { ok: false, reason: REASON.ERR_START_IN_PAST, message: "Start time must be in the future." };
  }
  if (durationMin === "" || durationMin == null || typeof durationMin === "boolean" ||
      !Number.isFinite(Number(durationMin)) || !Number.isInteger(Number(durationMin))) {
    return { ok: false, reason: REASON.ERR_INVALID_DURATION, message: "Duration must be a whole number of minutes." };
  }
  const d = Number(durationMin);
  if (d <= 0 || d > MAX_DURATION_MIN) {
    return { ok: false, reason: REASON.ERR_DURATION_RANGE, message: `Duration must be between 1 and ${MAX_DURATION_MIN} minutes.` };
  }
  return { ok: true, startDate, durationMin: d };
}

// ---------- 2. Availability calculation (AC3, AC4) ----------
// Half-open intervals [start, end): adjacent bookings do NOT overlap (T7).
function overlaps(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && bStart < aEnd;
}

function checkAvailability(input) {
  const v = validate(input);
  if (!v.ok) return { available: false, reason: v.reason, message: v.message };

  if (input.blocked === true) {
    return { available: false, reason: REASON.ROOM_BLOCKED, message: "Unavailable: the room is blocked (maintenance/closed)." };
  }

  const s = v.startDate.getTime();
  const e = s + v.durationMin * 60_000;
  const clash = (input.bookings || []).find((b) =>
    overlaps(s, e, new Date(b.start).getTime(), new Date(b.end).getTime()));
  if (clash) {
    return { available: false, reason: REASON.OVERLAP,
      message: `Unavailable: overlaps "${clash.title}" (${fmt(clash.start)}–${fmt(clash.end)}).` };
  }
  return { available: true, reason: REASON.OK_FREE, message: "Available: the room is free for the selected interval." };
}

function fmt(iso) {
  return String(iso).slice(11, 16);
}

const api = { MAX_DURATION_MIN, REASON, DEFAULT_BOOKINGS, validate, overlaps, checkAvailability };
if (typeof module !== "undefined" && module.exports) module.exports = api;
if (typeof window !== "undefined") window.SmartCampusRules = api;
