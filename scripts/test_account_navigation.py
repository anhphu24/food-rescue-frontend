"""ローカル結合環境で顧客ヘッダー・セッションを Chromium から検証する。"""
import argparse
import os
from pathlib import Path
import re
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright


def run(page, base, accounts, width, evidence=None):
    def route(path):
        page.goto(base + "/#" + path, wait_until="domcontentloaded")

    def button(label):
        return page.get_by_role("button", name=label, exact=True)

    def session():
        return page.request.get(base + "/api/v1/auth/me")

    def login(account, destination="/mypage"):
        email, password = accounts[account]
        page.locator('input[type="email"]').fill(email)
        page.locator('input[type="password"]').fill(password)
        page.locator('button[type="submit"]').click()
        page.wait_for_url("**/#" + destination)
        response = session()
        assert response.status == 200
        return response.json()["user"]["id"]

    def open_menu():
        trigger = button("アカウントメニュー")
        trigger.click()
        expect(trigger).to_have_attribute("aria-expanded", "true")
        panel_id = trigger.get_attribute("aria-controls")
        assert panel_id
        panel = page.locator('[id="' + panel_id + '"]')
        expect(panel).to_be_visible()
        return trigger, panel

    def logout():
        _, panel = open_menu()
        with page.expect_response(lambda r: r.url.endswith("/auth/logout")) as event:
            panel.get_by_text("ログアウト", exact=True).click()
        assert 200 <= event.value.status < 300
        page.wait_for_url("**/#/")
        expect(guest).to_be_visible()
        assert session().status in (401, 403)

    guest = page.get_by_label("ログイン・アカウント", exact=True)
    route("/")
    guest.click()
    page.wait_for_url("**/#/auth")
    route("/mypage")
    page.wait_for_url("**/#/auth*")
    first = login(0)
    wallet = page.request.get(base + "/api/v1/me/coupons")
    assert wallet.status == 200
    owned = wallet.json()["results"]
    if not owned:
        raise AssertionError("最初の検証用顧客に所有クーポンが必要です。")
    private_token = owned[0]["token"]
    pending = []
    page.route("**/auth/me", lambda request: pending.append(request))
    page.reload(wait_until="domcontentloaded")
    expect(page.get_by_label("アカウントを確認中", exact=True)).to_be_visible()
    expect(guest).to_have_count(0)
    expect(page.locator('input[type="password"]')).to_have_count(0)
    assert len(pending) == 1
    with page.expect_response(lambda r: r.url.endswith("/auth/me") and r.status == 200):
        pending[0].continue_()
    expect(button("アカウントメニュー")).to_be_visible()
    assert len(pending) == 1
    page.unroute("**/auth/me")

    page.route("**/auth/me", lambda r: r.fulfill(status=503, json={"detail": "検証用エラー"}))
    page.reload()
    retry = button("再確認する")
    expect(retry).to_be_visible()
    expect(page.locator('input[type="password"]')).to_have_count(0)
    page.unroute("**/auth/me")
    retry.click()
    expect(button("アカウントメニュー")).to_be_visible()
    profile = page.locator("main")
    profile_id = profile.get_by_text(re.compile(r"^ID:")).first
    expect(profile_id).to_be_visible()
    member = profile_id.inner_text().split(":", 1)[1].strip()
    assert member
    trigger, panel = open_menu()
    expect(panel).to_contain_text(member)
    assert page.url.endswith("/mypage")
    assert session().status == 200
    actual_name = profile.locator("h1").inner_text().removesuffix(" さん").strip()
    assert actual_name and trigger.inner_text().strip() == actual_name[0]
    if evidence:
        evidence.mkdir(parents=True, exist_ok=True)
        profile_id.evaluate("el => el.dataset.qaPrivate = 'true'")
        page.screenshot(
            path=str(evidence / f"auth-dropdown-{width}.png"),
            mask=[panel.locator("strong, p")],
            style="main h1, [data-qa-private], input[type=email], input[type=password] { visibility:hidden!important }",
        )
    badge = trigger.inner_text().strip()
    assert badge
    expect(panel).to_contain_text(badge)
    box = panel.bounding_box()
    assert box and box["x"] >= -1 and box["x"] + box["width"] <= width + 1
    page.keyboard.press("Escape")
    expect(trigger).to_be_focused()
    expect(panel).to_be_hidden()
    trigger.press("Enter")
    expect(panel).to_be_visible()
    page.keyboard.press("Tab")
    page.keyboard.press("Escape")
    trigger.click()
    page.mouse.click(4, 260)
    expect(panel).to_be_hidden()
    trigger.click()
    panel.get_by_text("マイクーポン", exact=True).click()
    page.wait_for_url("**/#/my-coupons")
    expect(page.get_by_role("button", name=re.compile("使用済み")).first).to_be_visible()
    _, panel = open_menu()
    panel.get_by_text("マイページ", exact=True).click()
    page.wait_for_url("**/#/mypage")
    _, panel = open_menu()
    panel.get_by_text("マイ店舗を変更", exact=True).click()
    modal = page.get_by_role("dialog", name="利用店舗の切り替え")
    selected = modal.get_by_role("button").filter(has_text="選択中")
    original = selected.locator("span.font-bold").first.inner_text()
    choices = modal.get_by_role("button").filter(has_not_text="選択中").filter(has_text="営業")
    assert choices.count()
    different = choices.first.locator("span.font-bold").first.inner_text()
    assert original != different
    choices.first.click()
    expect(modal).to_be_hidden()
    page.reload()
    expect(button("アカウントメニュー")).to_be_visible()
    expect(profile_id).to_contain_text(member)
    assert session().json()["user"]["id"] == first
    _, panel = open_menu()
    panel.get_by_text("マイ店舗を変更", exact=True).click()
    expect(selected).to_contain_text(different)
    modal.get_by_role("button").filter(has_text=original).first.click()
    route("/auth")
    page.wait_for_url("**/#/mypage")
    for code in (403, 500):
        replies = []
        pattern = "**/api/v1/me/coupons*"
        def fail_read(request):
            replies.append(code)
            request.fulfill(status=code, json={"detail": "検証用エラー"})
        page.route(pattern, fail_read)
        route("/my-coupons")
        with page.expect_response(lambda r: "/api/v1/me/coupons" in r.url and r.status == code):
            page.reload()
        expect(button("アカウントメニュー")).to_be_visible()
        assert replies and session().status == 200
        page.unroute(pattern)
    route("/mypage")
    _, panel = open_menu()
    page.route("**/auth/logout", lambda r: r.fulfill(status=503, json={"detail": "検証用エラー"}))
    panel.get_by_text("ログアウト", exact=True).click()
    expect(page.get_by_role("alert").first).to_be_visible()
    assert session().status == 200
    page.unroute("**/auth/logout")
    if panel.is_visible():
        page.keyboard.press("Escape")
    logout()
    page.go_back()
    expect(guest).to_be_visible()
    expect(page.get_by_text("ID: " + member, exact=True)).to_have_count(0)
    page.go_forward()
    expect(guest).to_be_visible()
    guest.click()
    page.wait_for_url("**/#/auth*")
    route("/my-coupons")
    page.wait_for_url("**/#/auth*")
    second = login(1, "/my-coupons")
    assert second != first
    second_wallet = page.request.get(base + "/api/v1/me/coupons")
    assert second_wallet.status == 200
    assert all(item["token"] != private_token for item in second_wallet.json()["results"])
    # 所有者以外から実データを参照できず、前ユーザーのコードも再表示されない。
    foreign_detail = page.request.get(base + "/api/v1/me/coupons/" + private_token)
    assert foreign_detail.status in (403, 404)
    page.evaluate("token => { location.hash = '/my-coupons/' + token }", private_token)
    expect(page.get_by_role("link", name="マイクーポンへ", exact=True)).to_be_visible()
    expect(page.locator('[aria-label^="クーポン番号"]')).to_have_count(0)
    route("/mypage")
    expect(profile_id).to_be_visible()
    assert profile_id.inner_text().split(":", 1)[1].strip() != member
    assert page.request.get(base + "/api/v1/branches/1/dashboard").status == 403
    page.context.clear_cookies()
    # プライベート API の拒否を起点に同じタブで再確認する。
    page.evaluate("window.__qaSameDocument = true")
    with page.expect_response(lambda r: r.url.endswith("/auth/me") and r.status in (401, 403)):
        page.evaluate("location.hash='/my-coupons/00000000-0000-4000-8000-000000000001'")
    assert page.evaluate("window.__qaSameDocument === true")
    page.wait_for_url("**/#/auth*")
    expect(guest).to_be_visible()
    expect(page.get_by_text("ID: " + member, exact=True)).to_have_count(0)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://127.0.0.1:3000")
    parser.add_argument("--evidence", type=Path, help="任意のローカル画像保存先")
    args = parser.parse_args()
    if urlsplit(args.url).hostname not in ("localhost", "127.0.0.1", "::1"):
        parser.error("ローカルの結合環境を指定してください。")
    accounts = [(os.environ[f"FOOD_RESCUE_QA_CUSTOMER_{i}_EMAIL"],
                 os.environ[f"FOOD_RESCUE_QA_CUSTOMER_{i}_PASSWORD"]) for i in (1, 2)]
    if accounts[0][0] == accounts[1][0]:
        parser.error("異なる検証用顧客を指定してください。")
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        try:
            for width, height in ((1440, 900), (768, 1024), (390, 844)):
                with browser.new_context(viewport={"width": width, "height": height}) as context:
                    context.route(re.compile(r"/(?:ai/(?:drafts|recommendations)|recipe-discovery)(?:[/?]|$)"), lambda r: r.abort())
                    page = context.new_page()
                    page.set_default_timeout(10000)
                    run(page, args.url.rstrip("/"), accounts, width, args.evidence)
                    print(f"{width}x{height}: PASS")
        finally:
            browser.close()


if __name__ == "__main__":
    main()
