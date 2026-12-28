"""ガンハザード：ニューヨークからサンクトリヒへ行き、面 2-1（連邦政府軍本部）を最後まで通す：ghsankt.py（20 秒ほど。先に ghhub.py）
出た物の種類・所・耐久・曲・段と、敵の撃った弾の出た所・速さを書き、会話の頁を /tmp/ghsankt_talk.png、状態を /tmp/ghsankt_*.st に残す（gunhazard_stage.py sankt が絵を取る）。
デバッグ画面から始めた 2-1 は、会話と奇襲の済んだ後の形（味方の兵だけ）になる。敵は耐久を 4 に減らして早く倒す。"""
from ghplay import SUIT, Play, cam, two, u
p = Play('/tmp/ghhub.st', 'ghsankt')
for k, off in (('RIGHT', 110), ('RIGHT', 110), ('A', 1500), ('A', 260), ('A', 120), ('DOWN', 40), ('A', 60)): p.key(k, 6, off)
p.key('START', 0, 900); print('地図の会話', len(p.pages), '頁'); p.save('in'); p.f, st = 0, None
while p.f < 6500 and cam(p.w()) != (0, 0):
    w, f = p.w(), p.f; c = cam(w); mx = two(w, SUIT + 0x16) + c[0]; s = (u(w, 0x1CE4), u(w, 0x1C0A) // 12, w[0x1EB9])
    if s != st: st = s; print(f'{f} 段 {s[0]}、残り {s[1]}、曲 {s[2]:02X}（画面 {c}、自機 {mx}）')
    if s[0] == 6: p.save('won')
    foes = [(abs(x - mx), a, x - mx, hp) for a, x, y, hp in p.watch({600: 'ally', 16: 'men', 72: 'raid'}) if hp <= 72 and s[0] >= 5 and 0xF40 <= a < 0x1100]; k = p.talk(); p.guard()
    if s[0] >= 5 and (k is None or f > 3400):   # 奇襲：会話の間も、敵は待たない。初めの 500 f ほどは、倒さずに動きを見る
        k = []
        if foes and f > 3400:
            d, a, dx, hp = min(foes); p.put(a + 0x24, min(hp, 4))
            k = (['RIGHT' if dx > 0 else 'LEFT'] if d > 60 or f % 30 < 4 else []) + ['Y'] * (f % 60 < 50) + ['B'] * (f % 150 < 20)
        k += ['A'] * (f % 40 < 3)
    elif k is None: k = ['RIGHT'] + ['B'] * (f % 130 < 40)
    p.step(k)
print(p.f, '面の終わり'); p.sheet()
