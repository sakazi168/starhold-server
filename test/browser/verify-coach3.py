"""新手指引 · 阶段回退用例：从对局退回主菜单后，引导应回退到该阶段的第 1 步。

前置：同上，需要本地静态服务器（见 verify-coach.py 顶部说明）。
"""
import json, os
from playwright.sync_api import sync_playwright

OUT = os.environ.get("COACH_SHOTS_DIR", "/workspace/shots")
URL = os.environ.get("COACH_URL", "http://127.0.0.1:8899/index.html")
report = {}

def dismiss_modal(page):
    for sel in ['[data-action="heavy-skip"]', '[data-action="dismiss-modal"]']:
        loc = page.locator(sel)
        if loc.count() and loc.first.is_visible():
            loc.first.click(); page.wait_for_timeout(250); break

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--no-sandbox"])
    page = browser.new_page(viewport={"width": 1360, "height": 900})
    errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))
    page.goto(URL, wait_until="load")
    page.wait_for_timeout(1500)
    page.click('[data-coach="next"]')
    page.click('[data-action="menu-local"]')
    page.wait_for_timeout(400)
    page.click('[data-coach="next"]')
    for slot, role in [(0, "奏"), (1, "今在"), (2, "植物"), (3, "重剑")]:
        page.click('[data-action="select-role"][data-player="%d"][data-role="%s"]' % (slot, role))
        page.wait_for_timeout(130)
    page.click('[data-action="to-decks"]')
    page.wait_for_timeout(400)
    page.click('[data-coach="next"]')
    page.click('[data-action="start-game"]')
    page.wait_for_timeout(900)
    dismiss_modal(page)
    report["battle_step"] = page.locator(".coach-bubble h3").inner_text()

    # 对局中 → 齿轮 → 返回主菜单（需确认）
    page.click('[data-action="open-settings"]')
    page.wait_for_timeout(350)
    page.click('[data-action="request-reset"]')
    page.wait_for_timeout(350)
    confirm = page.locator('[data-action="confirm-modal"]')
    if confirm.count() and confirm.first.is_visible():
        confirm.first.click()
    page.wait_for_timeout(900)
    report["after_back_title"] = page.locator(".coach-bubble h3").inner_text()
    report["after_back_count"] = page.locator(".coach-count").inner_text()
    report["back_to_menu"] = page.locator('[data-action="menu-local"]').is_visible()
    report["rewound"] = report["after_back_title"] == "欢迎来到星垒" and report["after_back_count"].startswith("第 1 ")
    page.screenshot(path=OUT + "/coach-13-stage-rewind.png")
    report["page_errors"] = errs
    browser.close()

print(json.dumps(report, ensure_ascii=False, indent=2))
