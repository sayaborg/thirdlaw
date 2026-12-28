"""ガンハザード：レーダーサイト（3-1）の終わりから、次の面（デバッグの面 3-2、夜のバルトフ山のヘリ部隊）を最後まで通す：ghheli.py（先に ghradar.py）
行き方：3-1 の結果と通信の後、地図は、そのまま次の行き先のカタパルトの画面になる。
ヘリは、来てから SHOWN f は原作のまま動かし、その後で耐久を 0 にして落とす。3 機を落とすと探索になり、面の端で下とジャンプを押すと帰る。
状態を /tmp/ghheli_in.st（面の始め）・_ph<段>.st・_won.st、会話の頁を /tmp/ghheli_talk.png に残す"""
import sys
from ghdura import posts
from ghhorn import Walk, idle, launch, leave
from ghplay import Play, cam, two, u
SHOWN = 900
WAY = ((1300, 840), (1700, 660), (1950, 480), (2300, 560), (2700, 560), (3000, 600), (3300, 620), (3560, 560), (3900, 520), (4400, 420), (4590, 380))

if __name__ == '__main__':
    p = Play('/tmp/ghradar_won.st', 'ghheli'); idle(p, 4300, 2200); launch(p, 0); p.save('in'); print('地域', u(p.w(), 0xD2), '面', u(p.w(), 0xD4)); posts(p, '面'); s = Walk(p, False)
    last, heli, born, way = None, None, 0, list(WAY); tick = s.tick

    def look(keys=()):
        global last, heli, born
        tick(keys); w = p.w(); c = cam(w); ph = u(w, 0x1CE4)
        if ph != last: last = ph; print(p.f, '段', ph, s.me()); p.save(f'ph{ph}')
        big = [a for a in range(0xE80, 0x1240, 0x40) if u(w, a) and two(w, a + 0x24) > 500]
        if big and heli is None: born = p.f; print(p.f, 'ヘリ', hex(big[0]), two(w, big[0] + 0x16) + c[0], two(w, big[0] + 0x1A) + c[1]); p.save(f'heli{ph}')
        heli = big[0] if big else None
        if heli and p.f - born > SHOWN: p.put(heli + 0x24, 0)
    s.tick = look
    while way:
        if heli is None: s.go(*way.pop(0))
        for _ in range(60): look()
    leave(p); p.save('won'); idle(p, 1800, 1200); print(p.f, '終わり', '面', u(p.w(), 0xD4)); p.sheet()
