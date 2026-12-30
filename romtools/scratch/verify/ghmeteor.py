"""ガンハザードの面 9-9（メテオストーム）を、デバッグ画面から始めて終わりまで進める。残す物：/tmp/ghmeteor_in.st（始め）・ghmeteor_boss.st（3 機が出る所）・ghmeteor_<定義>.st（その敵が画面に入った所）・ghmeteor_talk.png・.npy（会話の頁）。使い方：python3 ghmeteor.py"""
from ghplay import Play, u, two, SUIT
from gunhazard import Game
from gunhazard_map import cam

g = Game(); g.start(3, '9-9', arm=(0, 4)); open('/tmp/ghmeteor_in.st', 'wb').write(g.e.save()); g.e.em = None
p = Play('/tmp/ghmeteor_in.st', 'ghmeteor'); step = boss = None; still = last = 0
while p.f < 6000 and (boss is None or p.f < boss + 1500):
    w = p.w(); c = cam(w); x = two(w, SUIT + 0x16) + c[0]
    if u(w, 0x1CE4) != step: step = u(w, 0x1CE4); print(p.f, '段', hex(step), '自機', x, '画面', c)
    for a in range(0xE80, 0x1340, 0x40):
        if u(w, a) and u(w, a + 0x30) in (0xAF46, 0xB144, 0xB482) and 40 < two(w, a + 0x16) < 216: p.save('%X' % u(w, a + 0x30))
    if step == 0xD and boss is None: boss = p.f; p.save('boss')
    if (boss is None or p.f > boss + 700) and p.f % 150 == 149:   # 残りを 1 にして、弾 1 発で倒す
        for a in range(0xE40, 0x1340, 0x40):
            if u(w, a) and 0 < two(w, a + 0x24) < 9000: p.put(a + 0x24, 1)
    p.guard(); still = still + 1 if x == last else 0; last = x; t = p.talk()
    p.step(t if t is not None else ['RIGHT'] * (boss is None and x < 3990) + ['B'] * (boss is None and still > 10 and p.f % 60 < 40) + ['Y'] * (p.f % 4 < 2))
p.sheet(); print(len(p.pages), '頁')
