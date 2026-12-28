"""ガンハザード：面 2-7 の終わりからアルペンヌ（デバッグの面 2-2）へ行き、面を最後まで通す：ghalp.py（1 分半ほど。先に ghelene.py）
出た物・弾・曲・段と、2 つのポッドの動きを書き、会話の頁を /tmp/ghalp_talk.png、状態を /tmp/ghalp_*.st に残す。敵は耐久を 1 に減らして早く倒す。
steal を付けると敵を倒さずに立ち、ポッドが奪われる様子を見る。"""
import sys
from ghplay import SUIT, Play, cam, two, u
steal = 'steal' in sys.argv; p = Play('/tmp/ghelene_won.st', 'ghsteal' if steal else 'ghalp')
while p.f < 2600: k = p.talk(); p.step((['A'] if p.f % 30 < 4 and p.f < 1000 else []) if k is None else k)   # 結果の画面と、地図の会話
for k, off in (('DOWN', 120), ('LEFT', 120), ('A', 500), ('B', 200), ('LEFT', 120), ('A', 600), ('A', 560), ('A', 170), ('DOWN', 40), ('A', 200)): p.key(k, 4, off)   # オステン村へ戻ってからアルペンヌへ飛び、母艦のカタパルトから出る
p.key('START', 0, 900); p.save('in'); print('地図の会話', len(p.pages), '頁'); p.f, st, n, pods = 0, None, len(p.pages), {}
while p.f < 9000 and not (p.f > 300 and cam(p.w()) == (0, 0)):
    w, f = p.w(), p.f; c = cam(w); mx = two(w, SUIT + 0x16) + c[0]; s = (u(w, 0x1CE4), w[0x1EB9], u(w, 0x1C0A))
    if s != st: st = s; print(f'{f} 段 {s[0]}、曲 {s[1]:02X}、残り {s[2]}（画面 {c}、自機 {mx}）'); p.save(f'ph{s[0]}')
    if len(p.pages) != n: n = len(p.pages); print(f'    {f} 頁 {n}（自機 {mx}）')
    for a in (0x1140, 0x1180):
        q = (u(w, a), two(w, a + 0x16) + c[0], two(w, a + 0x1A) + c[1], two(w, a + 0x24))
        if (q[0] or pods.get(a, q)[0]) and q != pods.get(a) and f % 30 == 0: print(f'    {f} ポッド {a:04X} {q[0]:04X} {q[1:]}'); pods[a] = q
    foes = [(abs(x - mx), a, x - mx, hp) for a, x, y, hp in p.watch({}) if a < 0x1100 and hp < 600]; p.guard(); k = p.talk()
    if k is None:
        if foes and not steal: d, a, dx, hp = min(foes); p.put(a + 0x24, 1); k = (['RIGHT' if dx > 0 else 'LEFT'] if d > 90 or f % 30 < 4 else []) + ['Y'] * (f % 60 < 8)
        else: k = ['RIGHT'] if mx < 1790 else ['LEFT'] if mx > 1850 else []
        k += ['B'] * (f % 400 < 30 or mx < 1500 and f % 130 < 40)
    p.step(k)
p.save('won'); print(p.f, '面の終わり'); p.sheet()
