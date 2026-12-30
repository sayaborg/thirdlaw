"""ガンハザード：不時着機（デバッグの面 6-1）：ghcrash.py [絵の置き場] [進める f]（始めの状態 /tmp/ghcrash_in.st が無ければ作って終わるので、もう一度動かす）
右へ歩き、出た敵を 90 f 生かしてから倒す。段（$1CE4）が変わるたびに、画面・自機・いる物を書き、状態 /tmp/ghcrash_<段>.st と、曲の替わる所の _song<番号>.st を残す
段の表は $C7:6727、終わりの戦いで置く物の表は $C7:6765（隊長機 B2AA）・$C7:671B（来る歩兵 B056）"""
import os, sys
from ghplay import SUIT, Play, cam, two, u
from gunhazard import STAGES, WRAM, Game

IN = '/tmp/ghcrash_in.st'; slots = range(0xE40, 0x1340, 0x40); BOSS = 0xB2AA


def enter():
    """始めの訪問に入る。読みこむ間、この地域の済んだ印（$7E7599）を消しておく（ghcommand.py と同じ）"""
    g = Game(); e = g.e; e.load(g.menu)
    for key, n in (('DOWN', 5), ('RIGHT', STAGES.index('6-1'))):
        for _ in range(n): e.tap(key, 4, 6)
    e.tap('START', 6, 0)
    for f in range(400):
        e.data.memory.assign(0x7E7599, '|u1', 0); e.step([]); w = e.ram()[WRAM]
        if w[0x1F00] == 0x10 and w[0x1F01] == 0x3D: open('/tmp/ghcrash_song3D.st', 'wb').write(e.save())   # 始めの曲は、読みこむ途中で頼まれる
    open(IN, 'wb').write(e.save())


if __name__ == '__main__':
    if not os.path.exists(IN): enter(); sys.exit()
    pics = (sys.argv + [''])[1]; n = int((sys.argv + ['', '3200'])[2] if len(sys.argv) > 2 else 3200); p = Play(IN, 'ghcrash'); was = None; since = 0; born = {}; at = [0, 0]; held = 0
    seen = lambda w: [f'枠 {a:X} 定義 {u(w, a + 0x30):04X} 横 {two(w, a + 0x16) + cam(w)[0]} 縦 {two(w, a + 0x1A) + cam(w)[1]} 耐久 {two(w, a + 0x24)} 脚本 {u(w, a + 0x38):04X}' for a in slots if u(w, a) and u(w, a + 0x30) > 0x8000]
    for f in range(n):
        w = p.w(); c = cam(w); now = u(w, 0x1CE4); x = two(w, SUIT + 0x16) + c[0]
        if now != was: print(f, f'段 {now:X} 画面', c, '自機', x, two(w, SUIT + 0x1A) + c[1], *seen(w), sep='｜'); was = now; since = f; p.save(f'{now:X}')
        p.put(SUIT + 0x24, 7000); t = p.talk(); held = 0 if t is None else held + 1; keys = t or (['A'] if held > 240 and f % 16 < 2 else [])   # 砂あらしの顔は動き続けるので、字が出そろったと見えない
        for a in slots:
            d = u(w, a + 0x30) if u(w, a) else 0
            if d < 0x8000 or two(w, a + 0x24) <= 0: born.pop(a, 0); continue
            if a not in born: born[a] = f; print('  ', f, f'出た {a:X} 定義 {d:04X} 横 {two(w, a + 0x16) + c[0]} 縦 {two(w, a + 0x1A) + c[1]} 耐久 {two(w, a + 0x24)}')
            elif f - born[a] == 90 and d != BOSS: p.put(a + 0x24, 0)
            elif d == BOSS and f - born[a] in (900, 1500): p.put(a + 0x24, 200 if f - born[a] == 900 else 0); print('  ', f, '隊長機の耐久を', 200 if f - born[a] == 900 else 0)
        if t is None:
            if f - at[1] > 40: stuck = abs(x - at[0]) < 12; at = [x, f]
            else: stuck = False
            keys = ['RIGHT'] if x < 0x10F8 + 200 else []
            if stuck and keys: p.jump = f
            if f - getattr(p, 'jump', -99) < 50: keys = keys + ['B']
        p.step(keys); q = p.w()
        if q[0x1F00] == 0x10 and q[0x1F01]: print('  ', f, f'曲 {q[0x1F01]:02X}'); back = p.e.save(); [p.put(a, 0) for a in slots]; p.e.step([]); open(f'/tmp/ghcrash_song{q[0x1F01]:02X}.st', 'wb').write(p.e.save()); p.e.load(back); p.e.step([])
        if pics and f % 100 == 0: p.e.img().save(f'{pics}/{f:04d}.png')
    print('終わり', cam(p.w()), *seen(p.w()), sep='｜'); p.sheet()
