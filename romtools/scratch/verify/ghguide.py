"""ガンハザード：洞窟への道（面 6-5）の村長の道筋：ghguide.py [絵の置き場] [f 数]（始めは /tmp/ghtrail_in.st。先に ghtrail.py）
自機を村長（定義 D920）のそばに置き続け、村長の横・縦と、段・曲・出た物・会話を、替わるたびに書く。段が替わるたびに状態 /tmp/ghguide_<段>.st を残す。ビショップ（BBFD）は、戦いが始まって 400 f で倒す"""
import sys
from ghplay import SUIT, Play, cam, two, u

if __name__ == '__main__':
    pics = (sys.argv[1:] + [''])[0]; n = int((sys.argv[2:] + ['3000'])[0]); p = Play((sys.argv[3:] + [''])[0] or '/tmp/ghtrail_in.st', 'ghguide'); slots = range(0xE40, 0x1340, 0x40); was = None; born = {}; path = []; duel = 0; held = 0; run = {}; gap = int((sys.argv[4:] + ['64'])[0])
    for f in range(n):
        w = p.w(); c = cam(w); now = u(w, 0x1CE4), w[0x1BA9]; X = lambda a: two(w, a + 0x16) + c[0]; Y = lambda a: two(w, a + 0x1A) + c[1]
        if now != was: print(f, '段・場面', *now, '画面', c, '自機', X(SUIT), Y(SUIT)); was = now; p.save(f'{now[0]:X}')
        for a in slots:
            d = u(w, a + 0x30) if u(w, a) else 0
            if d < 0x8000: born.pop(a, 0); continue
            if born.get(a) != d: born[a] = d; print('  ', f, f'出た {a:X} {d:04X} 横 {X(a)} 縦 {Y(a)} 耐久 {two(w, a + 0x24)} 脚本 {u(w, a + 0x38):04X}')
            if d == 0xBBFD and now[0] == 5: duel += 1; duel == 400 and p.put(a + 0x24, 0)
            elif d not in (0xD920, 0xE000, 0xBBFD, 0xD248): p.put(a + 0x24, 0)
        g = next((a for a in slots if u(w, a) and u(w, a + 0x30) == 0xD920), None); p.put(SUIT + 0x24, 7000); t = p.talk(); held = 0 if t is None else held + 1
        if g and t is None:
            if not path or abs(path[-1][0] - X(g)) + abs(path[-1][1] - Y(g)) > 24: path.append((X(g), Y(g))); print('   村長', f, *path[-1])
            for o, v in ((0x16, two(w, g + 0x16)), (0x1A, two(w, g + 0x1A) - 56)):   # 近すぎると画面が村長と一緒に揺れ、着いたと見なされない
                d = v - two(w, SUIT + o)
                run[o] = abs(d) > (8 if run.get(o) else gap)
                if run[o]: p.put(SUIT + o, max(16, min(224, two(w, SUIT + o) + max(-6, min(6, d)))))
            for o in (0xC, 0xE, 0x10, 0x12): p.put(SUIT + o, 0)
        p.step(t if t is not None else [] if held < 240 or f % 16 > 1 else ['A']); q = p.w()
        if q[0x1F00] == 0x10 and q[0x1F01] and q[0x1F01] != run.get('曲'): run['曲'] = q[0x1F01]; print('  ', f, f'曲 {q[0x1F01]:02X}')
        if pics and f % 60 == 0: p.e.img().save(f'{pics}/{f:04d}.png')
    p.saved.discard('end'); p.save('end'); p.sheet()
