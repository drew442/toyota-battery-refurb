"""Exercise both workspaces on the same disposable origin. No operator records."""
from playwright.sync_api import expect
from browser_support import viewport
from pack_browser import run


def practice(browser, base, width):
    page = browser.new_page(**viewport(width, 810, touch=True))
    page.set_default_timeout(5000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(base)

    def click(name):
        page.get_by_role("button", name=name, exact=True).first.tap()

    def field(name):
        return page.locator(f'[name="{name}"]')

    def save():
        expect(page.locator("#heading")).to_contain_text("Practice")
        assert page.evaluate("document.querySelector('dialog').scrollWidth <= document.querySelector('dialog').clientWidth")
        with page.expect_response(base + "/practice/api/action") as result:
            page.locator("#entry button.primary").last.tap()
        assert result.value.ok, result.value.text()
        expect(page.locator("dialog")).not_to_be_visible()

    click("New job")
    field("name").fill("Workshop draft")
    click("Jobs")
    page.evaluate("localStorage.setItem('group-shelf', 'Primary group')")
    page.get_by_role("link", name="Practise with fictional records").tap()
    expect(page.locator(".practiceBar")).to_be_visible()
    click("Try one module")
    field("serial").fill("000-DEMO")
    save()
    click("Record screen")
    expect(field("group")).to_have_value("")
    expect(field("v")).to_have_value("")
    field("condition").select_option("clear")
    for name, value in dict(v="7.6", ir="8", temp="22", group="Trial").items():
        field(name).fill(value)
    save()
    click("Record decision")
    field("grade").select_option("retest")
    field("reason").fill("Training repeat")
    save()
    click("Records")
    expect(page.locator("main")).to_contain_text("downloads disabled")
    expect(page.get_by_role("button", name="SQLite backup")).to_have_count(0)
    click("Print report")
    expect(page.locator("main")).to_contain_text("Practice · Fictional records")
    expect(page.locator("main")).to_contain_text("Training repeat")
    click("Jobs")
    click("Try a pack fault")
    expect(page.get_by_role("button", name="Restore unsaved fields")).to_have_count(0)
    expect(field("fault")).to_have_value("Fictional warning light")
    click("Create job")
    click("Record diagnostics")
    field("block").fill("4")
    field("context").fill("Fictional scan at rest")
    save()
    page.reload()
    expect(page.locator("main")).to_contain_text("Initial fault · block 4")
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    click("Jobs")
    click("Try one module")
    field("serial").fill("000-UNSAVED-PRACTICE")
    click("Close")
    click("Jobs")
    page.once("dialog", lambda dialog: dialog.accept())
    click("Start over")
    expect(page.locator("main")).to_contain_text("Shelf · 0 loose")
    expect(page.locator("main")).not_to_contain_text("Active jobs")
    assert page.evaluate("!JSON.stringify(sessionStorage).includes('000-UNSAVED-PRACTICE')")
    click("Try a missed check")
    expect(page.locator("main")).to_contain_text("Window missed")
    page.reload()
    expect(page.get_by_role("button", name="Confirm vacancy")).to_be_in_viewport(ratio=1)
    click("Confirm vacancy")
    expect(page.locator("#entry")).to_contain_text("B3 is vacant")
    expect(field("confirm")).not_to_be_checked()
    field("confirm").check()
    save()
    page.reload()
    click("Record reading")
    expect(field("v")).to_have_value("")
    expect(field("temp")).to_have_value("")
    expect(page.locator("#entry")).to_contain_text("Fictional observation now")
    expect(page.locator("#reviewPreview")).to_contain_text("Late")
    field("v").fill("7.5")
    field("temp").fill("22")
    save()
    expect(page.locator("main")).to_contain_text("late reading stays in history")
    click("Record recheck")
    field("resolution").fill("Training review, delayed reading recorded")
    save()
    expect(page.get_by_role("button", name="Record screen", exact=True)).to_be_visible()
    click("Jobs")
    page.once("dialog", lambda dialog: dialog.accept())
    click("Start over")
    click("Try slot verification")
    expect(page.locator("main")).to_contain_text("Assembled pack")
    with page.expect_popup() as popup:
        page.get_by_role("link", name="Open Trial A sheet").tap()
    sheet = popup.value
    expect(sheet.locator("canvas")).to_have_count(20)
    assert sheet.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    # Decode the printed identities using the app decoder, independently of their captions.
    serials = sheet.evaluate("""async () => {
      await import('/vendor/jsQR.js')
      return [...document.querySelectorAll('canvas')].map(c => {
        const image = c.getContext('2d').getImageData(0, 0, c.width, c.height)
        return window.jsQR(image.data, image.width, image.height)?.data
      })
    }""")
    assert serials == sheet.locator("figcaption").all_text_contents()
    assert len(set(serials)) == 20 and serials[2] == '000SIM-18' and serials[17] == '000SIM-03'
    first = sheet.locator('[data-slot="1"] canvas').screenshot()
    sheet.close()
    click("Record actual order")
    expect(field("order")).to_have_value("")
    field("order").fill(", ".join(sorted(serials)))
    field("source").fill("Fictional error")
    field("confirm").check()
    save()
    expect(page.locator("main")).to_contain_text("recheck slots 3, 18")
    click("Review order on pack")
    click("Record actual order")
    page.get_by_text("Scan serials in physical order", exact=True).tap()
    page.locator('[data-qr="slotSerial"]').set_input_files(
        {"name": "synthetic.png", "mimeType": "image/png", "buffer": first})
    expect(field("slotSerial")).to_have_value(serials[0])
    click("Add serial")
    for serial in serials[1:]:
        field("slotSerial").fill(serial)
        field("slotSerial").press("Enter")
    expect(page.locator("#scanSlot")).to_contain_text("All slots entered")
    field("source").fill("Trial A")
    field("confirm").check()
    save()
    expect(page.locator("main")).to_contain_text("all 20 serials match")
    expect(page.get_by_role("button", name="Record checks", exact=True)).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    page.get_by_role("link", name="Exit practice").tap()
    click("New job")
    click("Restore unsaved fields")
    expect(field("name")).to_have_value("Workshop draft")
    assert page.evaluate("localStorage.getItem('group-shelf')") == "Primary group"
    assert page.request.get(base + "/api/state").json()["state"]["version"] == 0
    assert not errors, errors
    page.close()
    print(f"OK {width} px · practice decision, fault, missed check, QR sheet, corrected slots and separate workshop draft")


if __name__ == "__main__":
    run(practice)
