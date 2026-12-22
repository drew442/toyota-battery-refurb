"""Optional real-browser test. Requires Python Playwright and Chromium. Uses disposable data."""
import os
import socket
import subprocess
import tempfile
import time
import urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def run(browser, base, w):
    page = browser.new_page(viewport={"width": w, "height": 860}, timezone_id="Australia/Sydney")
    page.set_default_timeout(4500)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(base)

    def shot(name):
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth"), name
        if os.environ.get("SHOTS"):
            page.screenshot(path=f"{os.environ['SHOTS']}/{w}-{name}.png")

    def click(name):
        page.get_by_role("button", name=name, exact=True).first.click()

    def field(name, value):
        page.locator(f'[name="{name}"]').fill(value)

    def check(name):
        page.locator(f'input[name="{name}"]').check()

    def save():
        page.locator("#entry button.primary").last.click()
        page.locator("dialog:not([open]), dialog[open] #error:not(:empty)").first.wait_for(state="attached")
        assert not page.locator("dialog").is_visible(), page.locator("#error").inner_text()

    page.check('[name=start][value=stock]')
    page.check('[name=path][value=fast]')
    field("name", "Test "+str(w))
    field("vehicle", "NHW20 simulated")
    field("operator", "Test")
    click("Create job")
    click("Record review")
    for name in ["ref","reviewer","direction","outcome"]:
        field(name, "Fictional procedure / simulation")
    check("confirm")
    save()
    click("Add modules")
    field("location", "Shelf 2")
    field("lines", f"8,000{w},8\nn8,ABC{w},9")
    check("confirm")
    save()
    click("Screen")
    page.select_option('[name=condition]', "clear")
    field("v", "7.8")
    field("ir", "7.1")
    field("group", "Synthetic")
    field("temp", "22")
    check("compatible")
    shot("screen")
    click("Save and screen next · n8")
    page.get_by_text("RC3563 screen · n8", exact=True).wait_for()
    for name in ["v", "ir", "temp"]:
        assert page.locator(f'[name="{name}"]').input_value() == ""
    assert page.locator('[name="group"]').input_value()=="Synthetic"
    click("Close")
    click("Disposition")
    page.select_option('[name=grade]', "candidate")
    field("reason", "Simulation, no load measurement")
    check("confirm")
    save()
    click("Today")
    shot("today")
    page.reload()
    page.get_by_text("1 / 28", exact=True).wait_for()
    click("Modules")
    click("Single module or QR")
    field("label", "Spare")
    field("serial", "000-Z-"+str(w))
    field("location","Shelf 3")
    check("confirm")
    save()
    page.get_by_role("heading", name="Spare", exact=True).wait_for()
    click("Find serial")
    field("lookup", f"ABC{w}")
    click("View")
    page.locator("main [data-go=hold]").click()
    field("reason", "Review required")
    save()
    page.reload()
    page.get_by_text("Hold · n8", exact=True).wait_for()
    click("F6 bench")
    assert page.locator(".tile").count() == 8
    shot("bench")
    click("Pack")
    page.get_by_text("27 short", exact=True).wait_for()
    click("Checks")
    click("Records")
    with page.expect_download() as download:
        click("SQLite backup")
    assert Path(download.value.path()).read_bytes().startswith(b"SQLite format 3")
    assert not errors, errors
    page.close()
    print("OK", w, "px · intake, review, identity, measurement, decision, reload, hold, navigation, backup")


with tempfile.TemporaryDirectory() as folder, sync_playwright() as pw:
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    base = "http://127.0.0.1:" + str(port)
    process = subprocess.Popen(["node", "app/server.mjs"], cwd=ROOT, env={
        **os.environ, "DATA_DIR": folder, "PORT": str(port), "HOST":"127.0.0.1", "BENCH_HOST":"", "BENCH_KEY":""
    })
    try:
        for _ in range(50):
            try:
                urllib.request.urlopen(base + "/health", timeout=1).close()
                break
            except OSError:
                time.sleep(0.1)
        browser = pw.chromium.launch(executable_path=os.getenv("CHROME") or None)
        for width in [360, 1366]:
            run(browser, base, width)
        browser.close()
    finally:
        process.terminate()
        process.wait(timeout=10)
