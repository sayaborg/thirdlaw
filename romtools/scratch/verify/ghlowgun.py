"""ガンハザード：面 3-1 の背の低い砲撃機（定義 $C2:B10A）を呼び出し、状態を /tmp/ghlowgun.st に残す。先に ghradar.py。
湧く敵の係（$C1:2670）の「今いる数」と「間」を 0 に保ち、ほかの種類が出たら消して、砲撃機のくじが当たるまで待つ"""
import sys
from ghhorn import Walk, idle
from ghplay import Play, two, u

if __name__ == '__main__':
    p = Play('/tmp/ghradar_genos.st', 'ghlowgun'); save = p.save; p.save = lambda *a: None; s = Walk(p); s.clear = False
    while u(p.w(), 0x1CE4) < 3: s.tick(['RIGHT'])
    idle(p, 1300)
    for x, y in ((2130, 520), (2300, 400), (2500, 480)): s.go(x, y)
    lot = next(a for a in range(0x100, 0x1F00, 2) if u(p.w(), a) == 0x2670)
    for f in range(4000):
        p.put(0xE24, u(p.w(), 0xE3E)); p.put(lot + 0xC, 0); p.put(lot + 0x1C, 0); p.step([]); w = p.w(); found = 0
        for a in range(0xE80, 0x1240, 0x40):
            hp = two(w, a + 0x24)
            if u(w, a) and hp == 80: found = a
            elif u(w, a) and hp in (88, 30): p.put(a, 0)
        if found: open('/tmp/ghlowgun.st', 'wb').write(p.e.save()); print(f, hex(found), two(w, found + 0x16)); break
