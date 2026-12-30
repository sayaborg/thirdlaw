"""ガンハザード：ジャンガ村（デバッグの面 6-4）：ghjang.py [絵の置き場] [進める f] [始める状態]（始めの状態 /tmp/ghjang_in.st が無ければ作って終わるので、もう一度動かす）
右へ歩き、村人には手を出さない（ビショップ BBFD は、戦いの曲 09 が始まってから 300 f で耐久 200 に、500 f で倒す）。段（$1CE4）が変わるたびに、画面・自機・いる物を書き、状態 /tmp/ghjang_<段>.st を残す
段の表は、面を進める係の物の ＋8（gunhazard_script.py が状態から読む）"""
import os, sys
from ghplay import SUIT, Play, cam, two, u
from gunhazard import STAGES, WRAM, Game

IN = '/tmp/ghjang_in.st'; slots = range(0xE40, 0x1340, 0x40); BOSS = 0xBBFD


def enter():
    """始めの訪問に入る。読みこむ間、この地域の済んだ印（$7E7599）を消しておく（ghcommand.py と同じ）"""
    g = Game(); e = g.e; e.load(g.menu)
    for key, n in (('DOWN', 5), ('RIGHT', STAGES.index('6-4'))):
        for _ in range(n): e.tap(key, 4, 6)
    e.tap('START', 6, 0)
    for f in range(400):
        e.data.memory.assign(0x7E7599, '|u1', 0); e.step([]); w = e.ram()[WRAM]
        if w[0x1F00] == 0x10 and w[0x1F01] != 0 and w[0x1F01]: open('/tmp/ghjang_song%02X.st' % w[0x1F01], 'wb').write(e.save())   # 始めの曲は、読みこむ途中で頼まれる
    open(IN, 'wb').write(e.save())


if __name__ == '__main__':
    if not os.path.exists(IN): enter(); sys.exit()
    pics = (sys.argv + [''])[1]; n = int((sys.argv + ['', '3200'])[2] if len(sys.argv) > 2 else 3200); p = Play((sys.argv + [''] * 3)[3] or IN, 'ghjang'); was = None; since = 0; born = {}; at = [0, 0]; held = 0
    seen = lambda w: [f'枠 {a:X} 定義 {u(w, a + 0x30):04X} 横 {two(w, a + 0x16) + cam(w)[0]} 縦 {two(w, a + 0x1A) + cam(w)[1]} 耐久 {two(w, a + 0x24)} 脚本 {u(w, a + 0x38):04X}' for a in slots if u(w, a) and u(w, a + 0x30) > 0x8000]
    for f in range(n):
        w = p.w(); c = cam(w); now = u(w, 0x1CE4); x = two(w, SUIT + 0x16) + c[0]
        if now != was: print(f, f'段 {now:X} 画面', c, '自機', x, two(w, SUIT + 0x1A) + c[1], *seen(w), sep='｜'); was = now; since = f; p.save(f'{now:X}')
        p.put(SUIT + 0x24, 7000); t = p.talk(); held = 0 if t is None else held + 1; keys = t or (['A'] if held > 240 and f % 16 < 2 else [])   # 砂あらしの顔は動き続けるので、字が出そろったと見えない
        for a in slots:
            d = u(w, a + 0x30) if u(w, a) else 0
            if d < 0x8000 or two(w, a + 0x24) <= 0: born.pop(a, 0); continue
            if a not in born: born[a] = f; d == 0xE000 or print('  ', f, f'出た {a:X} 定義 {d:04X} 横 {two(w, a + 0x16) + c[0]} 縦 {two(w, a + 0x1A) + c[1]} 耐久 {two(w, a + 0x24)}')
            elif d == BOSS and getattr(p, 'song', 0) == 9 and f - p.began in (300, 500): p.put(a + 0x24, 200 if f - p.began == 300 else 0); print('  ', f, 'ビショップの耐久を', 200 if f - p.began == 300 else 0)
        if t is None:
            if f - at[1] > 40: stuck = abs(x - at[0]) < 12; at = [x, f]
            else: stuck = False
            keys = ['LEFT' if getattr(p, 'song', 0) == 0x3C or now >= 8 else 'RIGHT']   # 火の海になった後は、生き残りを探しに左へ戻る
            if now >= 8 and x < 3096: keys = []; stuck = False   # 倒れている老人（横 3048）のそばに立つ
            if stuck and keys: p.jump = f
            if f - getattr(p, 'jump', -99) < 50: keys = keys + ['B']
        p.step(keys); q = p.w()
        if q[0x1F00] == 0x10 and q[0x1F01] and q[0x1F01] != getattr(p, 'song', 0): p.song = q[0x1F01]; p.began = f; print('  ', f, f'曲 {q[0x1F01]:02X}'); back = p.e.save(); [p.put(a, 0) for a in slots]; p.e.step([]); open(f'/tmp/ghjang_song{q[0x1F01]:02X}.st', 'wb').write(p.e.save()); p.e.load(back); p.e.step([])
        if pics and f % 100 == 0: p.e.img().save(f'{pics}/{f:04d}.png')
    print('終わり', cam(p.w()), *seen(p.w()), sep='｜'); p.sheet()
