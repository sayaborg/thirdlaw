# レイノスの「1 段回す」$70E8 をそのまま写したモデル（検証 589 章）と、試作の決まり（四捨五入した向きと同じなら「合った」）を、浮く砲台の動き（1 px/f、16 f ごとに向き）で比べる。
#  使い方：python3 lyturn16_model.py [check]   check：lyturn16.py の出力（標準入力）と、終わりの向き・合ったかを照らす
import sys, math
T = [50, 171, 383, 1286, 1287, 383, 171, 50] * 2; INC, DEC, OK = 1, -1, 0
def rom(d, ox, oy, px, py):
    dy, dx = py - oy, px - ox; q = d >> 2
    if q == 0:
        if dy < 0: return DEC if dx < 0 else INC
        if dx < 0: return DEC
    elif q == 1:
        if dy >= 0: return DEC
        if dx < 0: return INC
    elif q == 2:
        if dy >= 0: return INC if dx < 0 else DEC
        if dx >= 0: return DEC
    else:
        if dy < 0: return DEC
        if dx >= 0: return INC
    s = 65535 if dy == 0 else abs(dx) * 256 // abs(dy); t = lambda i: T[i & 15]
    if q & 1: return (OK if t(d - 1) >= s else DEC) if s > t(d) else (OK if t(d + 1) < s else INC)
    return (INC if t(d + 1) < s else OK) if s > t(d) else DEC   # $71E2：読んだ値を d3 でなく a3 に入れるので、前の段と比べる所はいつも「合わない」
def proto(d, ox, oy, px, py):
    a = math.atan2(-(py - oy), px - ox); k = round(a * 16 / 2 / math.pi) + 4; e = (k - d) % 16
    return OK if e == 0 else INC if e < 8 else DEC
HD = lambda d: math.radians(d * 22.5 - 90)
if len(sys.argv) > 1:
    import ast; n = bad = 0
    for l in sys.stdin:
        if not l[0].isdigit(): continue
        a, h = l.split(' ', 1); h = ast.literal_eval(h); r = math.radians(int(a)); ox, oy = -round(90 * math.cos(r)), round(90 * math.sin(r)); d = h[0][0] if h else 0   # 出力は終わりの 4 回だけ
        for want in h[1:]:   # 真横・真上は割り算をせず前の値が残る所があり、モデルでは決まらない
            v = rom(d, ox, oy, 0, 0); d = (d + v) & 15; n += 1; x = want != (d, 1 if v == OK else 0); bad += x; x and print('  違い', a, want, (d, v))
    print('照らした数', n, '違い', bad); sys.exit()
for name, rule in (('原作', rom), ('試作の決まり', proto)):
    N = shots = near = 0; per = []
    for deg in range(0, 360, 3):
        r = math.radians(deg); x, y = -170 * math.cos(r), 170 * math.sin(r); d = round(deg / 22.5 + 4) % 16; k = 0
        for f in range(1, 901):
            if f % 16 == 0:
                v = rule(d, round(x), round(y), 0, 0); d = (d + v) & 15
                if v == OK and not f & 0x20 and abs(x) < 192 and abs(y) < 144:
                    k += 1; h = HD(d); m = abs(x * math.sin(h) + y * math.cos(h)); near += m < 14 and x * math.cos(h) - y * math.sin(h) < 0
            h = HD(d); x += math.cos(h); y -= math.sin(h)
        per.append(k); shots += k
    print(name, '120 通り・900 f：撃った', shots, '平均 %.1f' % (shots / 120), '自機から 14 px 以内を通る', near, '1 発も撃たない置き方', per.count(0))
# 動かない回る砲台（$65AA）：自機が 120 px 先の角度に居る時の、撃つか・撃つ向きのずれ（始めの向き 16 通りから 40 回まわした所）
for name, rule in (('原作', rom), ('試作の決まり', proto)):
    C = {'撃たない': 0, 'ずれ 12 度まで': 0, 'ずれ 12〜35 度': 0, 'もっと': 0}; n = 0
    for deg in range(0, 360):
        r = math.radians(deg + 0.5); x, y = -round(120 * math.cos(r)), round(120 * math.sin(r))
        for d in range(16):
            ok = 0
            for _ in range(40):
                v = rule(d, x, y, 0, 0); d = (d + v) & 15; ok = v == OK
            er = abs((d * 22.5 - 90 - deg - 0.5 + 180) % 360 - 180); C['撃たない' if not ok else 'ずれ 12 度まで' if er <= 12 else 'ずれ 12〜35 度' if er <= 35 else 'もっと'] += 1; n += 1
    print('動かない砲台', name, {k: '%.0f%%' % (100 * v / n) for k, v in C.items()})
