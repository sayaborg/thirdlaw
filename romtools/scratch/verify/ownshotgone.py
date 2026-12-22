"""検証 348：自機の弾が画面のどこで消えるか（実）。撃ち続け、弾の枠ごとに最後に見えた画面の位置を数える。
  使い方：python3 romtools/scratch/verify/ownshotgone.py l2 武器番号 [照準（1024 で 1 周、上が－）] | v 状態名 [ボタン 武器 レベル] | l 状態名 [ボタン 品]
  v の武器：0 VULCAN 1 LASER 2 MISSILE 3 PUNCH 4 NAPALM。l の品：$FFD056 の番号（解析 01）"""
import sys, collections; sys.path[:0] = ['romtools']
G = sys.argv[1]
def report(tag, last):
    print(tag, '消えた弾', len(last), '最後に見えた所（l2 は自機から px・命・速さ）', last[:14], flush=True)
if G == 'l2':
    import leynos2_weapon_fire as F
    e = F.e; OT = 0x06018824; W = int(sys.argv[2]); L = lambda a: e.peek16(a) << 16 | e.peek16(a + 2)
    AIM = int(sys.argv[3]) if len(sys.argv) > 3 else None
    def st(k):
        if AIM is not None:
            for i, v in enumerate((AIM >> 8 & 255, AIM & 255)): e.poke8(0x060189A0 + i, v)   # 照準を書いて固定する
        e.step(k)
    for keys in ([],):
        F.load('l2_m1_play.st'); e.run(2); F.setslot(2, W)
        for f in range(90): st(keys)   # 倍率が落ちつくまで待つ
        z = e.peek16(0x06018A14); cur = {}; last = []
        for f in range(150):
            st(keys + (['B'] if f % 4 < 2 else []))
            now = {}
            for k in range(4, 113):
                o = OT + 120 * k
                if L(o + 4) == 0x06021AF0: now[k] = (F.s16(e.peek16(o + 0x20)) / 16 - 1024, F.s16(e.peek16(o + 0x22)) / 16 - 1024, e.peek8(o + 9), F.s16(e.peek16(o + 16)) / 16, F.s16(e.peek16(o + 18)) / 16)
            for k, v in cur.items():
                if k not in now or now[k][2] > v[2]: last.append((round(v[0]), round(v[1]), v[2], v[3], v[4]))
            cur = now
        report('l2 武器 %d 倍率 %d 照準 %s（自機から px, 命, 速さ）' % (W, z, AIM), last)
else:   # ヴァルケン：枠 $10F0〜$1286（0x3A ずつ、＋22・＋26 が画面の位置）。レイノス：枠 $ACC0〜$AE77（0x2C ずつ、＋C・＋8 が位置）
    import os, struct
    from emu import Emu
    D = 'assets/original/romdata/states/' + ('' if G == 'v' else 'leynos/')
    e = Emu(G); raw = open(D + sys.argv[2], 'rb').read(); E = '<' if G == 'v' else '>'
    def mem():
        if G == 'v': return bytes(e.ram()[0x7E0000])
        b = bytearray(e.data.memory.blocks[0xFF0000]); b[0::2], b[1::2] = b[1::2], b[0::2]; return bytes(b)
    A, N, SZ, X, Y = (0x10F0, 7, 0x3A, 0x22, 0x26) if G == 'v' else (0xACC0, 10, 0x2C, 0x0C, 0x08)
    FIRE, u = (['Y'] if G == 'v' else ['B']), lambda m, a: struct.unpack_from(E + 'h', m, a)[0]
    if len(sys.argv) > 3: FIRE = [sys.argv[3]]
    K, LV = (int(sys.argv[4]) if len(sys.argv) > 4 else None), (int(sys.argv[5]) if len(sys.argv) > 5 else 2)
    def put(a, v):
        if G == 'v':
            for i in (0, 1): e.data.memory.assign(0x7E0000 + a + i, '|u1', v >> 8 * i & 255)
        else: e.data.memory.assign(0xFF0000 + a, '>i2', v)
    def hold():
        if G == 'v': put(0x14D4, 256)
        else: e.data.memory.assign(0xFF0000 + 0xB044, '|u1', 16)
        if G == 'l' and K is not None: put(0xD056, K); put(0xD09A, 0x99)
        for a in (range(0x1578, 0x17BD, 0x3A) if G == 'v' else range(0xB3A0, 0xB559, 0x2C)): put(a, 0)   # 敵を消す（当たって消えるのを除く）
    for keys in (['RIGHT'], ['UP'], ['DOWN']):
        e.load(raw)
        if G == 'v' and K is not None:
            put(0x66 + 2 * K, LV); e.step([])
            for n in range(16):
                if u(mem(), 0x1F0) == K: break
                e.step(['X'] if n % 2 == 0 else [])
                for _ in range(14): hold(); e.step([])
        for f in range(60): hold(); e.step(keys if keys != ['RIGHT'] else [])
        cur = {}; last = []; far = [0, 0, 0, 0]
        for f in range(240):
            hold(); e.step((keys if keys != ['RIGHT'] else []) + (FIRE if f % (4 if K is None else 40) < 2 else [])); m = mem(); now = {}
            for k in range(N):
                o = A + SZ * k
                if struct.unpack_from(E + 'H', m, o)[0]: now[k] = ('%04X' % (u(m, o) & 0xFFFF), u(m, o + X), u(m, o + Y))
            for k, v in cur.items():
                if k not in now or abs(now[k][1] - v[1]) + abs(now[k][2] - v[2]) > 60: last.append(v)
            cur = now
        P = (0x14CA + 0x22, 0x14CA + 0x26) if G == 'v' else (0xB030 + 0xC, 0xB030 + 8)
        report('%s %s 武器 %s 押し %s 自機 (%d, %d)' % (G, sys.argv[2], K, keys, u(m, P[0]), u(m, P[1])), [])
        print('   いちばん多い：', collections.Counter(last).most_common(12), flush=True)
