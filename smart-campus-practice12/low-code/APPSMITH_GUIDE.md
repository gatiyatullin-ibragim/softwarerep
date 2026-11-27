# Low-code track — Appsmith (free cloud plan)

> Status: **TO BE BUILT BY THE STUDENT.** Nothing in this folder has been run on Appsmith yet.
> Fill the observed results in `REPORT.md` only after you actually run each case. Do not buy any plan.

Time each phase with a stopwatch and write it down: **setup / implementation / debugging / testing**.

## 1. Setup (start timer "setup")
1. Go to https://app.appsmith.com → sign up (free) → **Create new → Application**, name it `SmartCampus-LowCode-P12`.
2. No datasource is needed: bookings are fictional constants (no real DB, no connector, no secrets).

## 2. Widgets (start timer "implementation")
Drag onto the canvas and rename (right panel → widget name):

| Widget | Name | Settings |
|---|---|---|
| Datepicker | `StartPicker` | Date format: `YYYY-MM-DD HH:mm`, time precision: minute |
| Input (Number) | `DurationInput` | Default value `60`, Min `1`, Max `120` (UI hint only — the rule below is the real check) |
| Checkbox / Switch | `BlockedSwitch` | Label: `Room is blocked (maintenance)`, default off |
| Button | `CheckBtn` | Label: `Check availability` |
| Text | `DecisionText` | Text: `{{appsmith.store.res ? appsmith.store.res.decision : "—"}}` |
| Text | `MessageText` | Text: `{{appsmith.store.res ? appsmith.store.res.message : "Enter start time and duration"}}` |
| Text | `ReasonText` | Text: `{{"Reason code: " + (appsmith.store.res ? appsmith.store.res.reason : "—")}}` |
| Table | `BookingsTable` | Table data: `{{Rules.bookings}}`, disable editing/adding rows |

Optional: `DecisionText` text color →
`{{appsmith.store.res?.available ? "#137333" : (appsmith.store.res?.reason || "").startsWith("ERR_") ? "#8a5a00" : "#b3261e"}}`

## 3. JS Object `Rules` (the only "small script")
Queries/JS → **+ New JS Object** → rename to `Rules` → paste:

```js
export default {
  MAX: 120,
  bookings: [
    { id: "BK-1", title: "Study group A", start: "2030-03-10T09:00:00", end: "2030-03-10T10:30:00" },
    { id: "BK-2", title: "Robotics club", start: "2030-03-10T12:00:00", end: "2030-03-10T13:00:00" },
    { id: "BK-3", title: "Exam prep",     start: "2030-03-10T15:00:00", end: "2030-03-10T17:00:00" }
  ],
  evaluate(startIso, durationRaw, blocked, now) {
    const start = new Date(startIso);
    if (!startIso || isNaN(start.getTime()))
      return { available: false, reason: "ERR_INVALID_START", message: "Please enter a valid start date and time." };
    if (start.getTime() <= now.getTime())
      return { available: false, reason: "ERR_START_IN_PAST", message: "Start time must be in the future." };
    const d = Number(durationRaw);
    if (durationRaw === "" || durationRaw == null || !Number.isInteger(d))
      return { available: false, reason: "ERR_INVALID_DURATION", message: "Duration must be a whole number of minutes." };
    if (d <= 0 || d > this.MAX)
      return { available: false, reason: "ERR_DURATION_RANGE", message: "Duration must be between 1 and 120 minutes." };
    if (blocked === true)
      return { available: false, reason: "ROOM_BLOCKED", message: "Unavailable: the room is blocked (maintenance/closed)." };
    const s = start.getTime(), e = s + d * 60000;
    const clash = this.bookings.find(b => s < new Date(b.end).getTime() && new Date(b.start).getTime() < e);
    if (clash)
      return { available: false, reason: "OVERLAP", message: `Unavailable: overlaps "${clash.title}".` };
    return { available: true, reason: "OK_FREE", message: "Available: the room is free for the selected interval." };
  },
  check() {
    const r = this.evaluate(StartPicker.selectedDate, DurationInput.text, BlockedSwitch.isChecked, new Date());
    const decision = r.available ? "Available" : r.reason.startsWith("ERR_") ? "Invalid input" : "Unavailable";
    return storeValue("res", { ...r, decision });
  }
}
```

`CheckBtn` → **onClick** → Execute a JS function → `Rules.check()`.

Notes:
- Switch widget property is `isSwitchedOn` instead of `isChecked` — use whichever matches your widget.
- Text widgets render bound values as plain text (no HTML) — keep it that way (security, AC5).
- Rules are identical to `code-based/src/rules.js` (half-open intervals, 1–120 min, future start, blocked → unavailable). Do not change them.

## 4. Run the 8 tests (start timer "testing")
| ID | Start | Duration | Blocked | Expected |
|---|---|---|---|---|
| T1 | 2030-03-10 13:30 | 60 | off | Available / OK_FREE |
| T2 | 2030-03-10 09:30 | 60 | off | Unavailable / OVERLAP |
| T3 | 2030-03-10 13:30 | 60 | **on** | Unavailable / ROOM_BLOCKED |
| T4 | 2030-03-10 13:30 | 0 | off | Invalid input / ERR_DURATION_RANGE |
| T5 | 2030-03-10 13:30 | 121 | off | Invalid input / ERR_DURATION_RANGE |
| T6 | any past date, e.g. 2020-01-01 10:00 | 60 | off | Invalid input / ERR_START_IN_PAST |
| T7 | 2030-03-10 10:30 | 90 | off | Available / OK_FREE |
| T8 | after T1–T7 | – | – | BookingsTable still shows the same 3 rows |

Screenshot each result (name them `lowcode_T1.png` … `lowcode_T8.png`) and the narrow preview (Appsmith → mobile layout / resize browser).

Things to check and record honestly (they go into the report):
- Does the Datepicker allow picking a past date? (If the widget blocks it, T6 may be untestable through the UI → record "enforced by widget", screenshot it.)
- Does Number input with Min/Max block `0` / `121` before the button runs? Record which layer rejected it.
- Does the Datepicker's timezone shift the time? (selectedDate is ISO in UTC; comparison is by epoch ms, so it should be consistent.)

## 5. Version control / export / sharing
- Export: app menu → **Export** → JSON file → add to repo as `low-code/SmartCampus-LowCode-P12.json`.
- Git: Appsmith Git sync exists; check whether your free plan allows connecting a repo and record the result.
- Deploy → share: keep the app **private** or "public view only"; never make editing public. Take a screenshot of the share settings for the security checklist.
