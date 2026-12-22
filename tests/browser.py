"""Optional real-browser test. Requires Python Playwright and Chromium. Uses disposable data."""
import base64
import os
import socket
import subprocess
import tempfile
import time
import urllib.request
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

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

    with page.expect_popup() as popup:
        page.get_by_role("link", name="References").click()
    guide = popup.value
    expect(guide.get_by_role("heading", name="Bench references")).to_be_visible()
    for value in ["5.4 N·m", "7,000 mAh", "1 kHz", "45 °C", "6.5 Ah"]:
        expect(guide.get_by_text(value, exact=False).first).to_be_visible()
    guide.get_by_role("link", name="Screening", exact=True).click()
    expect(guide.locator("#screening")).to_be_in_viewport()
    assert guide.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    guide.close()
    click("New job")
    page.check('[name=start][value=stock]')
    page.check('[name=path][value=fast]')
    field("name", "Test "+str(w))
    page.get_by_text("Optional details", exact=True).click()
    field("vehicle", "NHW20 simulated")
    field("operator", "Test")
    click("Create job")
    click("Add modules")
    field("location", "Shelf 2")
    field("lines", f"8,000{w},8\nn8,ABC{w},9")
    save()
    click("Today")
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
    shot("screen")
    click("Save and screen next · n8")
    page.get_by_role("alert").get_by_text("Another tab saved first", exact=False).wait_for()
    click("Close")
    click("Refresh")
    click("Screen")
    click("Restore unsaved fields")
    assert page.locator('[name="ir"]').input_value() == "7.1"
    click("Save and screen next · n8")
    page.get_by_text("RC3563 screen · n8", exact=True).wait_for()
    for name in ["v", "ir", "temp"]:
        assert page.locator(f'[name="{name}"]').input_value() == ""
    assert page.locator('[name="group"]').input_value()=="Synthetic"
    click("Close")
    click("Record decision")
    shot("decision")
    page.select_option('[name=grade]', "candidate")
    field("reason", "Simulation, no load measurement")
    save()
    click("Today")
    shot("today")
    click("Record screen")
    expect(page.locator("#heading")).to_have_text("RC3563 screen · n8")
    expect(page.locator("#entry [name=v]")).to_have_value("")
    click("Close")
    page.reload()
    page.get_by_text("1 / 28", exact=True).wait_for()
    click("Modules")
    click("Single module or QR")
    field("label", "Spare")
    field("serial", "000-Z-"+str(w))
    field("location","Shelf 3")
    save()
    page.get_by_role("heading", name="Spare", exact=True).wait_for()
    click("Find serial")
    field("lookup", f"ABC{w}")
    click("View")
    page.locator('main [data-go=hold][data-id^=m]').click()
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
        click("New job")
        page.check(f'[name=start][value={start}]')
        page.check('[name=path][value=fast]')
        field("name", f"{name} {w}")
        page.get_by_text("Optional details", exact=True).click()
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
    expect(page.locator(".stat").filter(has_text="Holds").locator("b")).to_have_text("1")
    expect(page.get_by_role("button", name="Hold job", exact=True)).to_have_count(0)
    assert not page.get_by_role("button", name="Review pack", exact=True).count()

    create("built", "Synthetic build")
    click("Record review")
    for name in ["ref", "direction", "outcome"]:
        field(name, "Fictional build reference")
    save()
    click("Add modules")
    field("location", "Training build sheet")
    field("lines", "\n".join(f"{i:02d},SYN-{w}-{i:02d},{i}" for i in range(1, 29)))
    save()
    expect(page.locator("main")).to_contain_text("Check identity against the build sheet")
    expect(page.locator("main")).not_to_contain_text("Confirm label and record screen")
    click("Open")
    expect(page.locator("main")).to_contain_text("placement unconfirmed")
    expect(page.locator("main")).to_contain_text("Check identity against the build sheet")
    page.locator('main [data-go=hold][data-id^=m]').click()
    field("reason", "Fictional fitted issue")
    save()
    click("Shelf")
    expect(page.locator("main")).not_to_contain_text(f"SYN-{w}-01")
    click("Jobs")
    expect(page.locator("main")).to_contain_text("Build sheet entries awaiting placement · 28")
    page.locator(".task").filter(has_text="Synthetic build").get_by_role("button", name="Open", exact=True).first.click()
    expect(page.get_by_role("button", name="Record screen", exact=True)).to_have_count(0)
    click("Pack")
    click("Record actual order")
    page.get_by_text("Enter actual slots individually", exact=True).click()
    for slot in range(1, 29):
        field(f"slot{slot}", f"SYN-{w}-{slot:02d}")
    click("Compare pairs")
    page.get_by_text("Block 14 · slots 27 / 28", exact=True).wait_for()
    stock = page.request.get(base + "/api/state").json()["state"]["modules"]
    first_id = next(m["id"] for m in stock if m["serial"] == f"SYN-{w}-01")
    expect(page.locator("#preview")).to_contain_text(f"Slot 1 · {first_id} · SYN-{w}-01")
    expect(page.locator("#preview article.tile").first).to_be_in_viewport()
    shot("as-built")
    field("source", "Fictional training build sheet")
    check("confirm")
    save()
    expect(page.locator("main")).to_contain_text("Slot 1 · 01 ·")
    expect(page.locator("main")).to_contain_text("Fictional fitted issue")
    expect(page.get_by_role("button", name="Record checks")).to_have_count(0)
    click("Today")
    click("Review module")
    click("Record recheck")
    field("resolution", "Fictional incident review")
    save()
    click("Pack")
    click("Record actual order")
    field("order", ", ".join(f"SYN-{w}-{i:02d}" for i in range(1, 29)))
    field("source", "Fictional rechecked sheet")
    check("confirm")
    save()
    click("Record checks")
    field("results", "Earlier layout only")
    check("sense")
    expect(page.locator("#checkProgress")).to_have_text("1 / 7 checks")
    click("Close")
    click("Record checks")
    click("Restore unsaved fields")
    expect(page.locator("[name=results]")).to_have_value("Earlier layout only")
    expect(page.locator("[name=sense]")).not_to_be_checked()
    expect(page.locator("#checkProgress")).to_have_text("0 / 7 checks")
    click("Close")
    click("Record vehicle result or fault")
    field("conditions", "Earlier vehicle trial")
    click("Close")
    click("Pack")
    click("Record actual order")
    corrected = [f"SYN-{w}-{i:02d}" for i in range(1, 29)]
    corrected[0], corrected[1] = corrected[1], corrected[0]
    field("order", ", ".join(corrected[:10] + ["02"] + corrected[11:]))
    click("Compare pairs")
    expect(page.locator("#error")).to_contain_text("Same module in slots 1 and 11")
    field("order", ", ".join(corrected[:10] + [""] + corrected[11:]))
    click("Compare pairs")
    expect(page.locator("#error")).to_contain_text("Missing identity in slot 11")
    field("order", ", ".join(corrected))
    field("source", "Corrected fictional sheet")
    check("confirm")
    save()
    click("Record vehicle result or fault")
    expect(page.get_by_role("button", name="Restore unsaved fields")).to_have_count(0)
    expect(page.locator("[name=conditions]")).to_have_value("")
    click("Close")
    click("Record checks")
    expect(page.get_by_role("button", name="Restore unsaved fields")).to_have_count(0)
    expect(page.locator("[name=results]")).to_have_value("")
    expect(page.locator("#heading")).to_contain_text("revision 3")
    expect(page.locator("#entry")).to_contain_text("Corrected fictional sheet")
    expect(page.locator("[name=ref]")).to_have_value("")
    click("Use review reference · Fictional build reference")
    expect(page.locator("[name=ref]")).to_have_value("Fictional build reference")
    for name in ["reviewer", "build", "insulation", "results"]:
        field(name, "Fictional result and reference")
    for box in page.locator("#entry input[type=checkbox]").all():
        box.check()
    expect(page.locator("#checkProgress")).to_have_text("7 / 7 checks")
    expect(page.locator("#entry button.primary")).to_be_in_viewport(ratio=1)
    assert page.evaluate("document.querySelector('dialog').scrollWidth <= document.querySelector('dialog').clientWidth")
    shot("checks")
    save()
    click("Record vehicle result or fault")
    field("fault", "Fictional recurring symptom")
    field("block", "14")
    field("conditions", "Simulated vehicle outcome")
    save()
    page.get_by_text("Latest vehicle evidence", exact=True).wait_for()
    page.get_by_text("Pack on hold · Fictional recurring symptom", exact=True).wait_for()
    expect(page.locator("main")).to_contain_text("Vehicle fault · block 14")
    expect(page.locator("main")).to_contain_text("Slot 28 · 28 ·")
    expect(page.locator("main")).to_contain_text(f"SYN-{w}-28")
    click("Print report")
    page.get_by_text("Latest vehicle evidence", exact=True).wait_for()
    shot("report")

    click("Jobs")
    click("Open bench")
    shot("shelf")
    click("Single module or QR")
    field("label", f"Local-{w}")
    # A fixed, synthetic QR matrix for the text 000TEST-QR-08. No camera or network needed.
    if w == 360:
        from qr_fixture import simulated_camera
        png = simulated_camera(page)
        click("Scan QR")
        page.get_by_text("Camera unavailable.", exact=False).wait_for()
        page.evaluate("navigator.mediaDevices.getUserMedia = async () => mockStream()")
        click("Scan QR")
        expect(page.locator("[name=serial]")).to_have_value("000TEST-QR-08")
        assert page.evaluate("mockTrack.readyState === 'ended'")
        field("serial", "")
        page.locator("[data-qr]").set_input_files({
            "name":"test.png","mimeType":"image/png","buffer":base64.b64decode(png.split(",")[1])})
        expect(page.locator("[name=serial]")).to_have_value("000TEST-QR-08")
        page.evaluate("""() => {
          navigator.mediaDevices.getUserMedia = () => new Promise(resolve => { window.pendingCamera = resolve })
        }""")
        click("Scan QR")
        click("Stop camera")
        page.evaluate("pendingCamera(mockStream())")
        assert page.evaluate("mockTrack.readyState === 'ended'")
    save()
    click("Record screen")
    page.select_option('[name=condition]', "clear")
    for n,v in dict(v="7.8",ir="7.2",temp="24",group="Trial").items():
        field(n,v)
    save()
    shot("finding")
    click("Move")
    field("location", "Bin 4")
    save()
    click("Packs")
    click("Add pack")
    field("name","Tray "+str(w))
    page.select_option('[name=size]', "21")
    save()
    page.get_by_text("Unpaired",exact=True).wait_for()
    click("Assign")
    page.locator("[name=moduleId]").select_option(label=f"Local-{w} · " +
      ("000TEST-QR-08" if w==360 else page.evaluate("""async ()=> (await (await fetch('/api/state')).json()).state.modules.at(-1).id"""))+" · Bin 4")
    save()
    shot("slots")
    click(f"Local-{w}")
    click("Start single job")
    field("name",f"Independent {w}")
    save()
    assert page.get_by_role("button",name="Transcribe prior screen").count()
    click("Move")
    field("location","Shelf 4")
    save()
    page.get_by_role("button", name="Repeat screen").wait_for()
    click("Records")
    click("Delete job")
    save()
    page.get_by_text("Deleted jobs ·",exact=False).click()
    click("Restore")
    save()
    page.locator("main").get_by_text(f"Independent {w}",exact=True).wait_for()
    shot("home")
    print("OK", w, "px · shelf, QR at 360 px, slot assignment, single job, move, delete and restore")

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
