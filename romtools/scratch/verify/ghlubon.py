"""ガンハザード：面 2-2 の終わりからルボンの森（デバッグの面 2-8）へ行き、面を最後まで通す：ghlubon.py（1 分半ほど。先に ghalp.py）
出た物・弾・曲・段を書き、会話の頁を /tmp/ghlubon_talk.png、状態を /tmp/ghlubon_*.st に残す。敵は耐久を 1 に減らして早く倒す。"""
from ghplay import SUIT, Play, cam, two, u
p = Play('/tmp/ghalp_won.st', 'ghlubon')
while p.f < 4200: k = p.talk(); p.step((['A'] if p.f % 30 < 4 and p.f < 1100 else []) if k is None else k)   # 結果の画面と、地図の会話
for k, off in (('A', 600), ('A', 560), ('A', 170), ('DOWN', 40), ('A', 200)): p.key(k, 6, off)   # 新しく開いた森へ飛び、母艦のカタパルトから出る
p.key('START', 0, 900); p.save('in'); print('地図の会話', len(p.pages), '頁'); p.f, st, n, was, hop = 0, None, len(p.pages), 0, 0
while p.f < 7000 and not (p.f > 300 and cam(p.w()) == (0, 0)):
    w, f = p.w(), p.f; c = cam(w); mx = two(w, SUIT + 0x16) + c[0]; s = (u(w, 0x1CE4), w[0x1EB9], u(w, 0x1C0A))
    if s != st: st = s; print(f'{f} 段 {s[0]}、曲 {s[1]:02X}、残り {s[2]}（画面 {c}、自機 {mx}）'); p.save(f'ph{s[0]}')
    if len(p.pages) != n: n = len(p.pages); print(f'    {f} 頁 {n}（自機 {mx}）')
    if f % 300 == 0: print(f'    {f} 自機 {mx},{two(w, SUIT + 0x1A) + c[1]} 画面 {c}')
    foes = [(abs(x - mx), a, x - mx, hp) for a, x, y, hp in p.watch({}) if hp < 3000]; p.guard(); k = p.talk()
    if f % 20 == 0: hop = 45 if abs(mx - was) < 4 and not hop else hop; was = mx
    if k is None:
        k = ['RIGHT']
        if foes and min(foes)[0] < 130: d, a, dx, hp = min(foes); p.put(a + 0x24, 1); k = (['RIGHT' if dx > 0 else 'LEFT'] if f % 30 < 4 else []) + ['Y'] * (f % 60 < 8)
        if hop: hop -= 1; k = [*k, 'B']
    p.step(k)
p.save('won'); print(p.f, '面の終わり'); p.sheet()
