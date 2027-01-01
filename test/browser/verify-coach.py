"""实机验证「新手指引」：走完 菜单→选角→配卡→对局 全链路，截图留证。

前置：本地起一个静态服务器指向客户端文件，例如
  python3 -m http.server 8899 --bind 127.0.0.1 --directory <客户端目录>
可用环境变量覆盖：COACH_URL（默认 http://127.0.0.1:8899/index.html）、COACH_SHOTS_DIR（默认 /workspace/shots）
"""
import json, os, subprocess, time
from playwright.sync_api import sync_playwright

OUT = os.environ.get("COACH_SHOTS_DIR", "/workspace/shots")
URL = os.environ.get("COACH_URL", "http://127.0.0.1:8899/index.html")
os.makedirs(OUT, exist_ok=True)

def rects(page, sel_a, sel_b):
    a = page.locator(sel_a).first.bounding_box()
    b = page.locator(sel_b).first.bounding_box()
    if not a or not b:
        return None
    overlap = not (a["x"] + a["width"] < b["x"] or a["x"] > b["x"] + b["width"]
                   or a["y"] + a["height"] < b["y"] or a["y"] > b["y"] + b["height"])
    return overlap

report = {}
with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--no-sandbox"])
    ctx = browser.new_context(viewport={"width": 1360, "height": 900})
    page = ctx.new_page()
    errs = []
    page.on("pageerror", lambda e: errs.append(str(e)))
    page.on("console", lambda m: errs.append("console:" + m.text) if m.type == "error" else None)

    page.goto(URL, wait_until="load")
    page.wait_for_timeout(1600)

    bubble = page.locator(".coach-bubble")
    report["auto_shown"] = bubble.is_visible()
    report["step1_title"] = page.locator(".coach-bubble h3").inner_text()
    report["step1_count"] = page.locator(".coach-count").inner_text()
    report["spot_visible"] = page.locator(".coach-spot").is_visible()
    page.screenshot(path=OUT + "/coach-1-menu.png")

    # 第 2 步：点击高亮的「本地 2v2」
    page.click('[data-coach="next"]')
    page.wait_for_timeout(200)
    report["step2_title"] = page.locator(".coach-bubble h3").inner_text()
    report["step2_hint"] = page.locator(".coach-hint").inner_text()
    report["step2_covers_target"] = rects(page, ".coach-bubble", '[data-action="menu-local"]')
    page.screenshot(path=OUT + "/coach-2-menu-start.png")

    # 进入选角
    page.click('[data-action="menu-local"]')
    page.wait_for_timeout(500)
    report["step3_title"] = page.locator(".coach-bubble h3").inner_text()
    report["step3_spot_on_roles"] = page.locator(".coach-spot").is_visible()
    page.screenshot(path=OUT + "/coach-3-roles.png")

    page.click('[data-coach="next"]')
    page.wait_for_timeout(200)
    report["step4_title"] = page.locator(".coach-bubble h3").inner_text()
    report["step4_text"] = page.locator(".coach-bubble p").inner_text()

    # 选满四名角色 → until 条件应自动推进
    picks = [(0, "奏"), (1, "今在"), (2, "植物"), (3, "重剑")]
    for slot, role in picks:
        page.click('[data-action="select-role"][data-player="%d"][data-role="%s"]' % (slot, role))
        page.wait_for_timeout(160)
    report["step5_title_after_4_picks"] = page.locator(".coach-bubble h3").inner_text()
    report["step5_spot_target"] = page.locator(".coach-spot").is_visible()
    page.screenshot(path=OUT + "/coach-4-roles-picked.png")

    # 进入配卡
    page.click('[data-action="to-decks"]')
    page.wait_for_timeout(500)
    report["step6_title"] = page.locator(".coach-bubble h3").inner_text()
    page.screenshot(path=OUT + "/coach-5-decks.png")

    page.click('[data-coach="next"]')
    page.wait_for_timeout(200)
    report["step7_title"] = page.locator(".coach-bubble h3").inner_text()
    report["step7_covers_target"] = rects(page, ".coach-bubble", '[data-action="start-game"]')

    # 开始对局
    page.click('[data-action="start-game"]')
    page.wait_for_timeout(900)
    report["step8_title"] = page.locator(".coach-bubble h3").inner_text()
    report["in_battle"] = page.locator("#gameScreen").is_visible()
    page.screenshot(path=OUT + "/coach-6-battle.png")

    for i, key in enumerate(["battle-units", "battle-band", "battle-endturn"]):
        page.click('[data-coach="next"]')
        page.wait_for_timeout(250)
        report["battle_step_" + str(i)] = page.locator(".coach-bubble h3").inner_text()
    page.screenshot(path=OUT + "/coach-7-battle-tips.png")

    # 跳过 → 不再自动弹出
    page.click('[data-coach="skip"]')
    page.wait_for_timeout(400)
    report["after_skip_visible"] = bubble.is_visible()
    report["coach_marker"] = page.evaluate("localStorage.getItem('starhold-coach-v1')")

    page.reload(wait_until="load")
    page.wait_for_timeout(1600)
    report["reload_auto_shown"] = bubble.is_visible()

    # 主菜单「新手指引」入口可随时重看
    page.click('[data-action="open-coach"]')
    page.wait_for_timeout(400)
    report["replay_visible"] = bubble.is_visible()
    report["replay_title"] = page.locator(".coach-bubble h3").inner_text()
    page.screenshot(path=OUT + "/coach-8-replay.png")

    report["page_errors"] = errs
    browser.close()

print(json.dumps(report, ensure_ascii=False, indent=2))
