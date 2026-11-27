# Practice work #12 — Code-based vs Low-code: Smart Campus Room Availability Checker

| | |
|---|---|
| Student | _Full name, ID_ |
| Class time / day | _e.g. Friday 15:00_ |
| AI tool | Claude (claude.ai), model Claude Sonnet 5.5 — _plus Bolt.new model if used_ |
| Repository | _GitHub link_ |
| Live demo (code-based) | _GitHub Pages / Bolt publish link_ |
| Live demo (low-code) | _Appsmith deployed app link_ |

Legend: ✅ measured/observed · ⏳ to be filled after running the low-code app · ✍️ personal impression

---

## Task 01 — Freeze the baseline
- Baseline = the code-based checker from Practices #9–#11 (Bolt.new). Version tag for this practice: `v12.0.0`.
- ⏳ Attach `screenshots/baseline_bolt.png` (your Bolt project as it was before Practice #12).
- Booking rules frozen for **both** tracks (not tuned to favor either approach): future start, 1–120 min, half-open overlap `[start, end)`, blocked → unavailable, data read-only.
- Fixed fictional data — Room B-204 (fictional):

| ID | Title | Start | End |
|---|---|---|---|
| BK-1 | Study group A | 2030-03-10 09:00 | 10:30 |
| BK-2 | Robotics club | 2030-03-10 12:00 | 13:00 |
| BK-3 | Exam prep | 2030-03-10 15:00 | 17:00 |

## Task 02 — Common contract (shared requirement sheet)
**User story.** As a student, I want to choose a future start time and a duration for room B-204 so that I immediately see whether the room is available and why.

| AC | Rule |
|---|---|
| AC1 | Start time must be in the future. |
| AC2 | Duration must be > 0 and ≤ 120 minutes. |
| AC3 | An interval overlapping an existing booking is unavailable (adjacent intervals are not overlapping). |
| AC4 | A blocked room is unavailable. |
| AC5 | A clear decision is displayed; existing bookings are never changed. |
| AC6 | Invalid input gets understandable feedback. |

**Inputs:** `start` (date-time), `durationMin` (integer), `blocked` (boolean), `bookings` (fictional, read-only).
**Outputs:** `available` (boolean), `reason` (code), `message` (visible text).

| Reason code | available | Visible message |
|---|---|---|
| OK_FREE | true | Available: the room is free for the selected interval. |
| OVERLAP | false | Unavailable: overlaps "<title>" … |
| ROOM_BLOCKED | false | Unavailable: the room is blocked (maintenance/closed). |
| ERR_START_IN_PAST | false | Start time must be in the future. |
| ERR_DURATION_RANGE | false | Duration must be between 1 and 120 minutes. |
| ERR_INVALID_DURATION | false | Duration must be a whole number of minutes. |
| ERR_INVALID_START | false | Please enter a valid start date and time. |

Evaluation order: validation (AC1, AC2, AC6) → blocked (AC4) → overlap (AC3).

## Task 03 — Code-based solution
- `code-based/src/rules.js` — pure rule engine (validation / availability calculation, `now` injected, data frozen).
- `code-based/src/ui.js` — presentation only, renders via `textContent`.
- `code-based/index.html` — responsive layout (2 columns → 1 column under 520 px), CSP meta tag.
- Tests: `npm test` (Node ≥ 18, zero dependencies). ✅ Result: **11/11 pass** (8 required + 3 extra) — `code-based/test-output.txt`.
- UI run in headless Chromium (Playwright): ✅ all 8 cases match, 0 console errors — `screenshots/code_T1…T8.png`, `screenshots/code_mobile_375px.png`, `screenshots/ui_results.json`.

## Task 04 — Low-code solution (Appsmith)
- Steps and the exact JS Object: `low-code/APPSMITH_GUIDE.md`.
- Widgets: Datepicker, Number input, Switch, Button, 3 Text, read-only Table. Logic: one JS Object `Rules` (≈35 lines) — a script was needed because overlap checking over a list is not expressible with property bindings alone.
- ⏳ Requirements the platform could not implement / implemented differently: _e.g. "Datepicker min-date blocks past dates, so T6 is enforced by the widget, not by the rule"_.

## Task 05 — Identical tests (eight-case table)
| ID | Input | Expected | Code-based observed | Low-code observed |
|---|---|---|---|---|
| T1 | 2030-03-10 13:30, 60, not blocked | Available / OK_FREE | ✅ Available / OK_FREE | ⏳ |
| T2 | 2030-03-10 09:30, 60 | Unavailable / OVERLAP | ✅ Unavailable / OVERLAP ("Study group A") | ⏳ |
| T3 | 2030-03-10 13:30, 60, blocked | Unavailable / ROOM_BLOCKED | ✅ Unavailable / ROOM_BLOCKED | ⏳ |
| T4 | duration 0 | Validation error | ✅ ERR_DURATION_RANGE | ⏳ |
| T5 | duration 121 | Validation error | ✅ ERR_DURATION_RANGE | ⏳ |
| T6 | start 2020-01-01 10:00 (past) | Validation error | ✅ ERR_START_IN_PAST | ⏳ |
| T7 | 2030-03-10 10:30, 90 (touches BK-1 end and BK-2 start) | Available / OK_FREE | ✅ Available / OK_FREE | ⏳ |
| T8 | after T1–T7 | Bookings unchanged | ✅ unchanged (frozen array, table text identical) | ⏳ |
| **Total** | | | **8 / 8** | **⏳ / 8** |

## Task 06 — Engineering effort
| Phase | Code-based | Low-code |
|---|---|---|
| Setup | ⏳ _min_ | ⏳ _min_ |
| Implementation | ⏳ _min_ | ⏳ _min_ |
| Debugging | ⏳ _min_ | ⏳ _min_ |
| Testing | ⏳ _min_ (automated suite runs in < 0.1 s ✅) | ⏳ _min_ (manual, 8 cases) |
| Acceptance tests passed | ✅ 8/8 | ⏳ /8 |
| Unresolved defects | ✅ 0 known | ⏳ |
| Review / versioning | Git diff + PR, tests in CI-ready form | Exported JSON / Appsmith Git sync (⏳ check free-plan availability) |

Measured vs impression: times and pass counts above are measurements; statements marked ✍️ below are impressions.

## Task 07 — Security review (Lecture #12)
| Check | Code-based | Low-code (Appsmith) |
|---|---|---|
| Injection / XSS (SAST view) | ✅ No `innerHTML`, `eval` or string-built HTML; all output via `textContent`; CSP `script-src 'self'`. No SQL/backend. | ⏳ Text widgets render as plain text; confirm no HTML/iframe widget bound to input. |
| Input validation | ✅ Server-of-truth is the rule engine, not HTML `min/max`; tested with `""`, `"abc"`, `1.5`, `null`, invalid dates. | ⏳ Same rule in JS Object; widget Min/Max is UX only. |
| Authentication / sensitive data | N/A by design — no login, no personal data, fictional bookings only. | Same; check workspace members and app share setting (⏳ screenshot). |
| Secrets | ✅ None in repo or client code. | ✅ No datasource / API key used. ⏳ confirm none in app export. |
| Permissions / public sharing | Public static page, read-only data. | ⏳ App public "view" only, editing restricted to owner. |
| Dependencies (SCA view) | ✅ Zero runtime dependencies (`package.json` has none) → nothing to patch except the browser. | Platform runtime and widgets are vendor-managed: updates are the vendor's responsibility, we cannot audit or pin them. |
| Runtime checks (DAST view, manual, own app only) | ✅ Forced `<img src=x onerror=alert(1)>` and `abc` into duration → ERR_INVALID_DURATION, `1e9` → ERR_DURATION_RANGE; no element injected, no dialog, 0 console errors (`scripts/dast.py`). | ⏳ Repeat the same manual checks on your own deployed app only. |
| Third-party scanning | Not performed — no authorization to scan Appsmith/Bolt infrastructure. | Not performed (same reason). |
| AI-agent risks | AI output verified by running tests, not trusted by default; no secrets given to the AI. | Imported templates/prompts treated as untrusted. |

## Comparison matrix
| Criterion | Code-based | Low-code |
|---|---|---|
| Functional tests | **8 / 8** ✅ | **⏳ / 8** |
| Build and repair time | ⏳ min | ⏳ min |
| Customization | Full: any layout, validation, reason codes, CSP | Widget-bound; logic needs a JS Object anyway; styling limited to widget props |
| Security controls | Full control (CSP, no deps, automated tests); everything is our responsibility | Platform handles hosting/auth; we can't audit or pin the runtime; share settings are an extra risk surface |
| Versioning / portability | Plain files in Git, runs anywhere (any static host / offline) | JSON export runs only on Appsmith; Git sync depends on plan (⏳) |
| Ongoing cost | $0 (static hosting, e.g. GitHub Pages) | $0 on free plan; vendor limits and pricing may change |

## Recommendation (draft — finalize after low-code results)
For this feature the rule engine is the core value, and it had to be written as code in **both** tracks (Appsmith still needed a JS Object for the overlap check). The code-based version therefore gives the same logic plus automated tests, Git history and portability at zero cost. Low-code is a reasonable choice for a quick internal admin screen over an existing datasource, but for the Smart Campus checker I recommend the **code-based** solution. ⏳ Revise this if the measured low-code build time is dramatically shorter or a defect appears in the code track.

## AI-use reflection
- Used the course's suggested prompts (implementation + comparison/review) with Claude Sonnet 5.5.
- AI generated the rule engine, UI, tests and the Appsmith guide; correctness was verified by running the test suite and a headless-browser run, not by trusting the AI's claims.
- Rule: no invented results — every low-code cell stays ⏳ until actually observed.
- Limitation: the AI had no access to the original Bolt.new project or to an Appsmith account, so the baseline screenshot and the whole low-code track must be produced by the student.
