# レイノス2：飛ぶ物の縦の揺れ $06032CD4 の 1 f の値を、正弦の表 $06004644 から作る（検証 435 章）。
# 使い方：python3 romtools/scratch/verify/l2wob.py 主記憶の写し（1 MB）。呼ぶ所ごとの右へずらす回数 r1 と位相の足し方は逆アセンブルで見る。
import sys, struct
d = open(sys.argv[1], 'rb').read()
def sin(i):                       # $0600462A
    v = struct.unpack_from('>h', d, 0x4644 + (i & 127) * 2)[0]
    return -v if i & 128 else v
def wob(ph, n):                   # $06032CD4：位相の 1/4 で表を引き、n 回右へ（shlr）、下 1 バイトを符号つきに
    v = (sin(((ph & 0x3FF) >> 2)) & 0xFFFFFFFF) >> n & 0xFF
    return v - 256 if v & 0x80 else v
print('表の山', max(sin(i) for i in range(256)), '谷', min(sin(i) for i in range(256)))
for n in range(2, 8):
    for step in (8, 1):
        v = [wob(p, n) for p in range(0, 1024, step)]; y = lo = hi = 0
        for a in v: y += a; lo = min(lo, y); hi = max(hi, y)
        print('ずらす', n, '足す', step, '1 f の値（1/16 px）', max(v), min(v), '1 周', len(v), 'f の和 %.2f px' % (y / 16), '振れ %.1f〜%.1f px' % (lo / 16, hi / 16))
