"""ガンハザードのアトラスの中（面 11-2・11-3・11-4）を、地図の点を順にたどって通す。壁は無視して運ぶ。敵の種類ごとの初めの姿と、段・曲・会話の始まりを書く
  /tmp/venv/bin/python romtools/scratch/verify/ghspire.py 名前（/tmp/gh<名前>_in.st） f 倒す（0／1） 横,縦 [横,縦@待つ f …]"""
import os, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, os.path.join(H, '..', '..')]
from ghplay import Play, two, u, SUIT
from ghstage import slots, heard, keep, BY
from gunhazard_map import cam
name, n, kill = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
way = [(tuple(map(int, q.split('@')[0].split(','))), int((q + '@1').split('@')[1])) for q in sys.argv[4:]]
p = Play(f'/tmp/gh{name}_in.st', 'c'); p.save = lambda *a: None; now, had, age, seen, stay = None, [], {}, set(), 0
for f in range(n):
    w = p.w(); heard(p.e, had, name); at = u(w, 0x1CE4); c = cam(w); x, y = two(w, SUIT + 0x16) + c[0], two(w, SUIT + 0x1A) + c[1]
    L = [(a, u(w, a + 0x30), two(w, a + 0x16) + c[0], two(w, a + 0x1A) + c[1], two(w, a + 0x24)) for a in slots(w)]
    new = {q[1] for q in L} - seen; seen |= new
    if at != now or f % 200 == 0 or new:
        print(f, '段', at, '場面', w[0x1BA9], '図', *map(int, c), '自機', int(x), int(y), '曲%02X %02X' % (w[0x1F00], w[0x1F01]), ' '.join(f'{k:04X}@{int(X)},{int(Y)}:{h}' for a, k, X, Y, h in L if k > 0xA000), flush=True)
        p.e.shot(f'/tmp/gh{name}_{f:05d}.png')
        if at != now: keep(p.e, name, at)
        for k in new: keep(p.e, name, f'k{k:04X}')
        now = at
    p.guard(); t = p.talk()
    if t is None and way:
        (X, Y), hold = way[0]
        for o in (0xC, 0xE, 0x10, 0x12): p.put(SUIT + o, 0)
        for o, d in ((0x16, X - x), (0x1A, Y - y)): p.put(SUIT + o, two(w, SUIT + o) + int(max(-5, min(5, d))) & 0xFFFF)
        if abs(X - x) < 6 and abs(Y - y) < 6:
            stay += 1
            if stay >= hold: way.pop(0); stay = 0; print(f, '着いた', X, Y)
        if kill:
            for a, k, X, Y, h in L:
                if k > 0xA000 and k not in BY and 0 < h < 0x7000:
                    age[a] = age.get(a, 0) + 1
                    if age[a] > 60: p.put(a + 0x24, 0); age[a] = 0
    p.step(t or [])
p.sheet() if p.pages else None
