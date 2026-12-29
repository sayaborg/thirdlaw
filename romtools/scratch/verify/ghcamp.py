"""ガンハザード：バルトフ山のヘリ（3-2）の終わりから、次の面（デバッグの面 3-3、エミルと会う雪原）を最後まで通す：ghcamp.py（先に ghheli.py）
状態を /tmp/ghcamp_in.st（面の始め）・_ph<段>.st・_won.st、会話の頁を /tmp/ghcamp_talk.png に残す"""
import sys
from ghdura import posts
from ghhorn import Walk, idle, launch, leave
from ghplay import Play, cam, two, u

SHOWN, FOES = 400, (0xB482, 0xB012, 0xB090)   # 敵を原作のまま動かす長さ f と、定義

if __name__ == '__main__':
    p = Play('/tmp/ghheli_won.st', 'ghcamp')
    if two(p.w(), 0x89): leave(p)
    idle(p, 2200, 1900); [p.key(*k) for k in (('A', 6, 170), ('DOWN', 6, 60), ('A', 6, 200))]; p.put(0xD4, 2); launch(p, 0)   # 始めの 3 つは、補給の一覧からメニューへ戻る。地図の道なりでは先に稼ぎの面 3-9 へ着くので、行き先の番号 $D4 を書いて直接入る
    p.save('in'); print('地域', u(p.w(), 0xD2), '面', u(p.w(), 0xD4), '場面', u(p.w(), 0x1BA9)); posts(p, '面'); p.sheet()
    s, last, seen = Walk(p, False), None, {}; tick = s.tick

    def look(keys=()):
        """1 f 進め、段の変わり目と、エミルの機体の様子を書く。敵は、来てから SHOWN f は原作のまま動かし、その後で耐久を 0 にする"""
        global last
        tick(keys); w = p.w(); c = cam(w); ph = u(w, 0x1CE4)
        if ph != last: last = ph; print(p.f, '段', ph, '画面', c, '自機', s.me()); p.save(f'ph{ph}')
        for a in range(0xE80, 0x1240, 0x40):
            if not u(w, a) or u(w, a + 0x30) not in FOES: seen.pop(a, None); continue
            n = seen[a] = seen.get(a, 0) + 1
            if n > SHOWN: p.put(a + 0x24, 0)
        if p.f % 60 == 0 and ph in (5, 6, 7): print(p.f, *(f'{u(w, a + 0x30):04X}@{two(w, a + 0x16) + c[0]},{two(w, a + 0x1A) + c[1]}/{two(w, a + 0x24)}:{u(w, a + 0x38):04X}' for a in range(0xE80, 0x1340, 0x40) if u(w, a) and u(w, a + 0x30)))
    s.tick = look
    s.go(1960, 640)
    for _ in range(12000):
        look()
        if last == 9: break
    leave(p); p.save('won'); print(p.f, '終わり', '面', u(p.w(), 0xD4)); p.sheet()
