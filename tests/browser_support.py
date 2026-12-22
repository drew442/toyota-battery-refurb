"""Shared Playwright settings for the phone and desktop rehearsals."""
import os


def launch_browser(pw):
    engine = os.getenv("BENCH_BROWSER", "chromium")
    if engine == "webkit":
        return pw.webkit.launch()
    if engine == "chromium":
        return pw.chromium.launch(executable_path=os.getenv("CHROME") or None)
    raise ValueError("BENCH_BROWSER must be chromium or webkit")


def viewport(width, height, *, touch=False):
    phone = width == 360
    return {
        "viewport": {"width": width, "height": height},
        "is_mobile": phone,
        "has_touch": phone or touch,
        "device_scale_factor": 2 if phone else 1,
    }
