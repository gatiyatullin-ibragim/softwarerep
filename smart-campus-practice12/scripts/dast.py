import sys, pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(sys.argv[1]).resolve()
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(); errs=[]
    pg.on("console", lambda m: errs.append(m.text) if m.type=="error" else None)
    pg.on("dialog", lambda d: (errs.append("DIALOG:"+d.message), d.dismiss()))
    pg.goto((root/"index.html").as_uri())
    for v in ['<img src=x onerror=alert(1)>', 'abc', '1e9']:
        pg.evaluate("v => document.getElementById('duration').value = v", v)
        pg.click("button[type=submit]")
        print(repr(v), "->", pg.inner_text("#reason"), "| img tags in result:", pg.locator("#result img").count())
    print("errors/dialogs:", errs); b.close()
