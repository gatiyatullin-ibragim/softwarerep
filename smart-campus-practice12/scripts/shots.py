import sys, json, pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(sys.argv[1]).resolve(); out = pathlib.Path(sys.argv[2]).resolve()
cases = [("T1","2030-03-10T13:30","60",False),("T2","2030-03-10T09:30","60",False),
 ("T3","2030-03-10T13:30","60",True),("T4","2030-03-10T13:30","0",False),
 ("T5","2030-03-10T13:30","121",False),("T6","2020-01-01T10:00","60",False),
 ("T7","2030-03-10T10:30","90",False)]
res = {}
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width":1100,"height":900})
    errs = []; pg.on("console", lambda m: errs.append(m.text) if m.type=="error" else None)
    pg.goto((root/"index.html").as_uri())
    before = pg.inner_text("#bookings")
    for name, s, d, bl in cases:
        pg.fill("#start", s); pg.fill("#duration", d)
        if pg.is_checked("#blocked") != bl: pg.click("#blocked")
        pg.click("button[type=submit]")
        res[name] = {"decision": pg.inner_text("#decision"), "reason": pg.inner_text("#reason"), "message": pg.inner_text("#message")}
        pg.screenshot(path=str(out/f"code_{name}.png"), full_page=True)
    res["T8"] = {"bookings_unchanged": pg.inner_text("#bookings") == before}
    pg.screenshot(path=str(out/"code_T8_bookings_unchanged.png"), full_page=True)
    m = b.new_page(viewport={"width":375,"height":812}); m.goto((root/"index.html").as_uri())
    m.click("button[type=submit]"); m.screenshot(path=str(out/"code_mobile_375px.png"), full_page=True)
    res["console_errors"] = errs
    b.close()
print(json.dumps(res, indent=1, ensure_ascii=False))
