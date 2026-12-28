"""ガンハザード：面 2-8 の終わりから、デュア師団施設（2-6）の扉で引き返し、ホルン師団施設（デバッグの面 2-3）へ行って ID カードを取るまで：ghhorn.py [in]（先に ghlubon.py）
迷路の中は、自機の位置を書いて道なりに動かす（gunhazard_field.py の当たりから道を探す）。出た物の置き場と弾を書き、状態を /tmp/ghhorn_*.st、会話の頁を /tmp/ghhorn_talk.png に残す。
in を付けると、残してある基地の中の状態（/tmp/ghhorn_room.st）から始める。"""
import heapq, sys
import numpy as np
from ghplay import SUIT, Play, cam, two, u
from gunhazard_field import LEDGE, SOLID, parts
C = 8   # 道を探す升 px


class Walk:
    """当たりの表から、体（幅 32・高さ 48 px）の通る道を探して動かす"""
    def __init__(s, p, clear=True):
        s.p, s.out, s.clear = p, {}, clear; ram = np.frombuffer(p.w(), np.uint8); solid = ram[SOLID + parts(ram)]; f = np.kron((solid != 0) & (solid != LEDGE), np.ones((16 // C, 16 // C), bool))
        near = lambda up, low, side: np.any([np.roll(np.roll(f, dy, 0), dx, 1) for dy in range(-up, low + 1) for dx in range(-side, side + 1)], 0)
        s.free, s.cost = ~near(2, 1, 0), 1 + 6 * near(2, 2, 1) + 3 * near(4, 4, 2)   # 壁の近くは、通れても避ける

    def me(s): w = s.p.w(); c = cam(w); return two(w, SUIT + 0x16) + c[0], two(w, SUIT + 0x1A) + c[1]

    def cell(s, x, y): Y, X = np.nonzero(s.free); i = np.argmin(abs(Y * C - y) + abs(X * C - x)); return int(Y[i]), int(X[i])

    def tick(s, keys=()):
        """1 f 進める。新しく出た物を書く"""
        p = s.p; p.guard(); k = p.talk(); p.step(list(keys) if k is None else k); w = p.w(); c = cam(w)
        for a in range(0xE80, 0x1240, 0x40):
            q = (u(w, a), two(w, a + 0x16) + c[0], two(w, a + 0x1A) + c[1], two(w, a + 0x24))
            if not (q[0] and 0 < q[3] < 200): continue
            if not any(abs(q[1] - x) < 24 and abs(q[2] - y) < 24 for x, y in s.out.values()): s.out[len(s.out)] = q[1:3]; print(f'  {p.f} 種 {q[0]:04X} 横 {q[1]} 縦 {q[2]} 耐久 {q[3]}（自機 {s.me()}）')
            if s.clear and q[3] > 1: p.put(a, 0)   # 道をふさぐので、書いたら消す（耐久 1 の箱は残す）

    def go(s, x, y, v=6):
        b = s.cell(x, y); D, G, q = {b: None}, {b: 0}, [(0, b)]
        while q:
            g, n = heapq.heappop(q)
            if g > G[n]: continue
            for d in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                m = (n[0] + d[0], n[1] + d[1])
                if 0 <= m[0] < s.free.shape[0] and 0 <= m[1] < s.free.shape[1] and s.free[m] and g + s.cost[m] < G.get(m, 1e9): D[m], G[m] = n, g + int(s.cost[m]); heapq.heappush(q, (G[m], m))
        mx, my = s.me(); a = min(D, key=lambda n: abs(n[0] * C - my) + abs(n[1] * C - mx))   # つながっている所のうち、今いる所にいちばん近い升から
        still = 0
        while a:
            w = s.p.w(); mx, my = s.me(); dx, dy = a[1] * C + 4 - mx, a[0] * C + 4 - my
            if max(abs(dx), abs(dy)) <= 6: a, still = D[a], 0; continue
            still += 1
            if still > 200: p = s.p; p.save('stuck'); sys.exit(f'詰まった {mx},{my} → {x},{y}')
            [s.p.put(SUIT + o, 0) for o in (0xC, 0xE, 0x10, 0x12)]; s.p.put(SUIT + 0x16, (two(w, SUIT + 0x16) + max(-v, min(v, dx))) & 0xFFFF); s.p.put(SUIT + 0x1A, (two(w, SUIT + 0x1A) + max(-v, min(v, dy))) & 0xFFFF); s.tick(['B'] * (s.p.f % 10 < 5))


def leave(p):
    """下とジャンプで、扉か面の端から出る。画面が替わるまで"""
    for f in range(600):
        k = p.talk(); p.guard(); p.step((['DOWN'] + ['B'] * (f % 40 < 6)) if k is None else k)
        if cam(p.w()) == (0, 0): break


def idle(p, n, press=0):
    """n f 待つ。会話は送り、始めの press f は、結果の画面のために決定も押す"""
    for f in range(n): k = p.talk(); p.step((['A'] if f % 30 < 4 and f < press else []) if k is None else k)


def launch(p, dock):
    for k, off in ((('A', 560),) if dock else ()) + (('A', 170), ('DOWN', 40), ('A', 200)): p.key(k, 6, off)
    p.key('START', 0, 900); idle(p, 400)


if __name__ == '__main__':
    inside = 'in' in sys.argv; p = Play('/tmp/ghhorn_room.st' if inside else '/tmp/ghlubon_won.st', 'ghhorn')
    if not inside:
        leave(p); idle(p, 3710, 1210); launch(p, 0); print('デュア師団施設', u(p.w(), 0xD4)); s = Walk(p); s.go(2728, 112); idle(p, 500); s.go(700, 687)
        while s.me()[0] > 536: p.guard(); p.step(['LEFT'])
        leave(p); idle(p, 3000, 700)
        for k, off in (('UP', 120), ('A', 900), ('B', 300), ('UP', 120), ('A', 900)): p.key(k, 4, off)   # 森へ戻ってから、北の施設へ飛ぶ
        launch(p, 1); p.save('yard'); print('ホルン師団施設', u(p.w(), 0xD4)); s = Walk(p)
        for x, y in ((1200, 420), (2100, 480), (2700, 640), (2850, 400), (2100, 110), (2850, 140), (3400, 230), (3500, 560), (3900, 640), (4200, 640), (4100, 350), (3700, 160), (4430, 200), (4280, 140)): s.go(x, y)
        leave(p); idle(p, 400); p.save('room')
    s = Walk(p)
    for x, y in ((1950, 380), (2100, 540), (2150, 890), (1720, 610), (1500, 880), (1000, 880), (500, 880), (364, 520), (612, 685)): s.go(x, y)   # 最後は ID カードの箱の右
    idle(p, 30)
    for f in range(150): s.tick(['LEFT'] if f < 5 else ['DOWN'] + ['Y'] * (f % 14 < 7))   # 箱は低いので、下げて撃つ
    s.go(568, 691, 3); idle(p, 700); p.save('won'); print(p.f, '終わり', cam(p.w())); p.sheet()
