"""Exercise the empty workshop shortcuts and interrupted pack intake."""
import uuid

from playwright.sync_api import expect
from pack_browser import run


def fast(browser, base, width):
    page = browser.new_page(viewport={"width": width, "height": 640 if width == 360 else 860}, has_touch=True)
    page.set_default_timeout(4500)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(base)

    def click(label):
        page.get_by_role("button", name=label, exact=True).first.tap()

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
    expect(field("condition")).to_be_focused()
    field("condition").select_option("concern")
    expect(page.locator("[data-next]")).to_be_hidden()
    expect(page.locator("#readings")).to_be_hidden()
    expect(page.locator(".saveBar button.primary")).to_have_text("Save hold")
    field("condition").select_option("clear")
    expect(field("notes")).not_to_have_attribute("required", "")
    for i, label in enumerate(["08", "D08", "D09"]):
        expect(page.locator("#heading")).to_have_text("RC3563 screen · " + label)
        field("condition").select_option("clear")
        expect(field("v")).to_be_visible()
        assert abs(field("v").bounding_box()["y"] - field("ir").bounding_box()["y"]) < 1
        for name, value in [("v", "7.7"), ("ir", str(7 + i)), ("temp", "21")]:
            expect(field(name)).to_have_value("")
            field(name).fill(value)
            expect(field(name)).to_have_attribute("inputmode", "decimal")
            field(name).press("Enter")
            expect(field({"v": "ir", "ir": "temp", "temp": "group"}[name])).to_be_focused()
        if not i:
            field("group").fill("Training comparison")
        expect(field("group")).to_have_value("Training comparison")
        expect(page.locator(".saveBar button.primary")).to_be_in_viewport(ratio=1)
        expect(page.locator("[data-next]")).to_be_in_viewport(ratio=1)
        click("Save and screen next · " + ["D08", "D09", "D10"][i])
    expect(page.locator("#heading")).to_have_text("RC3563 screen · D10")
    field("condition").select_option("concern")
    expect(field("notes")).to_have_attribute("required", "")
    expect(page.locator(".saveBar button.primary")).to_be_in_viewport(ratio=1)
    field("notes").fill("Training defect")
    save()
    expect(page.locator("main")).to_contain_text("Training defect")
    click("Stock")
    click("Decide")
    expect(field("grade")).to_be_focused()
    expect(page.locator("#entry")).to_contain_text("000AA")
    expect(page.locator("[data-decide]")).to_be_in_viewport(ratio=1)
    expect(page.locator("#entry")).to_contain_text("Unknown")
    expect(page.locator("#entry")).to_contain_text("-1.000 mΩ · 0 mV vs median of 3")
    field("grade").select_option("candidate")
    field("reason").fill("Training comparison only")
    click("Save and review D08")
    expect(page.locator("#heading")).to_have_text("Record decision · D08")
    expect(page.locator("#entry")).to_contain_text("000BB")
    expect(field("reason")).to_have_value("")
    expect(field("grade")).to_have_value("")
    field("grade").select_option("retest")
    field("reason").fill("Synthetic contact check")
    save()
    click("Stock")
    page.locator("article.tile").filter(has_text="D09").get_by_role("button", name="Open", exact=True).click()
    click("Repeat screen")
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


def batches(browser, base, width):
    page = browser.new_page(viewport={"width": width, "height": 640}, has_touch=True)
    page.set_default_timeout(3500)
    page.goto(base)

    def tap(label):
        page.get_by_role("button", name=label, exact=True).first.tap()

    def field(name):
        return page.locator(f'#entry [name="{name}"]')

    page.evaluate("localStorage.setItem('group-shelf', 'Earlier comparison')")
    for labels in ("Old01\nOld02", "New01,000SIM01\nNew02,000SIM02"):
        tap("Paste labels")
        field("source").fill("Same training lot")
        field("lines").fill(labels)
        tap("Register modules")
        expect(page.locator("dialog")).to_be_hidden()
    page.locator("article.tile").filter(has_text="New01").get_by_role("button", name="Screen").tap()
    expect(page.locator("[data-next]")).to_have_text("Save and screen next · New02")
    expect(field("group")).to_have_value("")
    tap("Close")
    tap("Paste labels")
    field("source").fill("Same training lot")
    field("lines").fill("Last01,000SIM03\nLast02,000SIM04")
    expect(page.locator("[data-first]")).to_be_in_viewport(ratio=1)
    tap("Register and screen first")
    expect(page.locator("#heading")).to_have_text("RC3563 screen · Last01")
    expect(page.locator("#entry")).to_contain_text("000SIM03")
    expect(field("group")).to_have_value("")
    field("condition").select_option("clear")
    for name, value in dict(v="7.6", ir="8", temp="22", group="Trial").items():
        field(name).fill(value)
    tap("Save and screen next · Last02")
    expect(page.locator("#heading")).to_have_text("RC3563 screen · Last02")
    expect(field("group")).to_have_value("Trial")
    expect(page.locator("[data-next]")).to_have_count(0)
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    page.reload()
    tap("Stock")
    page.locator("article.tile").filter(has_text="Last02").get_by_role("button", name="Screen").tap()
    expect(field("group")).to_have_value("")
    expect(page.locator("[data-next]")).to_have_count(0)
    state = page.request.get(base + "/api/state").json()["state"]
    assert [m["label"] for m in state["modules"] if m["screen"]] == ["Last01"]
    tap("Close")
    tap("Paste labels")
    field("lines").fill("Retry01\nRetry02")

    def lose_reply(route):
        committed = route.fetch()
        assert committed.ok
        other = page.request.post(
            base + "/api/action",
            headers={"X-Workshop": "1"},
            data={"version": committed.json()["state"]["version"], "token": str(uuid.uuid4()),
                  "command": {"action": "add", "job": "shelf", "rows": [
                      {"label": "Other", "location": "Training rack", "source": "Training lot"}
                  ]}},
        )
        assert other.ok
        route.abort()

    page.route("**/api/action", lose_reply, times=1)
    tap("Register and screen first")
    expect(page.locator("#error")).not_to_be_empty()
    tap("Register and screen first")
    expect(page.locator("dialog")).to_be_hidden()
    expect(page.locator("article.tile")).to_have_count(9)
    expect(page.locator("article.tile").filter(has_text="Retry01")).to_have_count(1)
    expect(page.locator("article.tile").filter(has_text="Other")).to_have_count(1)
    page.close()
    print(f"OK {width} px · separate batches, direct intake, group reset and lost reply recovery")


if __name__ == "__main__":
    run(batches)
    run(fast)
