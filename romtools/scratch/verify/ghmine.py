"""ガンハザード：地雷原の先のエミルを見つける面（デバッグの面 3-6）を最後まで通す：ghmine.py 始めの状態.st
機体で右へ進み、斜面で止まったら噴いて越える。1 つ目の横穴は中の縦穴から下へ抜け、2 つ目は上を越えて、3 つ目（横 3200）でエミルに会う。段の変わり目・人・機体・会話を書き、状態を /tmp/ghmine_ph<段>.st、会話の頁を /tmp/ghmine_talk.png に残す"""
import sys
from ghplay import SUIT, Play, cam, two, u

LIMIT = 6000   # 通す長さの上限 f
OVER = ((2640, 2700, 575),)   # 噴いて越える所：横の範囲と、ここより上へ出るまで横へ動かない縦 px

if __name__ == '__main__':
    p = Play(sys.argv[1], 'ghmine'); last, known, still, x0, up, back = None, set(), 0, 0, 0, False
    while p.f < LIMIT:
        w = p.w(); c = cam(w); ph = u(w, 0x1CE4); at = lambda a: (two(w, a + 0x16) + c[0], two(w, a + 0x1A) + c[1])
        if ph != last: last = ph; print(p.f, '段', ph, '画面', c, '機体', at(SUIT)); p.save(f'ph{ph}')
        if ph == 40 or not two(w, 0x89) and p.f > 600: break
        for a in range(0xE40, 0x1340, 0x40):
            d = u(w, a + 0x30); n = u(w, a + 0x38)
            if u(w, a) and d != 0xBA7D and (a, d, n) not in known: known.add((a, d, n)); print(f'  {p.f} 枠 {a:04X} 定義 {d:04X} {at(a)} 耐久 {two(w, a + 0x24)} 脚本 {n:04X}')
        p.guard(); k = p.talk(); x, y = at(SUIT); still = still + 1 if x == x0 else 0; x0 = x
        if p.f % 200 == 0: print('  ', p.f, x, y)
        if still > 12 and not up: up = 70
        under = any(a < x < b and y > h for a, b, h in OVER)
        if under: p.save('over'); up = up or 150
        if 1980 < x < 2060 and 600 < y < 700: back = True   # 1 つ目の横穴の行き止まり：左の縦穴へ戻る
        if y > 720: back = False
        up = max(0, up - 1)
        p.step(([] if under else ['LEFT' if back else 'RIGHT']) + ['B'] * (up > 8 and not back) if k is None else k)
    p.save('won'); print(p.f, '終わり', '面', u(p.w(), 0xD4))
    if p.pages: p.sheet()
