"""ガンハザード：ビーグ陸軍基地（デバッグの面 5-4）：ghbase.py [絵の置き場]（始めの状態 /tmp/ghbase_in.st が無ければ作って終わるので、もう一度動かす）
始めの会話を送り、湧く敵を消しながら自機を砲台（定義 B894）の前へ置いて、向き・撃つ間・弾の速さを書く。最後に、倒す点の合計（$1C0A）を 0 にして、終わりの会話を見る。
砲台の見える所の状態 /tmp/ghbase_{roof,floor}.st、会話 /tmp/ghbase_talk.{npy,png}"""
import os, sys
from ghplay import SUIT, Play, cam, four, two, u
from gunhazard import Game

IN = '/tmp/ghbase_in.st'; FOES = 0xB012, 0xB4CE; POINTS = 0x1C0A; GUN = 0xB894

if __name__ == '__main__':
    if not os.path.exists(IN): g = Game(); g.start(0, '5-4', wait=400); open(IN, 'wb').write(g.e.save()); sys.exit()
    out = (sys.argv + [''])[1]; p = Play(IN, 'ghbase'); slots = range(0xE40, 0x1340, 0x40)

    def step(left=2000):
        w = p.w(); t = p.talk(); p.put(POINTS, left); p.put(SUIT + 0x24, 7000)
        for a in slots:
            if u(w, a) and u(w, a + 0x30) in FOES: p.put(a, 0)
        p.step(t or []); return t is not None

    for f in range(700):
        if not step() and f > 200: break
    print(f, '始めの会話の終わり 画面', cam(p.w()))
    for name, x, y in (('roof', 2860, 80), ('floor', 4560, 130)):
        for f in range(700):   # 画面がついて来る速さで、位置を書いて運ぶ
            w = p.w(); d = x - two(w, SUIT + 0x16) - cam(w)[0]
            if abs(d) < 9: break
            p.put(SUIT + 0x16, two(w, SUIT + 0x16) + (8 if d > 0 else -8)); p.put(SUIT + 0x1A, 60); step()
        for f in range(420):
            w = p.w(); c = cam(w); p.put(SUIT + 0x16, x - c[0]); p.put(SUIT + 0x1A, y - c[1]); step(); w = p.w(); c = cam(w)
            if f % 60 == 0: print(name, f, *[f'枠 {a:X} 横 {two(w, a + 0x16) + c[0]} 縦 {two(w, a + 0x1A) + c[1]} 向き {u(w, a + 0x36) / 256:.2f} 目当て {w[a + 0x3C]} 耐久 {two(w, a + 0x24)}' for a in slots if u(w, a) and u(w, a + 0x30) == GUN])
            now = {a for a in range(0xBC0, 0xE00, 0x40) if u(w, a)}
            for a in now - p.shots: print('  ', f, f'弾 横 {two(w, a + 0x16) + c[0]} 縦 {two(w, a + 0x1A) + c[1]} 速さ {four(w, a + 0xC):.2f} {four(w, a + 0x10):.2f} 威力 {two(w, a + 0x24)}')
            p.shots = now
            if out and f % 60 == 0: p.e.img().save(f'{out}/{name}_{f:03d}.png')
        p.save(name)
    for f in range(900):
        step(0)
        if out and f % 100 == 0: p.e.img().save(f'{out}/end_{f:03d}.png')
    print('段', u(p.w(), 0x1CE4)); p.sheet()
