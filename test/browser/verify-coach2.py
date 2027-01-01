"""新手指引 · 第二轮验证：结算阶段、手机横屏、404 来源、回归全链路。

前置：同上，需要本地静态服务器（见 verify-coach.py 顶部说明）。
"""
import json, os
from playwright.sync_api import sync_playwright

OUT = os.environ.get("COACH_SHOTS_DIR", "/workspace/shots")
URL = os.environ.get("COACH_URL", "http://127.0.0.1:8899/index.html")
report = {}

def dismiss_modal(page):
    """关掉挡路的对局弹窗（重剑回合初天赋等）。"""
    for sel in ['[data-action="heavy-skip"]', '[data-action="dismiss-modal"]']:
        loc = page.locator(sel)
        if loc.count() and loc.first.is_visible():
            loc.first.click()
            page.wait_for_timeout(250)
            break

def walk_to_battle(page):
    page.click('[data-coach="next"]')
    page.click('[data-action="menu-local"]')
    page.wait_for_timeout(400)
    page.click('[data-coach="next"]')
    for slot, role in [(0, "奏"), (1, "今在"), (2, "植物"), (3, "重剑")]:
        page.click('[data-action="select-role"][data-player="%d"][data-role="%s"]' % (slot, role))
        page.wait_for_timeout(140)
    page.click('[data-action="to-decks"]')
    page.wait_for_timeout(400)
    page.click('[data-coach="next"]')
    page.click('[data-action="start-game"]')
    page.wait_for_timeout(900)
    dismiss_modal(page)

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--no-sandbox"])

    ctx = browser.new_context(viewport={"width": 1360, "height": 900})
    page = ctx.new_page()
    errs, failed = [], []
    page.on("pageerror", lambda e: errs.append(str(e)))
    page.on("response", lambda r: failed.append("%d %s" % (r.status, r.url)) if r.status >= 400 else None)

    page.goto(URL, wait_until="load")
    page.wait_for_timeout(1500)
    walk_to_battle(page)
    report["battle_step"] = page.locator(".coach-bubble h3").inner_text()
    page.screenshot(path=OUT + "/coach-9-battle-band.png")

    page.click('[data-coach="next"]')
    page.click('[data-coach="next"]')
    page.wait_for_timeout(300)
    report["band_step"] = page.locator(".coach-bubble h3").inner_text()
    a = page.locator(".coach-bubble").bounding_box()
    b = page.locator("#bandBottom").bounding_box()
    report["band_overlaps_target"] = bool(a and b and not (a["x"]+a["width"] < b["x"] or a["x"] > b["x"]+b["width"] or a["y"]+a["height"] < b["y"] or a["y"] > b["y"]+b["height"]))
    page.screenshot(path=OUT + "/coach-9b-battle-band.png")

    page.click('[data-action="open-settings"]')
    page.wait_for_timeout(350)
    page.click('[data-action="surrender"]')
    page.wait_for_timeout(350)
    page.click('[data-action="confirm-modal"]')
    page.wait_for_timeout(1000)
    report["result_step"] = page.locator(".coach-bubble h3").inner_text()
    report["result_visible"] = page.locator(".coach-bubble").is_visible()
    page.screenshot(path=OUT + "/coach-10-result.png")

    page.click('[data-coach="next"]')
    page.wait_for_timeout(500)
    report["after_result_next_visible"] = page.locator(".coach-bubble").is_visible()
    report["page_errors"] = errs
    report["failed_requests"] = failed
    ctx.close()

    ctx2 = browser.new_context(viewport={"width": 844, "height": 390}, is_mobile=True, has_touch=True)
    p2 = ctx2.new_page()
    errs2 = []
    p2.on("pageerror", lambda e: errs2.append(str(e)))
    p2.goto(URL, wait_until="load")
    p2.wait_for_timeout(1500)
    report["mobile_auto_shown"] = p2.locator(".coach-bubble").is_visible()
    report["mobile_bubble_box"] = p2.locator(".coach-bubble").bounding_box()
    report["mobile_body_padding"] = p2.evaluate("getComputedStyle(document.body).paddingBottom")
    report["mobile_h_overflow"] = p2.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
    p2.screenshot(path=OUT + "/coach-11-mobile-menu.png")
    p2.click('[data-coach="next"]')
    p2.wait_for_timeout(200)
    p2.click('[data-action="menu-local"]')
    p2.wait_for_timeout(600)
    report["mobile_roles_step"] = p2.locator(".coach-bubble h3").inner_text()
    report["mobile_body_padding_roles"] = p2.evaluate("getComputedStyle(document.body).paddingBottom")
    report["mobile_h_overflow_roles"] = p2.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
    p2.screenshot(path=OUT + "/coach-12-mobile-roles.png")
    report["mobile_page_errors"] = errs2
    browser.close()

print(json.dumps(report, ensure_ascii=False, indent=2))
