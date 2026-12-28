"""ガンハザード：ID カード 1 を持ってデュア師団施設（2-6）へ行き、扉から中へ入って、ID カード 2 を取るまで：ghdura.py（先に ghhorn.py）
配置の表（主記憶 $2F2C から 7 バイトずつ。横・縦・種類 3 バイト。終わりは $FFFF）を、外と中で書き出す。状態を /tmp/ghdura_room.st（中の始め）・/tmp/ghdura_won.st、会話の頁を /tmp/ghdura_talk.png に残す。"""
from ghhorn import Walk, idle, launch, leave
from ghplay import Play, cam, two, u

POSTS = 0x2F2C


def posts(p, name):
    """面の敵と箱の置き場。歩き回らなくても全部分かる"""
    w, a = p.w(), POSTS; print(name)
    while u(w, a) != 0xFFFF: print(f'  横 {two(w, a)} 縦 {two(w, a + 2)} 種類 {bytes(w[a + 4:a + 7]).hex(" ")}'); a += 7


if __name__ == '__main__':
    p = Play('/tmp/ghhorn_won.st', 'ghdura'); idle(p, 3600, 900)
    p.key('UP', 4, 120); p.key('A', 4, 900); p.key('B', 4, 300); p.key('A', 4, 900); p.put(0xD4, 5); launch(p, 0); posts(p, '外')   # 行き先（$D4）を、地図で選ぶ代わりに書く
    s = Walk(p); s.go(2728, 112); idle(p, 300); leave(p); idle(p, 500); p.save('room'); posts(p, '中')
    s = Walk(p); s.go(2236, 620); idle(p, 30)
    for f in range(200): s.tick(['RIGHT'] if f < 5 else ['DOWN'] + ['Y'] * (f % 14 < 7))   # 箱は低いので、下げて撃つ
    s.go(2280, 622, 3); idle(p, 800); p.save('won'); print(p.f, '終わり', cam(p.w())); p.sheet()
