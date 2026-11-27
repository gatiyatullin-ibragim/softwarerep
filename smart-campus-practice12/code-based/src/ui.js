// Presentation layer only: reads inputs, calls the rule engine, renders output.
// All user-visible text is written with textContent (no innerHTML) -> no XSS sink.
(function () {
  const R = window.SmartCampusRules;
  const $ = (id) => document.getElementById(id);

  const tbody = $("bookings");
  for (const b of R.DEFAULT_BOOKINGS) {
    const tr = document.createElement("tr");
    for (const v of [b.id, b.title, b.start.replace("T", " ").slice(0, 16), b.end.slice(11, 16)]) {
      const td = document.createElement("td");
      td.textContent = v;
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }
  $("start").value = "2030-03-10T10:30"; // a free slot right after BK-1

  $("form").addEventListener("submit", (e) => {
    e.preventDefault();
    const res = R.checkAvailability({
      start: $("start").value,
      durationMin: $("duration").value === "" ? "" : Number($("duration").value),
      blocked: $("blocked").checked,
      bookings: R.DEFAULT_BOOKINGS,
      now: new Date(),
    });
    const isError = res.reason.startsWith("ERR_");
    $("result").className = "card " + (res.available ? "ok" : isError ? "err" : "bad");
    $("decision").textContent = res.available ? "Available" : isError ? "Invalid input" : "Unavailable";
    $("message").textContent = res.message;
    $("reason").textContent = res.reason;
  });
})();
