"""GitHub Pages またはローカルサーバーで配信中の開発版を Chromium で確認する。"""
import re
import shutil
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

base = sys.argv[1] if len(sys.argv) > 1 else 'https://sayaborg.github.io/thirdlaw/'
base = base.removesuffix('?dev=1').rstrip('/') + '/'
build = Path(__file__).with_name('build.py').read_text(encoding='utf-8')
version = re.search(r'^VER = (\d+)$', build, re.M)[1]


def check(browser):
    page = browser.new_page(viewport={'width': 1440, 'height': 900}, has_touch=True)
    errors, sounds = [], []

    def response(r):
        if r.status >= 400:
            errors.append(f'{r.status} {r.url}')
        elif '/sound/' in r.url:
            sounds.append(r.url)

    page.on('response', response)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(base)
    expect(page.locator('iframe')).to_have_count(0)
    expect(page.locator('main')).to_contain_text('公開版は準備中')
    page.goto(base + '?dev=1')
    game = page.frame_locator('iframe')
    expect(game.locator('main > h1')).to_contain_text('試作 ' + version, timeout=45000)
    missions = game.locator('.mi').filter(has_not_text='始まりの動画')
    expect(missions).to_have_count(22)
    print(base + '?dev=1', 'Chromium', browser.version, '試作', version, '22 ミッション')

    pos = game.locator('#hPos')
    canvas = game.locator('#cv')

    def start(name):
        missions.filter(has_text=name).click()
        game.locator('#start').click()
        expect(pos).to_contain_text(name)

    # 画面の距離計と残弾で、移動と射撃を確認する。
    for name in ['水の上の基地', '崖・丘・建物']:
        start(name)
        ammo = game.locator('#hLv')
        expect(ammo).to_contain_text('弾 20/20')
        before = re.search(r'(\d+) m', pos.inner_text())[0]
        canvas.hover(position={'x': 490, 'y': 200})
        page.keyboard.down('d')
        page.mouse.down()
        expect(ammo).to_contain_text(re.compile(r'弾 1?\d/20'))
        expect(pos).not_to_contain_text(before)
        page.mouse.up()
        page.keyboard.up('d')
        print(pos.inner_text(), ammo.inner_text())
        page.keyboard.press('m')

    start('機動兵器 QZ')
    mode = game.locator('#hMode')
    meter = game.locator('#mBoost')
    expect(meter).to_have_css('width', re.compile(r'[1-9][0-9.]*px'))
    page.keyboard.down('d')
    page.keyboard.down('Space')
    expect(mode).to_have_text('BOOST')
    expect(meter).not_to_have_attribute('style', re.compile(r'width: 100%'))
    page.keyboard.up('Space')
    page.keyboard.up('d')
    expect(meter).to_have_attribute('style', re.compile(r'width: 100%'))

    # 左スティックを最大まで倒す。
    box = canvas.bounding_box()
    cdp = page.context.new_cdp_session(page)
    for kind, dx in [('touchStart', 0), ('touchMove', 85)]:
        point = {'x': box['x'] + box['width'] * .23 + dx, 'y': box['y'] + box['height'] * .57}
        cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [point]})
    expect(mode).to_have_text('BOOST')
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    expect(mode).not_to_have_text('BOOST')
    print('キーボード・タッチ加速と冷却を確認。音声の読み込み', len(sounds), '件')
    if errors or not sounds:
        raise RuntimeError(errors or '音声を読み込めませんでした')


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    check(browser)
    browser.close()
