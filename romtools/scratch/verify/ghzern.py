"""ガンハザード：鉄橋の前の市街と大型兵器ツェルネンコの面（デバッグの面 3-7）を最後まで通す：ghzern.py [始めの状態.st] [湧く敵を原作のまま動かす長さ f] [ボスを撃ち始めるまでの f]
右へ進み、湧く敵は決まった長さだけ動かして消し、右の端でボスと戦う。段の変わり目・敵・会話を書き、状態を /tmp/ghzern_ph<段>.st、会話の頁を /tmp/ghzern_talk.png に残す。始めの状態を省くとデバッグ画面から始める"""
import sys
from ghplay import SUIT, Play, cam, two, u
from gunhazard import Game

SHOWN, WAIT, LIMIT = [int(v) for v in (*sys.argv[2:4], *('300', '2400')[len(sys.argv[2:4]):])] + [int(sys.argv[4]) if len(sys.argv) > 4 else 16000]
OVER = ((1446, 1560, 205), (2440, 2660, 165), (3150, 3222, 122))   # 噴いて越える所：横の範囲と、ここより上へ出るまで横へ動かない縦 px

if __name__ == '__main__':
    if len(sys.argv) < 2 or sys.argv[1] == '-':
        g = Game(); g.start(0, '3-7'); [g.e.step([]) for _ in range(120)]; open('/tmp/ghzern_in.st', 'wb').write(g.e.save()); g.e.close() if hasattr(g.e, 'close') else None; print('始めの状態 /tmp/ghzern_in.st'); sys.exit()
    p = Play(sys.argv[1], 'ghzern'); last, known, age, still, x0, met = None, set(), {}, 0, 0, None
    while p.f < LIMIT:
        w = p.w(); c = cam(w); ph = u(w, 0x1CE4); at = lambda a: (two(w, a + 0x16) + c[0], two(w, a + 0x1A) + c[1])
        if ph != last: last = ph; print(p.f, '段', ph, '画面', c, '機体', at(SUIT)); p.save(f'ph{ph}')
        if ph == 40 or not two(w, 0x89) and p.f > 600: break
        for a in range(0xE80, 0x1340, 0x40):
            d, n = u(w, a + 0x30), u(w, a + 0x38)
            if not u(w, a): age.pop(a, None); continue
            if (a, d) not in known and d != 0xCBA0: known.add((a, d)); print(f'  {p.f} 枠 {a:04X} 定義 {d:04X} {at(a)} 耐久 {two(w, a + 0x24)} 脚本 {n:04X}')
            if d in (0xB482, 0xB012, 0xB090):
                age[a] = age.get(a, 0) + 1
                if age[a] > SHOWN: p.put(a + 0x24, 0)
        if ph >= 10 and met is None: met = p.f
        p.guard(); k = p.talk(); x, y = at(SUIT); still = still + 1 if x == x0 else 0; x0 = x
        if p.f % 300 == 0: print('  ', p.f, x, y)
        fight = met is not None
        if any(a < x < b and y > h for a, b, h in OVER): p.save(f"over{x // 500}")
        keys = (['Y'] * (p.f % 12 < 6) if p.f - met > WAIT else []) if fight else ['B'] * (p.f % 260 < 200) if any(a < x < b and y > h for a, b, h in OVER) else ['RIGHT'] + ['B'] * (any(a < x < b for a, b, _ in OVER) or still > 12 and p.f % 100 < 70)
        p.step(keys if k is None else k)
    p.save('won'); print(p.f, '終わり', '面', u(p.w(), 0xD4))
    if p.pages: p.sheet()
