"""レイノス2 の味方の射撃。各機の腕の回転前後と、弾の登録位置・向きをエミュレーターで測る。"""
import json

from l2energy import W, e
from l2r25fly import ptr, signed
from l2sortie import address


def sample(n, t):
    W.load(f'l2_run_m{n}_{t}.st')
    e.run(1)
    slots = [address(slot) for slot in (9, 10, 11)]
    rows = []
    live = set()
    prev = {}
    for f in range(361):
        # 登録処理の途中で映像フレームをまたぐ場合がある。初期化の完了を待つと 1 拍遅れる。
        shots = set()
        for k in range(33, 81):
            o = address(k)
            if ptr(o + 4) in (0x0603523C, 0x06035374, 0x06035380) and e.peek8(o - 34) == 25:
                shots.add(o)
        if f:
            actors = [a for a in slots if e.peek8(a + 10) == 29 and prev[a][1] == 0]
            for o in sorted(shots - live):
                # 発射待ちが 0 → 29 の機体を使う。同時発射では腕の支点が最も近い機体を選ぶ。
                def distance(a):
                    x = signed(o + 32) - signed(a + 32)
                    y = signed(o + 34) - signed(a + 34) - prev[a][2]
                    return x*x + y*y

                a = min(actors, key=distance)
                actors.remove(a)
                dx = signed(o + 32) - signed(a + 32)
                dy = signed(o + 34) - signed(a + 34) - prev[a][2]
                facing = -1 if e.peek8(a + 14) & 1 else 1
                rows.append([n, t, f, slots.index(a) + 9, prev[a][0], signed(a + 20), facing,
                             signed(o + 20), dx, dy, -prev[a][2] / 16, -signed(a + 22) / 16])
        live = shots
        prev = {a: (signed(a + 20), e.peek8(a + 10), signed(a + 22)) for a in slots}
        e.step([])
    return rows


if __name__ == '__main__':
    print(json.dumps([row for n in (5, 6) for t in (1500, 3000) for row in sample(n, t)]))
