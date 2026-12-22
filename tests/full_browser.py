"""Run two fictional F6 cycles on one shelf module and review the Full evidence."""
from datetime import datetime, timedelta

from playwright.sync_api import expect

from pack_browser import run


def at(minutes):
    return (datetime(2025, 2, 1) + timedelta(minutes=minutes)).isoformat(timespec="minutes")


def full(browser, base, width):
    context = browser.new_context(viewport={"width": width, "height": 850}, timezone_id="Australia/Sydney")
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
        expect(page.locator("main")).to_contain_text("Window missed")
        click("Record reading")
        expect(control("v")).to_have_value("")
        expect(control("temp")).to_have_value("")
        expect(page.get_by_role("button", name="Restore unsaved fields")).to_have_count(0)
        expect(page.locator("#reviewPreview")).to_contain_text("Late")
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
    run(full)
