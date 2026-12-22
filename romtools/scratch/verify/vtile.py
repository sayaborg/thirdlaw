# ヴァルケン：地形のますの形を、プログラム（$82:8665〜、飛び先の表 $82:8602）の読みどおりに作り、試作の変換 rects_of と px で比べる（検証 317 章）
# 属性の下 4 ビット：0・1＝空、2＝上からだけ乗れる足場（$82:8787）、3・4＝ゆるい坂の前半・後半、5＝45 度、6・7＝急な坂の前半・後半、8〜F＝つまったます。
# 0x10＝左右の裏返し、0x20＝天井側（面より上がつまる）。0x80 が立っていなければ空（$82:867C）
# 使い方：python3 romtools/scratch/verify/vtile.py
import numpy as np, re, glob, collections
def surf(v):   # 列ごとの面の深さ（ますの上から px）。None＝空、'one'＝足場、'full'
    k = v & 15
    if v < 0x80 or k < 2: return None
    if k == 2: return 'one'
    if k >= 8: return 'full'
    y = [x // 2 + 8 * (k - 3) if k < 5 else x if k == 5 else 2 * x - 16 * (k - 6) for x in range(16)]
    return [15 - a for a in y] if v & 16 else y
def mask(v):
    s = surf(v); m = np.zeros((16, 16), bool)
    if s is None or s == 'one': return m
    if s == 'full': return ~m
    for x in range(16):
        for y in range(16): m[y, x] = y <= s[x] if v & 32 else y >= s[x]
    return m
if __name__ == '__main__':
    src = open('tools/make_stage3.py', encoding='utf-8').read(); ns = {'np': np}
    exec(re.search(r'^def rects_of\(A\):.*?^    return sorted\(rects\) \+ slopes\n', src, re.S | re.M).group(0), ns)
    def proto(v):
        m = np.zeros((16, 16), bool)
        for q in ns['rects_of'](np.array([[v]])):
            for x in range(16):
                t = q[1] if len(q) < 7 else q[5] + (q[6] - q[5]) * (x + .5) / 16 - .5
                m[[y for y in range(16) if y >= t], x] = True
        return m
    vs = [v for v in range(0x80, 0xC0)]; d = {v: (int((proto(v) & ~mask(v)).sum()), int((mask(v) & ~proto(v)).sum())) for v in vs}
    print('種類：（試作だけがつまる px², 原作だけがつまる px²）', {'%02X' % v: d[v] for v in vs if max(d[v]) > 8})
    for p in sorted(glob.glob('assets/original/romdata/scenes/*attr*.npy')):
        a = np.load(p); c = collections.Counter(a.ravel().tolist()); n = p[-11:-9]
        one = c[0x82]; more = sum(q for v, q in c.items() if v in d and surf(v) not in ('one', None) and d[v][0] > 8); less = sum(q for v, q in c.items() if v in d and d[v][1] > 8)
        if one or more or less: print('場面', int(n, 16), '足場 82', one, '試作が多くつまる坂', more, '試作に無い天井の坂', less)
