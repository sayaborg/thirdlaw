"""GitHub Pages またはローカルサーバーで配信中の開発版を Chromium で確認する。"""
import argparse
import math
import re
import shutil
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('url', nargs='?', default='https://sayaborg.github.io/thirdlaw/')
parser.add_argument('--hop', action='store_true', help='第6面の敵が甲板で跳び、画面外へ出るまで測る')
parser.add_argument('--rush', action='store_true', help='ヴァルケン場面14で敵の初回突進と目標速度を測る')
parser.add_argument('--guard', action='store_true', help='第6面の建物の番人が最初に跳ぶ高さと距離を測る')
parser.add_argument('--r25', action='store_true', help='任務 5・6 で味方の腕の描画と射出位置を照合する')
parser.add_argument('--gun', action='store_true', help='任務 1・7 で MG-100 の消費・移動・描画を測る')
parser.add_argument('--coast', action='store_true', help='任務7で通常時と過熱時の減速と気流中の落下を測る')
parser.add_argument('--climb', action='store_true', help='任務7で気流に逆らって上昇し、マウスで照準を戻す')
parser.add_argument('--missions', action='store_true', help='全ミッションの出撃・一時停止・再開、任務3の正面固定と機体設定の保存を確認する')
args = parser.parse_args()
base = args.url.removesuffix('?dev=1').rstrip('/') + '/'
build = Path(__file__).with_name('build.py').read_text(encoding='utf-8')
version = re.search(r'^VER = (\d+)$', build, re.M)[1]
game_js = Path(__file__).parents[1].joinpath('src/game.js').read_text(encoding='utf-8')
count = len(re.findall(r"\['\w+', '[^']*', \['", game_js.split('const MISSIONS = [')[1].split('];')[0]))   # 一覧 MISSIONS の行の数


def check_hop(page):
    frame = page.locator('iframe').element_handle().content_frame()
    frame.evaluate("""() => {
        TL_TEST.go('l:6a');
        TL_TEST.god(true);
        const w = TL_TEST.w(), s = w.st;
        s.seed = w.carry.seed = 7919;
        if (s.luck) s.luck.seed = 7919;
        let enemy, born;
        const trace = window.hopTrace = {};
        function watch() {
            if (!enemy) {
                enemy = w.enemies.find(e => e.type === 'lyhop');
                born = s.f;
            }
            if (enemy) {
                const age = s.f - born;
                if (!w.enemies.includes(enemy)) {
                    trace.exit = age;
                    return;
                }
                if (enemy.ph && enemy.n === 4) trace.land ??= age;
                if (enemy.ph && enemy.n === 3) trace.jump ??= age;
            }
            requestAnimationFrame(watch);
        }
        watch();
    }""")
    frame.wait_for_function('() => hopTrace.exit != null', timeout=300000)
    trace = frame.evaluate('() => hopTrace')
    if not 0 < trace.get('land', 0) < trace.get('jump', 0) < min(180, trace['exit']):
        raise RuntimeError(f'第6面で着地・跳躍・退場を確認できませんでした {trace}')
    print('第6面の敵（種7919）出現からのフレーム数', trace)


def check_rush(page):
    frame = page.locator('iframe').element_handle().content_frame()
    frame.evaluate("""() => {
        TL_TEST.go('v:14');
        TL_TEST.god(true);
        const s = TL_TEST.w().st, e = s.ace, trace = window.rush = {};
        const {vpf} = gameUnits('v');
        function watch() {
            if (e.dashT > 0) {
                const m = e.w.m;
                trace.start ??= s.f;
                trace.target = m.P.vDash / vpf;
                trace.peak = Math.max(trace.peak || 0, Math.abs(m.vx) / vpf);
            } else if (trace.start) {
                trace.duration = s.f - trace.start;
                return;
            }
            requestAnimationFrame(watch);
        }
        watch();
    }""")
    frame.wait_for_function('() => rush.duration != null', timeout=120000)
    trace = frame.evaluate('() => rush')
    if not (103 <= trace['start'] <= 112 and trace['target'] == 3.5 and 1.75 < trace['peak'] <= 3.5):
        raise RuntimeError(f'場面14の初回突進が想定と異なります {trace}')
    print('場面14の初回突進', trace['start'], 'f、最高', round(trace['peak'], 2), 'px/f')


def check_guard(page):
    frame = page.locator('iframe').element_handle().content_frame()
    frame.evaluate("""() => {
        TL_TEST.go('l:6c');
        TL_TEST.god(true);
        const w = TL_TEST.w(), s = w.st, m = w.m, e = s.mech, px = gameUnits('l').px;
        // 自機だけを番人の手前へ運び、歩いて部屋に入る。
        const dx = e.x - 160 * px - m.x;
        const dy = groundAt(m.x + dx, s.Y(1100)) + m.P.hStand - m.P.hip[1] - m.y;
        for (const p of [m, ...m.feet]) { p.x += dx; p.y += dy; }
        w.sides = w.sideS = null;
        TL_TEST.keys.KeyD = true;
        const trace = window.guardTrace = {height: 0}, home = e.x;
        let wake, x0, y0;
        function watch() {
            if (!e.awake && Math.abs(e.x - home) >= px) {
                trace.error = '待機中に移動';
                return;
            }
            if (e.awake && e.w) {
                TL_TEST.keys.KeyD = false;
                const body = e.w.m;
                wake ??= s.f;
                if (body.fallen || e.blow != null && trace.jump == null) {
                    trace.error = body.fallen ? '転倒' : '跳ぶ前に打撃';
                    return;
                }
                if (trace.jump == null && !planted(body) && body.vy > 0) {
                    trace.jump = s.f - wake;
                    x0 = body.x;
                    y0 = body.y;
                }
                if (trace.jump != null) {
                    trace.height = Math.max(trace.height, Math.round((body.y - y0) / px));
                    if (planted(body)) {
                        trace.air = s.f - wake - trace.jump;
                        trace.dx = Math.round((x0 - body.x) / px);
                        return;
                    }
                }
            }
            requestAnimationFrame(watch);
        }
        watch();
    }""")
    frame.wait_for_function('() => guardTrace.error || guardTrace.air != null', timeout=90000)
    r = frame.evaluate('() => guardTrace')
    if r.get('error') or not (0 < r['jump'] <= 13 and r['air'] > 0
                              and abs(r['height'] - 50.6) < 3 and abs(r['dx'] - 94) < 5):
        raise RuntimeError(f'第6面の番人の初回跳躍が想定外です {r}')
    print('第6面の番人（離陸まで・滞空はフレーム、高さ・横移動はpx）', r)


def check_r25(page):
    frame = page.locator('iframe').element_handle().content_frame()
    for stage in ('l2:5', 'l2:6'):
        deck = frame.evaluate("""stage => {
            TL_TEST.go(stage);
            const w = TL_TEST.w(), m = w.m, s = w.st, {px} = gameUnits('l2');
            const start = m.x;
            let drift = 0;
            for (let i = 0; i < 500; i++) {
                for (let k = 0; k < 4; k++) GM.tick(w, {crouch:true, mx:0, aimX:m.x+9, aimY:m.y});
                drift = Math.max(drift, Math.abs(m.x-start)/px);
            }
            const y = Math.max(...m.feet.map(f => s.my(f.y))) + s.d.l2.o[1] - 1024;
            return {drift, y};
        }""", stage)
        print(stage, '甲板で 500 フレーム静止', deck)
        if deck['drift'] >= 2 or abs(deck['y']-1296) >= 1.5:
            raise RuntimeError(f'{stage} の発進待ちで自機が押された {deck}')

        checks = frame.evaluate("""stage => {
            TL_TEST.go(stage);
            const w = TL_TEST.w(), s = w.st, m = w.m, {px} = gameUnits('l2');
            const canvas = CanvasRenderingContext2D.prototype, draw = canvas.drawImage;
            const A = VS.kit.A, launch = A.launcher, rows = [];
            const checks = {deck: 0, flight: 0, shots: 0, error: 0};
            w.ghost = 1;
            try {
                canvas.drawImage = function(img, ...args) {
                    if (img === PICS.img.vx_l2_r25arm) {
                        const t = this.getTransform(), z = Math.hypot(t.a, t.b);
                        rows.push([t.e/z, t.f/z, t.a/z, t.b/z]);
                    }
                    return draw.call(this, img, ...args);
                };
                A.launcher = (body, pivot, spin) => {
                    const fire = launch(body, pivot, spin), a = s.allies.find(e => e.w?.m === body);
                    if (!a) return fire;
                    return (x, y, kg, ux, uy) => {
                        // 移動後の機体に対し、腕の回転前の角度と高さで発射する。
                        const t = (a.arm || 0) * Math.PI / 512;
                        const dx = (x - pivot[0])/px - a.face * 12 * Math.cos(t);
                        const dy = (y - pivot[1])/px + 12 * Math.sin(t);
                        const [bx, by] = VS.kit.l2t.armPivot(s, a, a.fireRoot ?? a.armHeight);
                        if (Math.hypot(dx, dy, bx-pivot[0], by-pivot[1]) > 1e-7) throw Error('R25 の射出位置');
                        const {vx, vy, om} = body, mass = trunkM(body);
                        const v = fire(x, y, kg, ux, uy);
                        const jx = mass * (body.vx-vx) + kg * ux;
                        const jy = mass * (body.vy-vy) + kg * uy;
                        const angular = body.P.I * (body.om-om) + kg * ((x-body.x)*uy - (y-body.y)*ux);
                        if (!(Math.hypot(jx, jy) < 1e-7 && Math.abs(angular) < 1e-7)) throw Error('R25 の反動');
                        checks.shots++;
                        return v;
                    };
                };
                for (let i = 0; i < 520; i++) {
                    for (let k = 0; k < 4; k++) GM.tick(w, {mx: i < 230 ? 1 : 0, aimX: m.x + 10, aimY: m.y});
                    if (i % 5) continue;
                    rows.length = 0;
                    TL_TEST.draw();
                    for (const a of s.allies) {
                        const [x, y] = a.armMount, t = (a.arm || 0) * Math.PI / 512;
                        // 描画は足元を整数 px に丸めてから腕を置く。描画順には依存しない。
                        const bx = Math.round(s.mx(a.x) - s.camL) + (x - a.x)/px;
                        const by = Math.round(s.my(a.y) - s.camT) - (y - a.y)/px;
                        const error = rows.map(([u,v,c,d]) => Math.hypot(u-bx, v-by, c-(a.face < 0 ? -1 : 1)*Math.cos(t), d-Math.sin(t)));
                        const best = Math.min(...error);
                        if (!(best < 1e-5)) throw Error(stage + ' R25 の腕 ' + i + ' f ' + best);
                        rows.splice(error.indexOf(best), 1);
                        checks.error = Math.max(checks.error, best);
                        checks[a.onDeck ? 'deck' : 'flight']++;
                    }
                }
            } finally {
                canvas.drawImage = draw;
                A.launcher = launch;
            }
            return checks;
        }""", stage)
        print(stage, 'R25 の腕・射出位置・反動', checks)
        if not all(checks[k] for k in ('deck', 'flight', 'shots')):
            raise RuntimeError(f'{stage} の R25 を測れませんでした {checks}')


def check_gun(page):
    frame = page.locator('iframe').element_handle().content_frame()
    for stage in ('l2:1', 'l2:7'):
        rows = frame.evaluate("""stage => {
            TL_TEST.go(stage);
            const w = TL_TEST.w(), m = w.m, {px} = gameUnits('l2');
            const gun = L2WPN['MG-100'], back = gun.back;
            const canvas = CanvasRenderingContext2D.prototype, draw = canvas.drawImage;
            const sprites = new Set(Object.keys(PICS.img).filter(k => k.startsWith('vx_shot_l2w02')).map(k => PICS.img[k]));
            const tick = fire => {
                for (let k = 0; k < 4; k++) GM.tick(w, {fire, aimX:m.x + 20, aimY:frame(m).muz[1]});
            };
            let painted = 0;
            const rows = [];
            try {
                // 原作の計測と同じく射出位置の乱数を止める。任務 7 は QZ が射線を空けてから撃つ。
                gun.back = 0;
                m.wv = l2Arms(['MG-100']);
                m.aim = 0;
                m.facing = 1;
                for (let i = 0; i < (stage === 'l2:7' ? 300 : 56); i++) tick(false);
                canvas.drawImage = function(img, ...args) {
                    if (img.src && sprites.has(img.src)) painted++;
                    return draw.call(this, img, ...args);
                };
                const x = m.x;
                for (let f = 1; f <= 3; f++) {
                    painted = 0;
                    tick(f <= 2);
                    TL_TEST.draw();
                    const b = w.shots.find(b => b.own && b.art === 'l2w02');
                    if (!b) throw Error(stage + ' 初弾がない ' + f);
                    rows.push([m.wv.ws['MG-100'].mag, Math.round(b.age), Math.round((b.x-x)/px), painted]);
                }
            } finally {
                canvas.drawImage = draw;
                gun.back = back;
            }
            return rows;
        }""", stage)
        print(stage, 'MG-100 残弾・弾齢・自機からの横位置・描画回数', rows)
        if rows != [[24, 0, 27, 0], [24, 1, 43, 1], [24, 2, 59, 1]]:
            raise RuntimeError(f'{stage} MG-100 の射出位置か描画時刻が一致しません')


def check_coast(page):
    frame = page.locator('iframe').element_handle().content_frame()
    # 肩の噴射方向は照準に従う。直前の試験やマウスの初期位置によらず右下へ向ける。
    box = frame.locator('#cv').bounding_box()
    page.mouse.move(box['x'] + .85 * box['width'], box['y'] + .82 * box['height'])
    for hot in (False, True):
        frame.evaluate("""hot => {
            TL_TEST.go('l2:7');
            TL_TEST.god(true);  // 気流と被弾の影響を除く。
            const w = TL_TEST.w(), m = w.m, trace = window.coast = {};
            // 姿勢の変化で胴と足に速度差が出るため、全体の重心で比較する。
            const speed = () => m.vx + m.feet.reduce((dv, f) =>
                dv + (f.mass ? (f.pvx - m.vx) * m.P.mFoot / m.P.M : 0), 0);
            function watch() {
                if (m.zgBoost) trace.boost ??= w.st.f;
                if (trace.boost != null && !m.zgBoost && !!m.hot === hot) {
                    trace.start ??= { f: w.st.f, vx: speed() };
                    const frames = w.st.f - trace.start.f;
                    if (frames >= (hot ? 20 : 60)) {
                        trace.thrust = m.thr.length;
                        trace.rate = (trace.start.vx - speed()) / (frames * 60 * 0.16);
                        return;
                    }
                }
                requestAnimationFrame(watch);
            }
            watch();
        }""", hot)
        page.keyboard.down('d')
        try:
            if not hot:
                start = frame.evaluate('() => TL_TEST.w().st.f')
                frame.wait_for_function('(t) => TL_TEST.w().st.f >= t + 120', arg=start)
                speed = frame.evaluate('() => (TL_TEST.w().m.vx - (TL_TEST.w().refVx || 0)) / (60 * .16)')
                if abs(speed - 4) > .05:
                    raise RuntimeError(f'任務7の通常噴射の速度が想定と異なります {speed}')
                print('任務7 通常噴射の横速度', round(speed, 3), 'px/f')
            page.keyboard.down('Space')
            if not hot:
                frame.wait_for_function('() => TL_TEST.w().st.f >= coast.boost + 90')
                page.keyboard.up('d')
            frame.wait_for_function('() => coast.rate != null', timeout=90000)
            result = frame.evaluate('() => coast')
        finally:
            page.keyboard.up('Space')
            page.keyboard.up('d')
        mode = '過熱中' if hot else '方向キーを離した後'
        if bool(result['thrust']) == hot or abs(result['rate'] - (0 if hot else 4 / 256)) > .001:
            raise RuntimeError(f'任務7の{mode}の動きが想定と異なります {result}')
        print('任務7', mode, '重心の減速', round(result['rate'], 5), 'px/f²')


def check_drift(page):
    frame = page.locator('iframe').element_handle().content_frame()
    for hot in (False, True):
        frame.evaluate("""() => { TL_TEST.go('l2:7'); TL_TEST.god(false); }""")
        frame.wait_for_function('() => TL_TEST.w().st.f >= 20')
        frame.evaluate("""hot => {
            const {st, m, shots} = TL_TEST.w();
            // 無敵にすると風も無効になる。QZ の砲撃を止め、被弾しなかったことも確認する。
            for (const part of st.qzp) if (part.qg) part.qg = { ...part.qg, first: Infinity };
            shots.length = 0;
            st.pull = 16;
            st.airV = 0;
            if (hot) { m.hot = true; m.fuel = 0; }
            window.drift = { f: st.f, y: m.y, hp: m.hp };
        }""", hot)
        frame.wait_for_function('() => TL_TEST.w().st.f >= drift.f + 240', timeout=120000)
        result = frame.evaluate("""() => {
            const {st, m} = TL_TEST.w();
            return {frames: st.f - drift.f, drop: (drift.y - m.y) / gameUnits('l2').px,
                    wind: st.airV, hit: m.hp !== drift.hp, hot: !!m.hot, thrust: m.thr.length};
        }""")
        n = result['frames']
        original = sum(f // 16 for f in range(1, n + 1)) / 16
        expected = original
        if hot:
            # 噴射停止中は各フレームの風速に対して線形抗力だけを積分する。
            k = 27 / (4 * .16 * 60 * 60)
            decay = math.exp(-k)
            expected = v = 0
            for f in range(n):
                wind = (f // 16) / 16
                expected += wind + (v - wind) * (1 - decay) / k
                v = wind + (v - wind) * decay
        if (result['hit'] or result['hot'] != hot or (hot and result['thrust']) or result['wind'] != n / 256
                or abs(result['drop'] - expected) > (.5 if hot else 1 + n / 60)):
            raise RuntimeError(f'任務7の気流中の落下が想定と異なります {result}')
        print('任務7', '過熱' if hot else '通常', n, 'f 落下', round(result['drop'], 1), 'px、予測', round(expected, 2), 'px、原作', original, 'px')


def check_climb(page):
    frame = page.locator('iframe').element_handle().content_frame()
    frame.evaluate("() => { TL_TEST.go('l2:7'); TL_TEST.god(false); }")
    box = frame.locator('#cv').bounding_box()
    page.mouse.move(box['x'] + .88 * box['width'], box['y'] + .71 * box['height'])
    frame.wait_for_function('() => TL_TEST.w().st.f > 32 && TL_TEST.w().m.aim < 0')
    # 段16の気流。照準の下にマウスを置いたまま上昇加速する。
    frame.evaluate("""() => {
        const s = TL_TEST.w().st;
        s.pull = 16;
        s.airV = 4;
    }""")
    page.keyboard.down('w')
    page.keyboard.down('Space')
    try:
        frame.wait_for_function('() => TL_TEST.w().m.zgBoost')
        t, y = frame.evaluate('() => [TL_TEST.w().st.f, TL_TEST.w().m.y]')
        frame.wait_for_function('(t) => TL_TEST.w().st.f >= t + 50', arg=t)
        r = frame.evaluate("""([t, y]) => {
            const {m, st} = TL_TEST.w();
            return {frames: st.f - t, height: (m.y - y) / .16, aim: m.aim, wind: st.airV};
        }""", [t, y])
        if r['wind'] != 4 or r['height'] <= 0 or r['aim'] < 1.4:
            raise RuntimeError(f'任務7で上昇できません {r}')
        page.mouse.move(box['x'] + .85 * box['width'], box['y'] + .82 * box['height'])
        frame.wait_for_function('() => TL_TEST.w().m.zgBoost && TL_TEST.w().m.aim < 0')
    finally:
        page.keyboard.up('Space')
        page.keyboard.up('w')
    print('任務7の気流で上昇し、加速中に照準を手動に切り替え', r['frames'], 'f', round(r['height'], 1), 'px')


def sortie(game, press):
    """出撃する。命令（ブリーフィング）のある任務は、「了解」も押す。press は (ボタン, キー) を受ける操作。"""
    press('#start', 'Enter')
    if game.locator('#order').is_visible():
        press('#orderGo', 'Enter')


def check_missions(browser, touch):
    size = {'width': 390, 'height': 844} if touch else {'width': 1440, 'height': 900}
    page = browser.new_page(viewport=size, has_touch=touch, is_mobile=touch)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(base + '?dev=1')
    game = page.frame_locator('iframe')
    expect(game.locator('main > h1')).to_contain_text('試作 ' + version, timeout=45000)
    frame = page.locator('iframe').element_handle().content_frame()
    missions = game.locator('#mList .mi').filter(has_not_text='始まりの動画')
    order = frame.evaluate('() => Object.keys(GM.GAMES).flatMap(g => GM.MISSIONS.filter(q => q.game === g)).map(q => [q.name, q.st[0]])')
    expect(missions).to_have_count(count)
    game.locator('#wayFree').click()   # 始めは物語の並び。全ミッションの確認は、選ぶ並びで行う
    if len(order) != missions.count():
        raise RuntimeError('ミッションの表とボタンの数が違います')

    def action(button, key):
        if touch:
            game.locator(button).tap()
        else:
            page.keyboard.press(key)

    for i, (name, stage) in enumerate(order):
        button = missions.nth(i)
        expect(button).to_contain_text(name)
        if touch:
            button.tap()
        else:
            button.press('Space')
        expect(button).to_have_attribute('aria-pressed', 'true')
        sortie(game, action)
        expect(game.locator('#menu')).to_be_hidden()
        frame.wait_for_function('(s) => TL_TEST.stage() === s && TL_TEST.w().t > .2', arg=stage)
        if stage == 'l2:3':
            action('#bLock', 'f')
            expect(game.locator('#bLock')).to_contain_text('前に固定')
            frame.wait_for_function('''() => {
                const m = TL_TEST.w().m;
                return m.aimLock && Math.abs(Math.sin(m.aim)) < 1e-7;
            }''')
            action('#bLock', 'f')
            expect(game.locator('#bLock')).to_contain_text('自由')
        action('#bPause', 'p')
        expect(game.locator('#bPause')).to_have_attribute('aria-pressed', 'true')
        t = frame.evaluate('() => TL_TEST.w().t')
        after = frame.evaluate('() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(TL_TEST.w().t))))')
        if after != t:
            raise RuntimeError(f'{name} の一時停止中に時間が進みました')
        action('#bPause', 'p')
        frame.wait_for_function('(t) => TL_TEST.w().t > t + .1', arg=t)
        action('#bMenu', 'm')
        expect(game.locator('#menu')).to_be_visible()

    # 専用のブラウザ環境で設定を変更し、再読み込みして表示を確認する。
    mech = game.locator('#selMech')
    slots = game.locator('#mSlots .gr').filter(has_text='機動力 MOBILE')
    info = slots.locator(':scope > span')
    mech.select_option('l2b7')
    expect(info).to_contain_text('必要な WEAPON 26 点')
    mech.select_option('l2')
    expect(info).to_contain_text('必要な WEAPON 5 点')
    mech.select_option('l2b0')
    mobile = game.locator('label').filter(has_text='機動力 MOBILE').locator('select')
    devices = slots.locator('label').filter(has_text='装置').locator('select')
    devices.nth(0).select_option('MOBILE EX +2')
    mobile.select_option('20')
    slots.locator('select').first.select_option('G-SONIC')
    expect(info).to_contain_text('必要な WEAPON 15 点')
    preview = slots.locator('label').first.locator('img')
    expect(preview).to_be_visible()
    expect(preview).to_have_js_property('naturalWidth', 24)
    # 廃止した装備が混ざっていても、ほかの選択と配分を保持する。
    frame.evaluate('''screen => {
        const p = JSON.parse(localStorage.getItem('thirdlaw.pick'));
        p.gear.l2.splice(5, 2, screen, 'V-SHIELD');
        localStorage.setItem('thirdlaw.pick', JSON.stringify(p));
    }''', 'SCREEN' if touch else 'SCREEN_2')
    page.reload()
    expect(mech).to_have_value('l2b0', timeout=45000)
    expect(slots.locator('select').first).to_have_value('G-SONIC')
    expect(slots.locator('select').nth(4)).to_have_value('ASR-15')
    for i in range(5, 7):
        expect(slots.locator('select').nth(i)).to_have_value('')
    expect(mobile).to_have_value('20')
    expect(devices.nth(0)).to_have_value('MOBILE EX +2')
    expect(info).to_contain_text('必要な WEAPON 15 点')
    mech.select_option('l2b6')
    mobile.select_option('30')
    # PHANTOMA は武器枠が 1 つ少ない。入らない武器は合計から外す。
    expect(info).to_contain_text('必要な WEAPON 14 点')
    if not touch:
        game.locator('#start').focus()
    # PHANTOMA は 30 点で倍率が 90% に戻る。機体変更後の出撃にも設定が届くか確認する。
    sortie(game, action)
    expect(game.locator('#menu')).to_be_hidden()
    frame = page.locator('iframe').element_handle().content_frame()
    frame.wait_for_function('() => TL_TEST.w()?.m.wv?.fit?.mobile === 90')
    if frame.evaluate('() => TL_TEST.w().m.wv.fit.weaponPoints') != 14:
        raise RuntimeError('画面と出撃時の WEAPON が一致しません')

    # AS-7ES。武器点の境界と、装置を外したときの調整順を表示と出撃の両方で確認。
    action('#bMenu', 'm')
    mech.select_option('l2')
    slots.locator('select').nth(3).select_option('PUNCH')
    devices.nth(1).select_option('POWER GX +5')
    mobile.select_option('22')
    weapon = slots.locator('label').filter(has_text='武器点 WEAPON').locator('select')
    repair = slots.locator('label').filter(has_text='修理 REPAIR').locator('select')
    repair.select_option('22')
    weapon.select_option('13')
    expect(info).to_contain_text('武器に 1 点不足')
    weapon.select_option('14')
    expect(info).not_to_contain_text('不足')
    weapon.select_option('21')
    expect(info).to_contain_text('配分 65 / 65')
    devices.nth(1).select_option('')
    devices.nth(0).select_option('')
    expect(info).to_contain_text('配分 58 / 60')
    expect(mobile).to_have_value('22')
    if not touch:
        game.locator('#start').focus()
    sortie(game, action)
    expect(game.locator('#menu')).to_be_hidden()
    frame.wait_for_function('() => TL_TEST.w()?.m.wv?.fit?.power?.total === 60')
    actual = frame.evaluate('''() => {
        const p = TL_TEST.w().m.wv.fit.power;
        return [p.mob.value, p.wp.value, p.repair.value, p.left];
    }''')
    if actual != [20, 21, 17, 2]:
        raise RuntimeError(f'装置を外した後の配分が原作と違います {actual}')

    # G-SONIC は溜めの途中で離しても発射し、拳を元の位置に戻す。
    frame.evaluate('() => TL_TEST.fire(true)')
    frame.wait_for_function('''() => {
        const w = TL_TEST.w(), pose = KITS.l2.sonic(w.m.wv, clockOf(w));
        return pose?.light && PICS.img.l2sonic0 && PICS.img['l2sonic' + pose.light];
    }''')
    frame.evaluate('() => TL_TEST.fire(false)')
    frame.wait_for_function('''() => {
        const w = TL_TEST.w(), a = w.m.wv;
        return a.ws['G-SONIC'].mag < 100 && !KITS.l2.sonic(a, clockOf(w));
    }''')

    # 原作の初期装備を試しても、手動で選んだ武器と配分が残る。
    action('#bMenu', 'm')
    original = game.locator('#useOriginal')
    def toggle_gear():
        if touch:
            original.tap()
        else:
            original.press('Space')

    toggle_gear()
    for model, weapons in [('l2b4', ['PUNCH_1']), ('l2b5', ['PUNCH_2', 'PR-FS1'])]:
        mech.select_option(model)
        expect(slots.locator('select').first).to_be_disabled()
        for idx, weapon in enumerate(weapons + ['']):
            expect(slots.locator('select').nth(idx)).to_have_value(weapon)
        expect(slots.locator('option:is([value="V-SHIELD"],[value="SCREEN"],[value="SCREEN_2"])')).to_have_count(0)
        if not touch:
            game.locator('#start').focus()
        sortie(game, action)
        expect(game.locator('#menu')).to_be_hidden()
        frame.wait_for_function("names => JSON.stringify(TL_TEST.w()?.m.wv?.slots) === JSON.stringify(names)", arg=weapons)
        action('#bMenu', 'm')
    mech.select_option('l2')
    toggle_gear()
    expect(mobile).to_be_enabled()
    expect(mobile).to_have_value('22')
    expect(slots.locator('select').first).to_have_value('G-SONIC')
    if errors:
        raise RuntimeError(errors)
    page.close()
    print('タッチ' if touch else 'キーボード', len(order), 'ミッションの出撃・一時停止・再開、任務3の正面固定、装備の保存・必要点・出撃時の配分・G-SONIC・初期装備の切り替えを確認')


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
    missions = game.locator('#mList .mi').filter(has_not_text='始まりの動画')
    expect(missions).to_have_count(count)
    print(base + '?dev=1', 'Chromium', browser.version, '試作', version, count, 'ミッション')
    game.locator('#wayFree').click()   # 始めは物語の並び。全ミッションの確認は、選ぶ並びで行う

    pos = game.locator('#hPos')
    canvas = game.locator('#cv')

    def start(name):
        missions.filter(has_text=name).click()
        sortie(game, lambda button, key: game.locator(button).click())
        expect(pos).to_contain_text(name)

    # 画面の距離計と残弾で、移動と射撃を確認する。
    for name in ['水の上の基地', '崖・丘・建物']:
        start(name)
        ammo = game.locator('#gauge')
        expect(ammo).to_contain_text('20/20')
        before = re.search(r'(\d+) m', pos.inner_text())[0]
        canvas.hover(position={'x': 490, 'y': 200})
        page.keyboard.down('d')
        page.mouse.down()
        expect(ammo).to_contain_text(re.compile(r'\b1?\d/20'))
        expect(pos).not_to_contain_text(before)
        page.mouse.up()
        page.keyboard.up('d')
        print(pos.inner_text(), ammo.inner_text())
        page.keyboard.press('m')

    start('機動兵器 QZ')
    mode = game.locator('#hMode')
    meter = game.locator('#gauge div').nth(1).locator('i')
    expect(meter).to_have_attribute('style', re.compile(r'--q: 1;'))
    page.keyboard.down('d')
    page.keyboard.down('Space')
    expect(mode).to_have_text('BOOST')
    expect(meter).not_to_have_attribute('style', re.compile(r'--q: 1;'))
    page.keyboard.up('Space')
    page.keyboard.up('d')
    expect(meter).to_have_attribute('style', re.compile(r'--q: 1;'))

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
    if args.hop or args.guard:
        page.keyboard.press('m')
        start('崖・丘・建物')
    if args.hop:
        check_hop(page)
    if args.guard:
        check_guard(page)
    if args.rush:
        check_rush(page)
    if args.climb:
        check_climb(page)
    if args.coast:
        check_coast(page)
        check_drift(page)
    if args.gun:
        check_gun(page)
    if args.r25:
        check_r25(page)
    if errors or not sounds:
        raise RuntimeError(errors or '音声を読み込めませんでした')


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    check(browser)
    if args.missions:
        for touch in (False, True):
            check_missions(browser, touch)
    browser.close()
