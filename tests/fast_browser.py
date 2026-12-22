"""Exercise the empty workshop shortcuts and interrupted pack intake."""
from playwright.sync_api import expect
from pack_browser import run


def fast(browser, base, width):
    page = browser.new_page(viewport={"width": width, "height": 860})
    page.set_default_timeout(4500)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(base)

    def click(label):
        page.get_by_role("button", name=label, exact=True).first.click()

    def field(name):
        return page.locator(f'[name="{name}"]')

    def save():
        with page.expect_response(base + "/api/action") as result:
            page.locator("#entry button.primary").last.click()
        assert result.value.ok, result.value.text()
        expect(page.locator("dialog")).not_to_be_visible()

    click("New job")
    page.check('[name=start][value=fault]')
    field("fault").fill("Fictional symptom")
    page.reload()
    click("New job")
    click("Restore unsaved fields")
    expect(field("fault")).to_have_value("Fictional symptom")
    click("Jobs")
    click("Paste labels")
    field("source").fill("Training lot")
    field("lines").fill("08,000AA\nD08,000BB\nD09,000CC\nD10,000DD")
    save()
    click("Screen")
    for i, label in enumerate(["08", "D08", "D09"]):
        expect(page.locator("#heading")).to_have_text("RC3563 screen · " + label)
        field("condition").select_option("clear")
        for name, value in [("v", "7.7"), ("ir", str(7 + i)), ("temp", "21")]:
            expect(field(name)).to_have_value("")
            field(name).fill(value)
        if not i:
            field("group").fill("Training comparison")
        expect(field("group")).to_have_value("Training comparison")
        click("Save and screen next · " + ["D08", "D09", "D10"][i])
    expect(page.locator("#heading")).to_have_text("RC3563 screen · D10")
    field("condition").select_option("concern")
    field("notes").fill("Training defect")
    save()
    expect(page.locator("main")).to_contain_text("Training defect")
    click("Stock")
    click("Open")
    click("Record decision")
    expect(page.locator("#entry")).to_contain_text("Unknown")
    expect(page.locator("#entry")).to_contain_text("-1.000 mΩ · 0 mV vs median of 3")
    field("grade").select_option("candidate")
    field("reason").fill("Training comparison only")
    click("Save and review D08")
    expect(page.locator("#heading")).to_have_text("Record decision · D08")
    expect(field("reason")).to_have_value("")
    expect(field("grade")).to_have_value("")
    field("grade").select_option("retest")
    field("reason").fill("Synthetic contact check")
    save()
    click("Stock")
    page.locator("article.tile").filter(has_text="D09").get_by_role("button", name="Screen", exact=True).click()
    field("condition").select_option("clear")
    for name, value in dict(v="7.7", ir="9", temp="21", group="Separate trial").items():
        field(name).fill(value)
    save()
    click("Stock")
    click("Open")
    expect(page.locator("main")).to_contain_text("-0.500 mΩ · 0 mV vs median of 2")
    expect(page.locator("main")).to_contain_text("At decision · -1.000 mΩ · 0 mV vs median of 3")
    click("Change path")
    field("path").select_option("full")
    save()
    expect(page.locator("main")).to_contain_text("Evidence missing")
    expect(page.locator("main")).to_contain_text("Candidate unavailable · needs controlled discharge")
    click("Records")
    click("Print report")
    expect(page.locator("main")).to_contain_text("storage retention")
    expect(page.locator("main")).to_contain_text("At decision · -1.000 mΩ · 0 mV vs median of 3")
    expect(page.locator("main")).to_contain_text("Fast screen · Training comparison only")
    expect(page.locator("main")).to_contain_text("Training defect")
    state = page.request.get(base + "/api/state").json()["state"]
    assert not state["jobs"]
    assert [m["grade"] for m in state["modules"]] == ["candidate", "retest", "pending", "pending"]
    assert state["modules"][-1]["hold"]
    assert not errors, errors
    page.close()
    print(f"OK {width} px · new job draft, three screens, a defect, two decisions and Fast report")


if __name__ == "__main__":
    run(fast)
