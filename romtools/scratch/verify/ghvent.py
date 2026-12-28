"""ガンハザード：ID カード 2 を持って、オステン村とエレヌの丘を通ってヴェント司令部（2-5）へ飛び、扉から中へ、中の扉から工場へ入り、戦車と制御装置を壊して終わるまで：ghvent.py（先に ghdura.py）
状態を /tmp/ghvent_yard.st（外の始め）・/tmp/ghvent_room.st（中の始め）・/tmp/ghvent_fac.st（工場の始め）・/tmp/ghvent_fight.st（戦車と戦い始めた時）・/tmp/ghvent_core.st（装置の前）・/tmp/ghvent_won.st、会話の頁を /tmp/ghvent_talk.png に残す。"""
from ghdura import posts
from ghhorn import Walk, idle, launch, leave
from ghplay import Play, two, u

TANK, CORE = 1500, 300   # 戦車と装置の耐久

if __name__ == '__main__':
    p = Play('/tmp/ghdura_won.st', 'ghvent'); idle(p, 1500, 520)
    for k, off in (('DOWN', 160), ('RIGHT', 160), ('A', 900), ('B', 300), ('RIGHT', 160), ('A', 900), ('B', 300), ('UP', 160), ('A', 900)): p.key(k, 4, off)   # 地図：村 → 丘 → 司令部
    launch(p, 1); p.save('yard'); print('面', u(p.w(), 0xD4)); posts(p, '外')
    s = Walk(p); s.go(3608, 368); idle(p, 300); leave(p); idle(p, 500); p.save('room'); posts(p, '中'); print('場面', u(p.w(), 0x1BA9), '自機', Walk(p).me())
    s = Walk(p); s.go(808, 672); idle(p, 200); leave(p); idle(p, 500); p.save('fac'); posts(p, '工場')
    s = Walk(p); s.go(470, 215)
    slot = lambda hp: next((a for a in range(0xE80, 0x1340, 0x40) if two(p.w(), a + 0x24) == hp), None)
    while not slot(TANK): s.tick()
    boss = slot(TANK)
    for f in range(1000): s.tick()   # 長い会話を送る
    p.save('fight'); print('戦車の枠', hex(boss)); s.clear = False; p.put(boss + 0x24, 3)

    def shoot(n, x, step=s.tick):   # x の方を向いて撃つ
        for f in range(n): d = x() - two(p.w(), 0xE16); step((['RIGHT'] if d > 0 else ['LEFT']) * (f % 40 < 3) + ['Y'] * (f % 14 < 7))
    while u(p.w(), 0x1CE4) < 8: shoot(40, lambda: two(p.w(), boss + 0x16))   # 段取りの 8 段目：会話が済み、画面の止めが外れる
    s.go(980, 170)
    raw = lambda keys: (p.guard(), p.step(keys))   # 装置の部屋の壁は、会話の窓と見まちがえる。会話を見ずに進める
    while s.me()[0] < 1160: p.put(0xE16, two(p.w(), 0xE16) + 4); raw(['RIGHT'])   # 右を押しても進まないことがあるので、位置も書く
    p.save('core')
    core = slot(CORE); print('装置の枠', hex(core)); p.put(core + 0x24, 2)
    shoot(200, lambda: two(p.w(), core + 0x16), raw); idle(p, 1500); p.save('won'); print(p.f, '終わり', '場面', u(p.w(), 0x1BA9)); p.sheet()
