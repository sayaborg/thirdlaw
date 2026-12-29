"""ガンハザード：エミルを探す市街（デバッグの面 3-5）を最後まで通す：ghcity.py 始めの状態.st [敵を原作のまま動かす長さ f]
機体で右へ進み、少年に会って降り、歩いて右の端へ行く。段の変わり目・人・敵・会話を書き、状態を /tmp/ghcity_ph<段>.st、会話の頁を /tmp/ghcity_talk.png に残す"""
import sys
from ghplay import SUIT, Play, cam, two, u

MAN, SHOWN, LIMIT = 0xE40, int(sys.argv[2]) if len(sys.argv) > 2 else 400, 9000   # 降りた人の枠（ghfoot.py）、敵を原作のまま動かす長さ f、通す長さの上限 f。撃ち続けるのは、道をふさぐ壁を壊すため
FOES = (0xB012, 0xAECA, 0xB482, 0xB090)

if __name__ == '__main__':
    p = Play(sys.argv[1], 'ghcity'); last, seen, known, still, x0 = None, {}, set(), 0, 0
    while p.f < LIMIT:
        w = p.w(); c = cam(w); ph = u(w, 0x1CE4); foot = u(w, 0x1C56) & 0x40; at = lambda a: (two(w, a + 0x16) + c[0], two(w, a + 0x1A) + c[1])
        if ph != last: last = ph; print(p.f, '段', ph, '画面', c, '機体', at(SUIT), '人', at(MAN), f'旗 {u(w, 0x1C56):04X}'); p.save(f'ph{ph}')
        if ph == 40 or not two(w, 0x89) and p.f > 600: break
        for a in range(0xE40, 0x1340, 0x40):
            d = u(w, a + 0x30)
            if not u(w, a): seen.pop(a, None); continue
            if (a, d) not in known: known.add((a, d)); print(f'  {p.f} 枠 {a:04X} 定義 {d:04X} {at(a)} 耐久 {two(w, a + 0x24)} 脚本 {u(w, a + 0x38):04X}')
            if d in FOES:
                n = seen[a] = seen.get(a, 0) + 1
                if n > SHOWN: p.put(a + 0x24, 0)
        p.guard()
        if u(w, MAN) and 0 < two(w, MAN + 0x24) < 100: p.put(MAN + 0x24, 220)
        k = p.talk(); x = at(MAN if foot else SUIT)[0]; still = still + 1 if x == x0 else 0; x0 = x
        way = ['DOWN'] if still > 20 and p.f % 120 < 30 else ['RIGHT'] + ['B'] * (still > 20 and 60 < p.f % 120 < 90)   # 止まったら、つかまった所から降りるのと、跳ぶのを替わりばんこに
        p.step(way + ['Y'] * (p.f % 12 < 6) if k is None else k)
    p.save('won'); print(p.f, '終わり', '面', u(p.w(), 0xD4))
    if p.pages: p.sheet()
