"""ガンハザード：面 2-1 の終わりからオステン村へ行き、面を最後まで通す：ghosten.py（40 秒ほど。先に ghsankt.py）
出た物・弾・曲・段を書き、会話の頁を /tmp/ghosten_talk.png、状態を /tmp/ghosten_*.st に残す（gunhazard_stage.py osten が絵を取る）。
機体の自機は枠 $0E00、降りた人は $0E40。降りると $0E00 の処理が止まった機体の物に替わる。敵は耐久を 4 に減らして早く倒す。"""
from ghplay import SUIT, Play, cam, two, u
MAN = 0xE40
p = Play('/tmp/ghsankt_won.st', 'ghosten')
while p.f < 2600: k = p.talk(); p.step((["A"] if p.f % 30 < 4 and p.f < 1300 else []) if k is None or p.f < 560 else k)   # 結果の画面と、地図の会話
for k, off in (('A', 560), ('A', 170), ('A', 120), ('DOWN', 40), ('A', 200)): p.key(k, 6, off)   # 村へ飛び、母艦のカタパルトから出る
p.key('START', 0, 700); p.save('in'); print('地図の会話', len(p.pages), '頁'); p.f, st, n = 0, None, len(p.pages)
while p.f < 21000 and not (p.f > 300 and cam(p.w()) == (0, 0)):
    w, f = p.w(), p.f; c = cam(w); foot = u(w, SUIT) == 0xA713; mx = two(w, (MAN if foot else SUIT) + 0x16) + c[0]; s = (u(w, 0x1CE4), w[0x1EB9], foot, u(w, 0x1C0A))
    if s != st: st = s; print(f'{f} 段 {s[0]}、曲 {s[1]:02X}、{"人" if foot else "機体"}、残り {s[3]}（画面 {c}、自機 {mx}）'); p.save(f'ph{s[0]}')
    if len(p.pages) != n: n = len(p.pages); print(f'    {f} 頁 {n}（自機 {mx}）')
    ph = s[0]; foes = [(abs(x - mx), a, x - mx, hp) for a, x, y, hp in p.watch({}) if hp <= 72 and 0xF40 <= a < 0x1100 and 14 <= ph < 17]; k = p.talk()
    if foot and two(w, MAN + 0x24) < 16: p.put(MAN + 0x24, 24)
    if not foot: p.guard()
    if k is None:
        if foes: d, a, dx, hp = min(foes); p.put(a + 0x24, min(hp, 4)); k = (['RIGHT' if dx > 0 else 'LEFT'] if d > 60 or f % 30 < 4 else []) + ['Y'] * (f % 60 < 8)
        else: k = ['RIGHT'] if ph < 12 else ['LEFT'] if ph < 14 else ['LEFT' if mx > 1500 else 'RIGHT'] if abs(mx - 1500) > 30 and ph < 17 else []
        if ph < 17: k += ['B'] * (f % 130 < 40)
    p.step(k)
print(p.f, '面の終わり'); p.sheet()
