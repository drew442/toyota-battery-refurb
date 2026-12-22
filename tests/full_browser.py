"""Run two fictional F6 cycles on one shelf module and review the Full evidence."""
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

from playwright.sync_api import expect
from browser_support import viewport

from pack_browser import run


def at(minutes):
    return (datetime(2025, 2, 1) + timedelta(minutes=minutes)).isoformat(timespec="minutes")


def reminders(browser, base, width, end):
    """Move the browser clock through a saved window without touching the server clock."""
    ctx = browser.new_context(**viewport(width, 740), timezone_id="Australia/Sydney")
    tab = ctx.new_page()
    start = datetime.fromisoformat(at(end + 29)).replace(tzinfo=ZoneInfo("Australia/Sydney"))
    tab.clock.install(time=start - timedelta(minutes=1))
    tab.clock.pause_at(start)
    tab.goto(base)
    before = tab.request.get(base + "/api/state").json()["state"]
    tab.get_by_role("button", name="Shelf", exact=True).click()
    tab.get_by_role("button", name="Next", exact=True).click()
    expect(tab.locator("main")).to_contain_text("Scheduled")
    tab.clock.fast_forward(60000)
    expect(tab.locator("main")).to_contain_text("Due now", timeout=1200)
    tab.get_by_role("button", name="Record reading", exact=True).click()
    expect(tab.locator("#heading")).to_contain_text("M001")
    expect(tab.locator("#entry")).to_contain_text("000-SIM-FULL")
    expect(tab.locator('#entry [name="v"]')).to_be_focused()
    tab.fill('#entry [name="v"]', "7.6")
    tab.press('#entry [name="v"]', "Enter")
    expect(tab.locator('#entry [name="temp"]')).to_be_focused()
    expect(tab.locator(".saveBar button.primary")).to_be_in_viewport(ratio=1)
    tab.check('#entry [name="confirm"]')
    tab.clock.fast_forward(1800000)
    expect(tab.locator("#reviewNow")).to_contain_text("Due now")
    tab.clock.fast_forward(1000)
    expect(tab.locator("#reviewNow")).to_contain_text("Window missed")
    expect(tab.locator("#reviewPreview")).to_contain_text("Within")
    expect(tab.locator('#entry [name="at"]')).to_have_value(at(end + 30))
    expect(tab.locator('#entry [name="v"]')).to_have_value("7.6")
    expect(tab.locator('#entry [name="confirm"]')).to_be_checked()
    tab.get_by_role("button", name="Use current time").click()
    expect(tab.locator('#entry [name="confirm"]')).not_to_be_checked()
    expect(tab.locator('#entry [name="at"]')).to_have_value(at(end + 60) + ":01")
    expect(tab.locator("#reviewPreview")).to_contain_text("Late")
    assert tab.evaluate("document.querySelector('dialog').scrollWidth <= document.querySelector('dialog').clientWidth")
    tab.get_by_role("button", name="Close", exact=True).click()
    tab.get_by_role("button", name="Stock", exact=True).click()
    tab.fill('[name="filter"]', "M001")
    expect(tab.locator("[data-wait]")).to_contain_text("Window missed")
    tab.clock.set_system_time(start)
    tab.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    expect(tab.locator("[data-wait]")).to_contain_text("Scheduled")
    tab.clock.set_system_time(start + timedelta(minutes=2))
    tab.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    expect(tab.locator("[data-wait]")).to_contain_text("Due now")
    expect(tab.locator('[name="filter"]')).to_have_value("M001")
    expect(tab.locator('[name="filter"]')).to_be_focused()
    assert tab.request.get(base + "/api/state").json()["state"] == before
    ctx.close()


def clock_change(browser, base, width):
    """Both observations say 02:15, but Sydney clocks moved back in between."""
    page = browser.new_page(**viewport(width, 760), timezone_id="Australia/Sydney")
    page.set_default_timeout(4000)
    page.goto(base)

    def click(name):
        page.get_by_role("button", name=name, exact=True).first.click()

    def fill(**fields):
        for name, value in fields.items():
            page.fill(f'#entry [name="{name}"]', str(value))

    def save():
        with page.expect_response(base + "/api/action") as response:
            click("Save record")
        assert response.value.ok, response.value.text()
        expect(page.locator("dialog")).to_be_hidden()

    click("Add one or scan QR")
    save()
    click("Record screen")
    page.select_option("[name=condition]", "clear")
    fill(at="2024-10-06T02:15", v=7.6, ir=8, temp=22, group="Fictional method")
    expect(page.locator("#entry")).to_contain_text("Clock skipped", timeout=1000)
    assert not page.locator("#entry").evaluate("f => f.checkValidity()")
    fill(at="2025-04-06T01:30")
    expect(page.locator("#timeChoice")).to_have_count(0)
    save()
    click("Change path")
    page.select_option("[name=path]", "full")
    save()
    click("Retention")
    repeated = "2025-04-06T02:15"
    first, second = "2025-04-05T15:15:00.000Z", "2025-04-05T16:15:00.000Z"
    fill(at=repeated, v=7.8, temp=23, hours=1, group="Fictional storage")
    choice = page.locator("#timeChoice")
    expect(choice).to_have_value("")
    expect(choice).to_contain_text("UTC+11:00")
    expect(choice).to_contain_text("UTC+10:00")
    assert not page.locator("#entry").evaluate("f => f.checkValidity()")
    choice.select_option(first)
    save()
    page.reload()
    expect(page.locator("main")).to_contain_text("second occurrence")
    click("Record reading")
    fill(at=repeated, v=7.7, temp=22)
    choice.select_option(first)
    expect(page.locator("#reviewPreview")).to_contain_text("Early")
    page.check("[name=confirm]")
    choice.select_option(second)
    expect(page.locator("[name=confirm]")).not_to_be_checked()
    expect(page.locator("#reviewPreview")).to_contain_text("Within")
    page.check("[name=confirm]")
    save()
    result = page.request.get(base + "/api/state").json()["state"]["modules"][0]
    assert not result["hold"]
    assert result["retention"]["start"] == first
    assert result["retention"]["end"] == result["retention"]["due"] == second
    page.close()
    print(f"OK {width} px · skipped hour blocked and both Sydney 02:15 observations retained")


def full(browser, base, width, missed=False):
    context = browser.new_context(**viewport(width, 850), timezone_id="Australia/Sydney")
    page = context.new_page()
    page.set_default_timeout(4500)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(base)

    def click(name):
        page.get_by_role("button", name=name, exact=True).first.click()

    def control(name):
        return page.locator(f'#entry [name="{name}"]')

    def fill(**values):
        for name, value in values.items():
            control(name).fill(str(value))

    def save():
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
        assert page.evaluate("document.querySelector('dialog').scrollWidth <= document.querySelector('dialog').clientWidth")
        with page.expect_response(base + "/api/action") as result:
            page.locator("#entry button.primary").last.click()
        assert result.value.ok, result.value.text()
        expect(page.locator("dialog")).not_to_be_visible()

    click("Add one or scan QR")
    fill(serial="000-SIM-FULL")
    save()
    click("Change path")
    control("path").select_option("full")
    save()
    click("Record screen")
    control("condition").select_option("clear")
    fill(at=at(0), v=7.7, ir=7.4, temp=22, group="Simulated screen")
    save()
    click("Set bench method")
    control("provenance").select_option("workshop")
    for name in ("ref", "firmware", "setup", "sequence", "charge", "discharge", "limits", "stops", "criteria"):
        control(name).fill("Synthetic " + name)
    page.get_by_text("Guide repeated cycles", exact=True).click()
    control("order").select_option("CD")
    fill(cycles=2, reviewMin=30, reviewMax=60)
    save()

    def phase(kind, cycle, start, end, amount):
        click("Log F6 start")
        expect(control("phase")).to_have_value(kind)
        expect(control("cycle")).to_have_value(str(cycle))
        expect(control("observedA")).to_have_value("")
        control("channel").select_option("B3")
        fill(at=at(start), setA=1, observedA=1)
        click("Display matches saved method")
        expect(control("setup")).to_have_value(f"Synthetic ref · Synthetic {kind} · Synthetic limits")
        save()
        page.reload()
        click("Record phase end")
        control("stop").select_option("normal")
        expect(control("mah")).to_have_value("")
        fill(at=at(end), mah=amount, actualA=1, temp=23, v=7.5, message="Fictional endpoint")
        if kind == "discharge":
            control("comparable").check()
            fill(group="Synthetic comparison")
        save()
        page.reload()
        click("Confirm vacancy")
        fill(location="Simulated rack")
        control("confirm").check()
        save()
        page.reload()
        if kind == "charge" and cycle == 1 and not missed:
            reminders(browser, base, width, end)
        expect(page.locator("main")).to_contain_text("Window missed")
        click("Record reading")
        expect(control("v")).to_have_value("")
        expect(control("temp")).to_have_value("")
        expect(page.get_by_role("button", name="Restore unsaved fields")).to_have_count(0)
        expect(page.locator("#reviewPreview")).to_contain_text("Late")
        if missed:
            fill(at=at(end + 60) + ":01", v=7.6, temp=22)
            control("confirm").check()
            expect(page.locator("#reviewPreview")).to_contain_text("Late")
            save()
            page.reload()
            click("Stock")
            click("Open")
            expect(page.locator("main")).to_contain_text("outside the agreed window")
            expect(page.get_by_role("button", name="Log F6 start")).to_have_count(0)
            click("Record recheck")
            fill(resolution="Fictional review of delayed observation")
            save()
            expect(page.get_by_role("button", name="Record screen", exact=True)).to_be_visible()
            state = page.request.get(base + "/api/state").json()["state"]
            module, = state["modules"]
            assert module["history"][-2]["action"] == "recheck"
            assert module["history"][-2]["details"]["at"].endswith(":01.000Z")
            assert not module["hold"] and not module["screen"] and not module["capacity"]
            return
        fill(at=at(end + 29))
        expect(page.locator("#reviewPreview")).to_contain_text("Early")
        control("confirm").check()
        fill(at=at(end + 40), v=7.6, temp=22)
        expect(control("confirm")).not_to_be_checked()
        expect(page.locator("#reviewPreview")).to_contain_text("Within")
        if cycle == 1 and kind == "charge":
            page.reload()
            click("Record reading")
            expect(control("v")).to_have_value("")
            click("Restore unsaved fields")
            expect(control("v")).to_have_value("7.6")
            expect(page.locator("#reviewPreview")).to_contain_text("Within")
            other = page.context.new_page()
            other.goto(base)
            other.get_by_role("button", name="Open", exact=True).first.click()
            other.get_by_role("button", name="Record reading", exact=True).click()
            for name, value in dict(at=at(end + 40), v="7.6", temp="22").items():
                other.locator(f'#entry [name="{name}"]').fill(value)
            other.locator('#entry [name="confirm"]').check()
            with other.expect_response(base + "/api/action") as result:
                other.locator("#entry button.primary").last.click()
            assert result.value.ok
            other.close()
            page.reload()
        else:
            control("confirm").check()
            save()

    phase("charge", 1, 1, 361, 6000)
    if missed:
        assert not errors, errors
        context.close()
        print(f"OK {width} px · one second late, hold after reload, recheck and fresh screen required")
        return
    phase("discharge", 1, 410, 701, 4850)
    phase("charge", 2, 750, 1110, 6000)
    phase("discharge", 2, 1160, 1463, 5050)
    expect(page.locator("main")).to_contain_text("4850 → 5050 mAh · +200 mAh delivered")
    click("F6 bench")
    page.get_by_text("Channel history", exact=True).click()
    expect(page.get_by_text("B3 · 12 events", exact=True)).to_be_visible()
    click("Stock")
    click("Open")
    click("Retention")
    fill(at=at(2400), v=7.8, temp=22, hours=24, group="Synthetic charged preparation after conditioning")
    save()
    click("Record reading")
    fill(at=at(3840), v=7.75, temp=22)
    control("confirm").check()
    save()
    expect(page.locator("main")).to_contain_text("50 mV loss")
    click("Load result")
    fill(at=at(3850), group="Synthetic load", before=7.75, under=7.55, amps=2, seconds=3, temp=22)
    control("confirm").check()
    save()
    expect(page.locator("main")).to_contain_text("200 mV sag")
    click("Record decision")
    control("grade").select_option("candidate")
    fill(reason="Reviewed synthetic evidence")
    save()
    page.reload()
    click("Stock")
    click("Open")
    expect(page.locator("main")).to_contain_text("Reviewed synthetic evidence")
    final = page.request.get(base + "/api/state").json()["state"]
    assert not final["jobs"]
    assert final["shelf"]["path"] == "full"
    module, = final["modules"]
    assert module["grade"] == "candidate"
    assert module["protocol"]["complete"]
    assert module["capacity"]["mah"] == 5050
    assert module["run"] is None and module["wait"] is None
    assert not errors, errors
    context.close()
    print(f"OK {width} px · shelf Full, two cycles, review windows, gain, retention, load and decision")


if __name__ == "__main__":
    run(clock_change)
    run(lambda browser, base, width: full(browser, base, width, missed=True))
    run(full)
