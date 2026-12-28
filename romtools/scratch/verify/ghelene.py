"""ガンハザード：面 2-4 の終わりからエレヌの丘（デバッグの面 2-7）へ行き、面を最後まで通す：ghelene.py（先に ghosten.py）
出た物・弾・曲・段を書き、会話の頁を /tmp/ghelene_talk.png、状態を /tmp/ghelene_*.st に残す。敵は耐久を 4 に減らして早く倒す。"""
from ghplay import SUIT, Play, cam, two, u
p = Play('/tmp/ghosten_ph31.st', 'ghelene')
while p.f < 1500: k = p.talk(); p.step((['A'] if p.f % 30 < 4 and p.f < 1000 else []) if k is None else k)   # 結果の画面と、地図の会話
for k, off in (('A', 560), ('A', 170), ('A', 120), ('DOWN', 40), ('A', 200)): p.key(k, 6, off)   # 丘へ飛び、母艦のカタパルトから出る
p.key('START', 0, 700); p.save('in'); print('地図の会話', len(p.pages), '頁'); p.f, st, n = 0, None, len(p.pages)
while p.f < 9000 and not (p.f > 300 and cam(p.w()) == (0, 0)):
    w, f = p.w(), p.f; c = cam(w); mx = two(w, SUIT + 0x16) + c[0]; s = (u(w, 0x1CE4), w[0x1EB9], u(w, 0x1C0A))
    if s != st: st = s; print(f'{f} 段 {s[0]}、曲 {s[1]:02X}、残り {s[2]}（画面 {c}、自機 {mx}）'); p.save(f'ph{s[0]}')
    if len(p.pages) != n: n = len(p.pages); print(f'    {f} 頁 {n}（自機 {mx}）')
    foes = [(abs(x - mx), a, x - mx, hp) for a, x, y, hp in p.watch({}) if hp < 600 and abs(x - mx) < 300]; p.guard(); k = p.talk()
    if k is None:
        if s[0] >= 7: k = ['RIGHT'] + ['B'] * (f % 130 < 40) if mx < 4076 else ['DOWN'] + ['B'] * (f % 40 < 6); p.step(k); continue   # 右の端の矢印の所で、下とジャンプを押すと面を出る
        if foes: d, a, dx, hp = min(foes); f > 700 and p.put(a + 0x24, min(hp, 4)); k = (['RIGHT' if dx > 0 else 'LEFT'] if d > 60 or f % 30 < 4 else []) + ['Y'] * (f % 60 < 8)
        else: k = ['RIGHT']
        k += ['B'] * (f % 130 < 40)
    p.step(k)
print(p.f, '面の終わり'); p.save('won'); p.sheet()
