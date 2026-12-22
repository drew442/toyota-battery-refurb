"""Repair an existing odd-size training pack through the browser, using a disposable service."""
import os
import subprocess
import tempfile
import uuid
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from qr_fixture import simulated_camera

ROOT = Path(__file__).resolve().parents[1]


def existing_pack(api, base, split=False):
    """Record the donor and original screens before the physical build."""
    state = api.get(base + "/api/state").json()["state"]
    assert state["version"] == 0

    def save(action, **fields):
        nonlocal state
        response = api.post(
            base + "/api/action",
            headers={"X-Workshop": "1"},
            data={"version": state["version"], "token": str(uuid.uuid4()),
                  "command": {"action": action, **fields}},
        )
        assert response.ok, response.text()
        state = response.json()["state"]

    originals = [
        dict(label=f"{slot:02}", serial=f"000SIM-{slot:02}", source="Training pack",
             origin=str(slot), location="Training shelf")
        for slot in range(1, 22)
    ]
    originals[0]["serial"] = "000TEST-QR-08"
    donors = [
        dict(label=label, serial="000SIM-" + label, source="Training lot", location="Spare shelf")
        for label in ("D08", "D21")
    ]
    save("add", job="shelf", rows=originals + donors)
    for module in state["modules"]:
        save("screen", job="shelf", id=module["id"], at=module["created"], condition="clear",
             v=7.8, ir=7, temp=23, group="Other method" if split and module["label"] == "21" else "Training",
             location=module["location"])
        save("decision", job="shelf", id=module["id"], grade="candidate", reason="Simulation only")
    save("job", start="built", path="fast", name="Training pack", size=21)
    job = state["jobs"][0]["id"]
    for module in state["modules"][:21]:
        save("link", job=job, id=module["id"])
    save("review", job=job, direction="Simulation reference end")
    save("actual", job=job, ids=state["jobs"][0]["moduleIds"], source="Training build", confirm=True)
    return state


def repair(browser, base, width):
    page = browser.new_page(viewport={"width": width, "height": 850})
    page.set_default_timeout(4500)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    initial = existing_pack(page.request, base)
    pack = initial["packs"][0]
    page.goto(base)

    def click(name):
        page.get_by_role("button", name=name, exact=True).first.click()

    def field(name, value):
        page.locator(f'[name="{name}"]').fill(value)

    def save():
        with page.expect_response(base + "/api/action") as result:
            page.locator("#entry button.primary").last.click()
        assert result.value.ok, result.value.text()
        expect(page.locator("dialog")).not_to_be_visible()

    def check_width():
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")

    click("Packs")
    click("New job")
    expect(page.locator("[name=packId]")).to_have_value(pack["id"])
    page.check("[name=start][value=fault]")
    page.check("[name=path][value=fast]")
    field("name", "Synthetic repair")
    field("fault", "Training fault")
    click("Create job")
    click("Record diagnostics")
    field("source", pack["name"])
    field("block", "4")
    field("series", " ".join(["15.2"] * 10))
    field("context", "Simulation with confirmed map")
    save()
    click("Pack")
    click("Set slot direction")
    field("direction", "Simulation reference end")
    save()
    expect(page.locator("main")).to_contain_text("Initial fault · block 4 · 15.2 V")
    expect(page.locator("main")).to_contain_text("Slot 8 · 08 · m8")
    click("View 08")
    expect(page.locator("main")).to_contain_text("000SIM-08")
    click("Modules")
    click("Link shelf stock")
    page.get_by_label("D08 · 000SIM-D08", exact=False).check()
    page.get_by_label("D21 · 000SIM-D21", exact=False).check()
    save()
    click("Pack")
    click("Review order")
    labels = [module["label"] for module in initial["modules"][:21]]
    labels[7], labels[20] = "D08", "D21"
    page.get_by_text("Choose 21 candidates", exact=True).click()
    click("Select all 23 · remove 2")
    expect(page.locator("#chosenCount")).to_have_text("23 selected · remove 2")
    page.locator('[name=candidateId]').nth(7).uncheck()
    page.locator('[name=candidateId]').nth(20).uncheck()
    expect(page.locator("#chosenCount")).to_have_text("21 selected")
    click("Use selected candidates")
    page.get_by_text("Replace modules in recorded slots", exact=True).click()
    for slot, donor in ((8, 21), (21, 22)):
        page.locator(f'[data-replace="{slot}"]').select_option(initial["modules"][donor]["id"])
    click("Use these positions")
    expect(page.locator('[name=order]')).to_have_value(", ".join(labels))
    assert page.request.get(base + "/api/state").json()["state"]["packs"][0]["slots"] == pack["slots"]
    page.check("#entry [name=confirm]")
    page.get_by_text("Replace modules in recorded slots", exact=True).click()
    page.locator('[data-replace="8"]').select_option(initial["modules"][22]["id"])
    expect(page.locator("[name=order]")).to_have_value("")
    expect(page.locator("[name=confirm]")).not_to_be_checked()
    click("Use these positions")
    expect(page.locator("#entry #error")).to_contain_text("distinct candidate")
    page.locator('[data-replace="8"]').select_option(initial["modules"][21]["id"])
    click("Use these positions")
    field("reason", "Fictional replacement from a matched group")
    field("lockedSlots", "8, 21")
    click("Suggest pairs")
    expect(page.locator("#preview")).to_contain_text("suggestion")
    click("Compare pairs")
    expect(page.locator("#preview article.tile")).to_have_count(10)
    expect(page.locator("#preview")).to_contain_text("Unpaired · slot 21")
    page.check("#entry [name=confirm]")
    save()

    click("Record actual order")
    serials = [module["serial"] for module in initial["modules"][:21]]
    serials[7], serials[20] = "000SIM-D08", "000SIM-D21"
    expect(page.locator('[name=order]')).to_have_value("")
    wrong = serials.copy()
    wrong[7], wrong[20] = wrong[20], wrong[7]
    field("order", "\n".join(wrong))
    click("Compare pairs")
    expect(page.locator("#entry #error")).to_contain_text("physical slots 8, 21")
    field("order", "")
    page.get_by_text("Scan serials in physical order", exact=True).click()
    scanner = page.locator('[name=slotSerial]')
    scanner.fill("000UNKNOWN")
    click("Add serial")
    expect(page.locator("#scanResult")).to_contain_text("not linked")
    for slot, serial in enumerate(serials, 1):
        expect(page.locator("#scanSlot")).to_contain_text(f"Slot {slot} of 21")
        if slot == 2:
            scanner.fill(serials[0])
            scanner.press("Enter")
            expect(page.locator("#scanResult")).to_contain_text("Already entered in slot 1")
        if slot == 9:
            click("Close")
            page.reload()
            click("Pack")
            click("Record actual order")
            click("Restore unsaved fields")
            page.get_by_text("Scan serials in physical order", exact=True).click()
            expect(page.locator("#scanSlot")).to_contain_text("Slot 9 of 21")
        if slot == 1:
            simulated_camera(page)
            page.evaluate("navigator.mediaDevices.getUserMedia = async () => mockStream()")
            click("Scan QR")
            expect(scanner).to_have_value(serial)
            assert page.evaluate("mockTrack.readyState === 'ended'")
            expect(page.locator("[name=slot1]")).to_have_value("")
            click("Add serial")
        else:
            scanner.fill(serial)
            scanner.press("Enter")
        expect(page.locator("#scanResult")).to_contain_text(serial)
        assert page.evaluate("document.querySelector('dialog').scrollWidth <= document.querySelector('dialog').clientWidth")
    expect(page.locator("#scanSlot")).to_contain_text("All slots entered")
    click("Compare pairs")
    expect(page.locator("#preview article.tile")).to_have_count(10)
    field("removedLocation", "Training returns")
    field("source", "Fictional independent build check")
    page.check("#entry [name=confirm]")
    save()
    click("Pack")
    expect(page.locator("main")).to_contain_text("Changed blocks · 4")
    expect(page.locator("main")).to_contain_text("Unpaired slot changed · 21")
    check_width()
    expect(page.locator("main")).to_contain_text("Slot 8 · 08 · m8")
    expect(page.locator("main")).to_contain_text("Now · D08 · m22")
    click("Checks")
    click("Print report")
    expect(page.locator("main")).to_contain_text("Slot 8 · 08 · m8")
    expect(page.locator("main")).to_contain_text("Changed blocks · 4")
    expect(page.locator("main")).to_contain_text("Unpaired slot changed · 21")
    expect(page.locator("main")).to_contain_text("Slot 8 / Block 4 · D08 · 000SIM-D08")
    expect(page.locator("main")).to_contain_text("Slot 21 / Unpaired · D21 · 000SIM-D21")
    expect(page.locator("main")).not_to_contain_text("Block 11")
    check_width()
    page.reload()
    page.get_by_role("heading", name="Synthetic repair", exact=True).wait_for()
    final = page.request.get(base + "/api/state").json()["state"]
    original, repair_job = final["jobs"]
    assert original["actual"]["ids"] == pack["slots"]
    assert original["actual"]["stale"]
    assert repair_job["actual"]["changedBlocks"] == [4]
    assert repair_job["actual"]["changedUnpaired"]
    assert original["moduleIds"][0] == repair_job["moduleIds"][0] == pack["slots"][0]
    assert final["packs"][0]["slots"] == repair_job["actual"]["ids"]
    for slot, donor in ((8, 21), (21, 22)):
        assert final["packs"][0]["slots"][slot - 1] == initial["modules"][donor]["id"]
        removed = final["modules"][slot - 1]
        assert removed["location"] == "Training returns"
        assert removed["history"][-1]["action"] == "removed from build"
    assert len(final["modules"]) == 23
    assert not errors, errors
    page.close()
    print(f"OK {width} px · existing 21-slot repair, substitution, block 4, unpaired slot and report")


def mixed_groups(browser, base, width):
    page = browser.new_page(viewport={"width": width, "height": 850})
    page.set_default_timeout(4500)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    initial = existing_pack(page.request, base, split=True)
    page.goto(base)

    def click(name):
        page.get_by_role("button", name=name, exact=True).first.click()

    def save():
        with page.expect_response(base + "/api/action") as result:
            page.locator("#entry button.primary").last.click()
        assert result.value.ok, result.value.text()
        expect(page.locator("dialog")).not_to_be_visible()

    click("Packs")
    click("New job")
    page.check("[name=start][value=fault]")
    page.fill("[name=fault]", "Mixed training groups")
    click("Create job")
    click("Record diagnostics")
    page.fill("[name=context]", "Simulation")
    save()
    click("Record review")
    page.fill("[name=direction]", "Training reference")
    save()
    expect(page.locator("main")).to_contain_text("20 / 21")
    click("Review groups")
    expect(page.locator("main")).to_contain_text("1 short")
    expect(page.locator("main")).to_contain_text("Different AC group")
    expect(page.get_by_role("button", name="Review order", exact=True)).to_have_count(0)
    click("Link shelf stock")
    page.get_by_label("D21 · 000SIM-D21", exact=False).check()
    save()
    click("Pack")
    click("Review order")
    page.get_by_text("Choose 21 candidates", exact=True).click()
    click("Use all 21 in this group")
    expected = [m["label"] for m in initial["modules"][:20]] + ["D21"]
    expect(page.locator("#entry [name=order]")).to_have_value(", ".join(expected))
    click("Compare pairs")
    expect(page.locator("#preview article.tile")).to_have_count(10)
    assert page.evaluate("document.querySelector('dialog').scrollWidth <= document.querySelector('dialog').clientWidth")
    page.fill("[name=reason]", "Reviewed fictional group")
    page.check("[name=confirm]")
    save()
    state = page.request.get(base + "/api/state").json()["state"]
    assert state["jobs"][-1]["plan"]["labels"] == expected
    assert state["packs"][0]["slots"] == initial["packs"][0]["slots"]
    assert not errors, errors
    page.close()
    print(f"OK {width} px · mixed methods, shortage and explicit group selection")


def run(exercise=repair):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROME") or None)
        for width in (360, 1366):
            with tempfile.TemporaryDirectory() as data:
                process = subprocess.Popen(
                    ["node", "--input-type=module", "-e", """
                        import { service } from './app/server.mjs'
                        const app = service()
                        app.listen(0, '127.0.0.1', () => console.log(app.address().port))
                    """],
                    cwd=ROOT, stdout=subprocess.PIPE, text=True,
                    env={**os.environ, "DATA_DIR": data, "BENCH_HOST": "", "BENCH_KEY": ""},
                )
                try:
                    exercise(browser, "http://127.0.0.1:" + str(int(process.stdout.readline())), width)
                finally:
                    process.terminate()
                    process.wait(timeout=10)
        browser.close()


if __name__ == "__main__":
    run()
    run(mixed_groups)
