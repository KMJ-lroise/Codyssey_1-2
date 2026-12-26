"""Run against the deployed UI in a fresh browser with isolated demo data."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright

URL = "https://reframe-sky-archive.littlealbatross16.chatgpt.site/?demo=1#/reviews?view=list"
TITLE = "구름 위의 마지막 열차"
FIRST = "열차가 구름 사이로 사라질 때 창문에 남은 빛이 기억에 남았다."
SECOND = "다시 보니 마지막 장면의 기차 소리가 첫 장면과 이어진다."
UPDATED = TITLE + " · 두 번째 감상"


def verify(page, folder):
    log, errors, confirmations = [], [], []
    page.on("pageerror", lambda exc: errors.append(str(exc)))

    def confirm(dialog):
        if dialog.type == "confirm" and dialog.message.startswith("이 기록을 삭제할까요"):
            confirmations.append(dialog.message)
            dialog.accept()
        else:
            dialog.dismiss()

    page.on("dialog", confirm)

    def exact(text):
        return page.get_by_text(text, exact=True).first

    def shot(step, result):
        page.evaluate("document.fonts.ready")
        page.screenshot(path=folder / (step + ".png"), full_page=True, animations="disabled")
        log.append(dict(step=step, url=page.url, result=result, bundle=bundle))
        print(step, result)

    def save():
        page.get_by_role("button", name="저장", exact=True).click()
        page.get_by_text("이 브라우저에만 저장했습니다.", exact=False).first.wait_for()

    response = page.goto(URL)
    assert response.ok and page.url == URL
    bundle = page.locator('script[type="module"][src*="index-"]').first.get_attribute("src")
    exact("아직 작품이 없어요.").wait_for()
    exact("＋ 새 기록").click()
    page.get_by_label("작품 이름").first.fill(TITLE)
    page.get_by_label("감상평").first.fill(FIRST)
    page.get_by_label("별점").first.select_option(label="4")
    shot("01-form", "제목과 감상평, 별점 4점 입력")
    save()
    item = page.url
    assert item.startswith(URL.split("#")[0] + "#/reviews/") and not item.endswith("/new")
    exact(TITLE).wait_for()
    shot("02-created", "저장 성공 및 새 상세 경로 이동")

    exact("전체 목록").click()
    page.wait_for_url(URL)
    page.reload()
    exact(TITLE).wait_for()
    shot("03-list", "새로고침 후 목록에서 제목 확인")
    exact(TITLE).click()
    page.locator("button.cover").click()
    exact(FIRST).wait_for()
    assert page.url == item
    shot("04-read", "동일한 기록 번호의 첫 본문 확인")
    exact("수정").click()
    page.get_by_label("작품 이름").first.fill(UPDATED)
    page.get_by_label("감상평").first.fill(SECOND)
    save()
    assert page.url == item
    page.reload()
    page.locator("button.cover").click()
    exact(UPDATED).wait_for()
    exact(SECOND).wait_for()
    assert page.url == item and exact(FIRST).count() == 0
    shot("05-updated", "같은 번호에서 수정한 제목과 본문 재조회")

    exact("삭제").click()
    exact("아직 작품이 없어요.").wait_for()
    assert len(confirmations) == 1 and page.url == URL
    page.reload()
    exact("아직 작품이 없어요.").wait_for()
    assert exact(UPDATED).count() == 0
    shot("06-deleted", "삭제 승인 후 목록을 다시 열어 0건 확인")
    page.goto(item)
    exact("작품을 찾을 수 없습니다.").wait_for()
    shot("07-absent", "기존 상세 주소에서도 삭제 확인")
    assert not errors, errors
    (folder / "steps.json").write_text(json.dumps(log, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    with sync_playwright() as p, TemporaryDirectory() as tmp:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 1140, "height": 900})
        page.set_default_timeout(20000)
        verify(page, Path(tmp))
        browser.close()
        output = Path(__file__).resolve().parents[1] / "docs/demo"
        output.mkdir(parents=True, exist_ok=True)
        for file in Path(tmp).iterdir():
            (output / file.name).write_bytes(file.read_bytes())
