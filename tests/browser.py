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
    click("Add modules")
    field("location", "Shelf 2")
    field("lines", f"8,000{w},8\nn8,ABC{w},9")
    check("confirm")
    save()
    click("Today")
    click("Record review")
    for name in ["ref", "reviewer", "outcome"]:
        field(name, "Fictional procedure / simulation")
    check("confirm")
    save()
    click("Modules")
    click("Screen")
    field("v", "7.8")
    click("Close")
    page.reload()
    click("Modules")
    click("Screen")
    click("Restore unsaved fields")
    assert page.locator('[name="v"]').input_value() == "7.8"
    assert page.locator('[name="v"]').get_attribute("inputmode") == "decimal"
    assert page.evaluate("""async () => {
      const { state } = await (await fetch('/api/state')).json()
      return (await fetch('/api/action', {
        method: 'POST', headers: {'Content-Type': 'application/json', 'X-Workshop': '1'},
        body: JSON.stringify({version: state.version, token: crypto.randomUUID(),
          command: {action: 'note', job: state.jobs[0].id, note: 'Synthetic second tab'}})
      })).ok
    }""")
    page.select_option('[name=condition]', "clear")
    field("v", "7.8")
    field("ir", "7.1")
    field("group", "Synthetic")
    field("temp", "22")
    check("compatible")
    shot("screen")
    click("Save and screen next · n8")
    page.get_by_role("alert").get_by_text("Another tab saved first", exact=False).wait_for()
    click("Close")
    click("Refresh")
    click("Screen")
    click("Restore unsaved fields")
    assert page.locator('[name="ir"]').input_value() == "7.1"
    assert not page.locator('[name="compatible"]').is_checked()
    check("compatible")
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
    def create(start, name):
        click("Jobs")
        page.check(f'[name=start][value={start}]')
        page.check('[name=path][value=fast]')
        field("name", f"{name} {w}")
        field("vehicle", "Synthetic NHW20")
        field("operator", "Training")
        if start == "fault":
            field("fault", "Fictional warning")
        click("Create job")

    create("fault", "Synthetic fault")
    click("Record diagnostics")
    field("context", "Training scan with no confirmed block")
    check("concern")
    save()
    click("Record findings")
    field("note", "Training incident note while held")
    save()
    shot("fault-hold")
    assert not page.get_by_role("button", name="Review pack", exact=True).count()

    create("built", "Synthetic build")
    click("Record review")
    for name in ["ref", "reviewer", "direction", "outcome"]:
        field(name, "Fictional build reference")
    check("confirm")
    save()
    click("Add modules")
    field("location", "Training build sheet")
    field("lines", "\n".join(f"{i:02d},SYN-{w}-{i:02d},{i}" for i in range(1, 29)))
    check("confirm")
    save()
    click("Pack")
    click("Record actual order")
    page.get_by_text("Enter actual slots individually", exact=True).click()
    for slot in range(1, 29):
        field(f"slot{slot}", f"SYN-{w}-{slot:02d}")
    click("Compare pairs")
    page.get_by_text("Block 14 · slots 27 / 28", exact=True).wait_for()
    shot("as-built")
    field("source", "Fictional training build sheet")
    check("confirm")
    save()
    click("Record checks")
    for name in ["ref", "reviewer", "build", "insulation", "results"]:
        field(name, "Fictional result and reference")
    for box in page.locator("#entry input[type=checkbox]").all():
        box.check()
    save()
    click("Record vehicle result or fault")
    field("fault", "Fictional recurring symptom")
    field("conditions", "Simulated vehicle outcome")
    save()
    page.get_by_text("Latest vehicle evidence", exact=True).wait_for()
    page.get_by_text("Pack on hold · Fictional recurring symptom", exact=True).wait_for()
    click("Print report")
    page.get_by_text("Latest vehicle evidence", exact=True).wait_for()
    shot("report")

    assert not errors, errors
    page.close()
    print("OK", w, "px · stock, draft and conflict recovery, fault hold, as-built map, verification, report, backup")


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
