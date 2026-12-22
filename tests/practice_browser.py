"""Exercise both workspaces on the same disposable origin. No operator records."""
from playwright.sync_api import expect
from pack_browser import run


def practice(browser, base, width):
    page = browser.new_page(viewport={"width": width, "height": 810}, has_touch=True)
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
    page.get_by_role("link", name="Exit practice").tap()
    click("New job")
    click("Restore unsaved fields")
    expect(field("name")).to_have_value("Workshop draft")
    assert page.evaluate("localStorage.getItem('group-shelf')") == "Primary group"
    assert page.request.get(base + "/api/state").json()["state"]["version"] == 0
    assert not errors, errors
    page.close()
    print(f"OK {width} px · isolated touch practice, module decision, fault, restart and workshop draft")


if __name__ == "__main__":
    run(practice)
