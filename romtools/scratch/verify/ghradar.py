"""ガンハザード：ヴェント司令部（2-5）の終わりから、サンクトリヒを出てニューヨークへ戻り、ボルクタのレーダーサイト（3-1）を最後まで通す：ghradar.py [in]（先に ghvent.py。in は、残してある面の始めから）
行き方：母艦の艦橋 → エレヌの丘 → オステン村 → 連邦政府軍本部 → 国外 → ニューヨーク → 世界地図で右へ 3 つ目がボルクタ。
状態を /tmp/ghradar_in.st（面の始め）・_genos.st（ジェノスと会う前）・_base.st（基地の手前）・_raid.st（政府軍の機体が降りてくる時）・_won.st、会話の頁を /tmp/ghradar_talk.png に残す。結果の画面のあと、地図の上でヨハンセンの通信が入る。
敵を消しながら進むと、倒した数で進む段取りが動かない。ここでは消さずに、耐久を減らして撃つ。"""
import sys
from ghdura import posts
from ghhorn import Walk, idle
from ghplay import Play, cam, two, u

if __name__ == '__main__':
    inside = 'in' in sys.argv; p = Play('/tmp/ghradar_in.st' if inside else '/tmp/ghvent_won.st', 'ghradar')
    if not inside:
        idle(p, 6600, 2000)
        for keys in (('RIGHT', 60), ('A', 600), ('LEFT', 300), ('A', 900), ('B', 300), ('LEFT', 200), ('A', 900), ('B', 300), ('LEFT', 200), ('LEFT', 200), ('A', 900), ('B', 300), ('LEFT', 200), ('A', 2700), ('B', 100), ('B', 100), ('B', 100), ('B', 500), ('RIGHT', 110), ('RIGHT', 110), ('RIGHT', 110), ('A', 1500), ('A', 260), ('A', 300), ('DOWN', 40), ('A', 200)): p.key(keys[0], 6, keys[1])
        p.key('START', 0, 900); idle(p, 600); p.save('in')
    print('地域', u(p.w(), 0xD2), '面', u(p.w(), 0xD4)); posts(p, '面'); s = Walk(p); s.clear = False
    phase = lambda: u(p.w(), 0x1CE4)
    for x, y in ((1500, 560), (1700, 330)): s.go(x, y)
    p.save('genos'); n = 0
    while phase() < 3 and n < 2000: s.tick(['RIGHT']); n += 1   # 山の上で会話
    idle(p, 1300)
    for x, y in ((2130, 520), (2300, 400), (2560, 480), (2800, 470), (3000, 380), (3200, 350), (3600, 340)): s.go(x, y)
    p.save('base')
    for x, y in ((3850, 420), (4000, 400), (4240, 350)): s.go(x, y)
    seen, last = {}, None
    for i in range(12000):
        w = p.w(); c = cam(w); mx = s.me()[0]; near = None
        if phase() != last: last = phase(); print(p.f, '段', last, s.me(), c); p.save(f'ph{last}')
        if last == 13 and c == (0, 0): break
        for a in range(0xE80, 0x1240, 0x40):
            kind, x, hp = u(w, a), two(w, a + 0x16) + c[0], two(w, a + 0x24)
            if kind != 0xC720 or not 0 < hp < 2000: seen.pop(a, None); continue
            if a not in seen: seen[a] = 1; print('  機体', p.f, hex(a), x, two(w, a + 0x1A) + c[1], '耐久', hp); p.save('raid')
            if hp > 30: p.put(a + 0x24, 30)
            if near is None or abs(x - mx) < abs(near - mx): near = x
        d = (near - mx) if near else 0; s.tick((['RIGHT'] if d > 0 else ['LEFT'] if d < 0 else []) * (i % 30 < 4 or abs(d) > 90) + ['Y'] * (i % 14 < 7))
    p.save('won'); idle(p, 3400, 2200); print(p.f, '終わり', '面', u(p.w(), 0xD4)); p.sheet()
