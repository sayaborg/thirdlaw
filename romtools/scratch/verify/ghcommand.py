"""ガンハザード：司令部（デバッグの面 5-5）：ghcommand.py out|in [絵の置き場]（始めの状態 /tmp/ghcommand_{out,in}_in.st が無ければ作って終わるので、もう一度動かす）
out：アークの乗る機体（枠 $1CE8）の耐久を 0 にし、来た傭兵の耐久も 0 にして、段（$1CE4）が変わるたびに、画面・自機・いる物を書く。in：広間へ運び、同じように、スレイプニル（定義 C009）との会話と戦いを書く。
段の表は $C7:6F92（外）・$C7:6FEE（中）。段の始めに置く物の表は $C7:6FB7〜7059。段ごとの状態は /tmp/ghcommand_{out,in}_<段>.st、曲の替わる所は _song<番号>.st"""
import os, sys
from ghplay import SUIT, Play, cam, four, two, u
from gunhazard import STAGES, Game

slots = range(0xE40, 0x1340, 0x40)


def enter(part, at):
    """始めの訪問（場面 0）に入る。デバッグ画面は、どの地域も済んだことにして始めるので、読みこむ間、この地域（$D2＝4）の済んだ印（$7E7598 から、1 地域に 2 bit）を消しておく"""
    g = Game(); e = g.e; e.load(g.menu)
    for key, n in (('DOWN', 5), ('RIGHT', STAGES.index('5-5C' if part == 'out' else '5-5B'))):
        for _ in range(n): e.tap(key, 4, 6)
    e.tap('START', 6, 0)
    for _ in range(400):
        e.data.memory.assign(0x7E7599, '|u1', 0)
        e.step([])
    open(at, 'wb').write(e.save())


if __name__ == '__main__':
    part = sys.argv[1]; pics = (sys.argv + [''] * 2)[2]; at = f'/tmp/ghcommand_{part}_in.st'; n = int((sys.argv + ['2600'] * 2)[3])
    if not os.path.exists(at): enter(part, at); sys.exit()
    p = Play(at, 'ghcommand_' + part); was = None; since = 0; kill = {}
    seen = lambda w: [f'枠 {a:X} 定義 {u(w, a + 0x30):04X} 横 {two(w, a + 0x16) + cam(w)[0]} 縦 {two(w, a + 0x1A) + cam(w)[1]} 耐久 {two(w, a + 0x24)} 脚本 {u(w, a + 0x38):04X}' for a in slots if u(w, a) and u(w, a + 0x30) > 0x8000 and u(w, a + 0x38) > 0x8000]
    for f in range(n):
        w = p.w(); c = cam(w); now = u(w, 0x1CE4); x = two(w, SUIT + 0x16) + c[0]
        if now != was: print(f, f'段 {now:X} 画面', c, '自機', x, two(w, SUIT + 0x1A) + c[1], *seen(w), sep='\n     '); was = now; since = f; p.save(f'{now:X}')
        p.put(SUIT + 0x24, 7000); t = p.talk(); keys = t or []
        if t is None and f - since > 200:
            for a in slots:   # 話し終えて動きだした相手を倒す
                if u(w, a) and u(w, a + 0x30) in (0xBB33, 0xDF36) and two(w, a + 0x24) > 0 and u(w, a + 0x38) in (0xC44E, 0xB82A): p.put(a + 0x24, 0); print(f, f'倒す {a:X}')
        if t is None: keys = ['LEFT'] if x > (2260 if part == 'out' else 230) and (f - since < 900 or not now) else []
        if t is None and part == 'in' and two(w, SUIT + 0x1A) + c[1] < 400 and x > 600: keys = ['RIGHT'] if x < 790 else ['DOWN', 'B'] if f % 40 < 4 else ['DOWN']   # 縦の穴へ出て、段を降りる
        p.step(keys); q = p.w()
        if q[0x1F00] == 0x10 and q[0x1F01]:   # 曲が替わった所。撃つ音が重ならないように、いる物を消した状態を残す
            back = p.e.save(); [p.put(a, 0) for a in slots]; p.e.step([]); open(f'/tmp/ghcommand_{part}_song{q[0x1F01]:02X}.st', 'wb').write(p.e.save()); p.e.load(back); p.e.step([])
        if pics and f % 100 == 0: p.e.img().save(f'{pics}/{part}_{f:04d}.png')
    print('終わり', *seen(p.w()), sep='\n     '); p.sheet()
