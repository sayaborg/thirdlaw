"""ガンハザードの面 4-6（メテオストーム）を、デバッグ画面から始めて終わりまで進める。残す物：/tmp/ghaegis_in.st（始め）・ghaegis_boss.st（3 機が出る所）・ghaegis_<定義>.st（その敵が画面に入った所）・ghaegis_talk.png・.npy（会話の頁）。使い方：python3 ghaegis.py"""
from ghplay import Play, u, two, SUIT
from gunhazard import Game
from gunhazard_map import cam

g = Game(); g.start(3, '4-6', arm=(0, 4)); open('/tmp/ghaegis_in.st', 'wb').write(g.e.save()); g.e.em = None
p = Play('/tmp/ghaegis_in.st', 'ghaegis'); step = boss = None; still = last = hop = 0
while p.f < 3500 and (boss is None or p.f < boss + 1500):
    w = p.w(); c = cam(w); x = two(w, SUIT + 0x16) + c[0]
    if u(w, 0x1CE4) != step: step = u(w, 0x1CE4); print(p.f, '段', hex(step), '自機', x, '画面', c)
    for a in range(0xE80, 0x1340, 0x40):
        if u(w, a) and u(w, a + 0x30) in (0xAFCE, 0xB17E, 0xB2E8) and 40 < two(w, a + 0x16) < 216: p.save('%X' % u(w, a + 0x30))
    if step == 3 and boss is None: boss = p.f; p.save('boss')
    if (boss is None or p.f > boss + 900) and p.f % 60 == 59:   # 残りを 1 にして、弾 1 発で倒す
        for a in range(0xE40, 0x1340, 0x40):
            if u(w, a) and 0 < two(w, a + 0x24) < 9000: p.put(a + 0x24, 1)
    if p.f % 200 == 0: print(p.f, x, c, [(hex(u(w, a + 0x30)), two(w, a + 0x16) + c[0], two(w, a + 0x1A) + c[1], u(w, a + 0x24), hex(u(w, a + 0x38))) for a in range(0xE40, 0x1340, 0x40) if u(w, a)], flush=True)
    p.guard(); still = still + 1 if x == last else 0; last = x; t = p.talk()
    y = two(w, SUIT + 0x1A) + c[1]; pit = 2690 < x < 2850 and y > 300   # 2690〜2850 はくぼ地。せり出した縁の下から、真上へ噴いて出る
    if t is not None: keys = t
    elif boss is not None: keys = ['Y'] * (p.f % 4 < 2)
    elif pit: hop = (hop + 1) % 150; keys = ['LEFT'] if x > 2775 and hop < 60 else ['B'] * (hop > 64) + ['RIGHT'] * (hop < 60)
    else: keys = ['RIGHT'] + ['B'] * (2690 < x < 2900 or still > 4 and p.f % 90 < 80) + ['Y'] * (p.f % 4 < 2)
    p.step(keys)
p.sheet(); print(len(p.pages), '頁')
