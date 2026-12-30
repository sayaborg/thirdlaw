"""ガンハザード：敵基地の地下トンネル（デバッグの面 7-7、面の表 86）。本編は 2 回目の訪問で、僚機がルヴェン（主記憶 $7E7561 の下 4 bit が 3）で、爆弾を買ってある（$7E7540 の下 4 bit が 0 でない）時にだけ始まる（読 $C4:5820）
  ghtunnel.py                      本編の始まりの状態 /tmp/ghtun_in.st を残す
  ghtunnel.py run 状態 f数 札      右へ撃ちながら進み（ルヴェンは傷つけない）、段と、列車が着く所までの状態 /tmp/ghtun_札.st を残す（会話の頁は /tmp/ghtun_札_talk.npy）
  ghtunnel.py ride 状態 f数 boss   列車の荷台に自機を置いて待ち、同じ事をする。着いた先がボス戦の状態（会話の頁に操縦者の顔が出る。倒した後の会話は、続けて札 down で取る）
  ghtunnel.py fight 係の表         ボスの攻撃（$C4 の表 93EC・9421・9450・9485。0 なら動きのまま、1 なら自機を反対の端に置くだけ）を続けて出させ、姿の移りと弾と自機の傷を並べ、姿を /tmp/ghtun_bro_係の表.pkl に残す
  ghtunnel.py bomb                 ルヴェンが置いた爆弾の、点滅の 2 コマ → /tmp/ghtun_bomb.pkl
  ghtunnel.py wagon                通り過ぎる列車の絵をつなぐ → /tmp/ghtun_wagon.png（まん中が、列車の物の位置の横）
  ghtunnel.py mate                 ルヴェンの機体の姿 → /tmp/ghtun_mate.pkl"""
import pickle
import sys
import numpy as np
from PIL import Image
from ghplay import SUIT, Play, four, two, u

BOSS, BODY, MATE, TRAIN = 0xF40, 0x180, 0x1C4A, 0xD210   # ボスの当たりの枠と、体の枠（姿の番地 ＋08・係 ＋00・係の表 ＋32 はこちらで替わる）。僚機の枠を指す所。列車の定義


def enter():
    from gunhazard import STAGES, WRAM, Game
    g = Game(); e = g.e; e.load(g.menu)
    for key, n in (('DOWN', 1), ('RIGHT', 3), ('DOWN', 4), ('RIGHT', STAGES.index('7-7'))):   # FRIEND の 3 番がルヴェン
        for _ in range(n): e.tap(key, 4, 6)
    for f in range(426): e.step(['START'] if f < 6 else []); e.data.memory.assign(0x7E7561, '|u1', 3); e.data.memory.assign(0x7E7540, '|u1', 1)
    print('訪問', u(e.ram()[WRAM], 0x1CDA)); open('/tmp/ghtun_in.st', 'wb').write(e.save())


def whole(p):   # 僚機を、傷つかないようにする
    w = p.w(); a = u(w, MATE)
    if a: p.put(a + 0x24, u(w, a + 0x3E))
    return w


def run(state, n, tag, ride=False):
    p = Play(state, f'ghtun_{tag}'); p.save = lambda *a: None; was = None
    if ride: p.put(SUIT + 0x16, 120); p.put(SUIT + 0x1A, 90)
    for f in range(int(n)):
        w = whole(p); a = u(w, MATE); now = u(w, 0x1CE4)
        if now != was or f % 150 == 0: was = now; print(f, '段 %X' % now, (u(w, 0x89), u(w, 0x8B)), '友', a and two(w, a + 0x16) + u(w, 0x89), ' '.join('%04X@%d,%d:%d' % (u(w, q + 0x30), two(w, q + 0x16) + u(w, 0x89), two(w, q + 0x1A), u(w, q + 0x24)) for q in range(0xE40, 0x1340, 0x40) if u(w, q) and q != a and u(w, q + 0x30) > 0x8000)[:200], flush=True)
        t = p.talk(); p.guard(); shot = ['Y'] if f % 12 < 6 else []; p.step(t if t is not None else shot if ride else ['RIGHT'] + shot)
    open(f'/tmp/ghtun_{tag}.st', 'wb').write(p.e.save()); p.pages and p.sheet()


def fight(at='0'):
    import gunhazard_stage as S
    N, at = 112, int(at, 16); p = Play('/tmp/ghtun_boss.st', 'ghtun_fight'); p.save = lambda *a: None; G, was, old, t0 = {}, None, set(), 0
    for f in range(900):
        w = p.w(); p.put(BOSS + 0x24, 8000); k, c, x = u(w, BODY + 8), u(w, BODY), two(w, BOSS + 0x16); left = bool(u(w, BODY + 0xA) & 0x4000)
        shots = {(a, u(w, a)) for a in range(0xBC0, 0xE00, 0x40) if u(w, a)}; new = [a for a, _ in shots - old]; old = shots
        if (c, k) != was or new: was = c, k; print(f, '係 %04X 姿 %04X' % was, (x, two(w, BOSS + 0x1A)), '左' if left else '右', '自', two(w, SUIT + 0x16), '耐', u(w, SUIT + 0x24), [(two(w, a + 0x16) - x, two(w, a + 0x1A) - two(w, BOSS + 0x1A), round(four(w, a + 0xC), 2), round(four(w, a + 0x10), 2)) for a in new])
        if at:
            if at > 1 and c == 0xC8B5 and f > 60 and f - t0 > 60 and 40 < x < 216: p.put(BODY, 0xC812); p.put(BODY + 0x32, at); t0 = f
            p.put(SUIT + 0x16, 20 if left else 236)
            if c in (0xC818, 0xC8B5) and k >= 0xD300: p.put(BODY + 0x16, 200 if left else 56)   # 鎖の腕が、画面の外へ切れないように
        elif not 16 < two(w, SUIT + 0x16) < 240: p.put(SUIT + 0x16, 128)
        if 20 < x < 236 and (im := S.sprite(p, BOSS, N, True)).getbbox(): im = im if left else im.transpose(Image.FLIP_LEFT_RIGHT); G.setdefault(k, {}).setdefault(im.tobytes(), [im, 0])[1] += 1
        p.guard(); p.step(p.talk() or [])
    pickle.dump({k: list(q.values()) for k, q in G.items()}, open('/tmp/ghtun_bro_%X.pkl' % at, 'wb'))


def bomb():
    import gunhazard_stage as S
    p = Play('/tmp/ghtun_a_end.st', 'ghtun_bomb'); p.save = lambda *a: None; L, laid = {}, 0
    for f in range(1100):
        w = whole(p); k = u(w, u(w, MATE) + 8)
        if k == 0xEE80: laid = f
        if laid and 130 <= f - laid < 230:   # 仕掛けて走り出した後。爆弾は、置いた時のルヴェンの所（画面の縦 173〜191）に残る
            im = Image.fromarray(S.render2(S.parse2(p.e.save()), 3, 0x6000)).crop((0, 173, 256, 191)); a = np.array(im); a[:, max(0, two(w, u(w, MATE) + 0x16) - 24):] = 0
            for x in range(20, 180):
                q = a[:, x:x + 14]
                if q[:, 0, 3].any() and not a[:, x - 4:x, 3].any() and not a[:, x + 14:x + 18, 3].any(): L.setdefault(q.tobytes(), [q.copy(), 0])[1] += 1
        p.guard(); t = p.talk(); p.step(t if t is not None else ['RIGHT'] if f % 3 == 0 else [])
    print([n for _, n in L.values()]); pickle.dump(sorted(L.values(), key=lambda q: -q[1]), open('/tmp/ghtun_bomb.pkl', 'wb'))


def wagon():
    import bg
    p = Play('/tmp/ghtun_in.st', 'ghtun_wagon'); p.save = lambda *a: None; C = np.zeros((256, 1400, 4), np.uint8)
    for f in range(4500):
        w = whole(p); a = next((a for a in range(0xE40, 0x1340, 0x40) if u(w, a) and u(w, a + 0x30) == TRAIN), None)
        if a and f % 10 == 0:
            im = bg.bgmap(p.e.save(), 0, 4)[0]; h, v, x = two(w, 0x8D), two(w, 0x8F), two(w, a + 0x16)
            for q in range(8, 248):
                X = q - x + 700
                if 560 <= X < 840 and (col := im[(np.arange(224) + v) % 256, (q + h) % 256])[:, 3].any() and not C[:, X, 3].any(): C[:224, X] = col
        t = p.talk(); p.guard(); p.step(t if t is not None else ['RIGHT'] + (['Y'] if f % 12 < 6 else []))
    im = Image.fromarray(C); print(im.getbbox()); im.crop((556, 86, 844, 190)).save('/tmp/ghtun_wagon.png')


def mate():
    import gunhazard_stage as S
    p = Play('/tmp/ghtun_a_end.st', 'ghtun_mate'); p.save = lambda *a: None
    pickle.dump(S.poses(p, '/tmp/ghtun_a_end.st', 0xDB62, 32, 1500, room=40, own=True, often=True, hp=375, keys=lambda f: ['RIGHT', 'Y'] if f % 12 < 6 else ['RIGHT']), open('/tmp/ghtun_mate.pkl', 'wb'))


if __name__ == '__main__': {'run': run, 'ride': lambda *a: run(*a, ride=True), 'fight': fight, 'wagon': wagon, 'bomb': bomb, 'mate': mate}.get(''.join(sys.argv[1:2]), enter)(*sys.argv[2:])
