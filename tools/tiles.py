"""地形のます（16 px）から、当たりの四角を作る道具。3 作品で共通（検証 316・317 章）。
作品ごとに違うのは「ますの値の読み方」だけ：ヴァルケン valken(値)、レイノス leynos(値)、レイノス2 leynos2(形の表, 当たりの値, 材質)。
どの読み方も（区間の並び, 種類）を返す。
  区間：(x0, x1, 左の上, 右の上, 左の下, 右の下)。ますの左上から px、y は下が正。その間がつまっている
  種類：0 つまった所、1 上からだけ乗れる足場（下＋ジャンプで降りられる）、2 上からだけ乗れる床（降りられない）
rects() がそれを四角 [x0, y0, x1, y1, 種類, 左の上, 右の上, 左の下, 右の下] にまとめる（後ろの 4 つは傾いた物だけ。下の面が平らなら左の下・右の下も無い）。読む側は src/sim.js の mapRect。"""
T = 16
FULL = ((0, T, 0, 0, T, T),)
SOLID, THIN, FLOOR = 0, 1, 2


def slope(run, half, flip, ceil):
    """坂の 1 ます。run：1 本の坂の長さ（ます。2＝ゆるい坂、1＝45 度、0.5＝急な坂）、half：前半 0・後半 1、flip：左右の裏返し、ceil：面より上がつまる（天井側）。
    ヴァルケン（$82:8665〜）もレイノス（$185E）も、面の深さは「右へ下がる直線」、裏返しは「15 −（裏返す前の深さ）」の同じ式"""
    k = 1 / run; a = T * half * (-1 if run < 1 else k); b = a + T * k   # ますの左の辺と右の辺での、面の深さ
    if flip: a, b = T - a, T - b
    cut = sorted({0, T} | {round((y - a) * T / (b - a)) for y in (0, T) if 0 < (y - a) / (b - a) < 1}); at = lambda x: a + (b - a) * x / T
    out = []
    for x0, x1 in zip(cut, cut[1:]):
        l, r = (int(min(T, max(0, at(x)))) for x in (x0, x1)); top, bot = ((0, 0), (l, r)) if ceil else ((l, r), (T, T))
        if top != bot: out.append((x0, x1, *top, *bot))
    return tuple(out)


def valken(v):
    """ヴァルケンの属性（検証 317.3。プ＋実）：0x80 が立っていなければ空き。下 4 ビット：2 足場、3・4 ゆるい坂の前半・後半、5 は 45 度、6・7 急な坂の前半・後半、8〜F つまった所（番号は、入ってきた物を押し出す面。88 は valken_map）。0x10 左右の裏返し、0x20 天井側。
    足場は、原作では下を押しても降りられない（実）。試作では下＋ジャンプで降りられる（K の決定）ので種類 1"""
    k = v & 15
    if v < 0x80 or k < 2: return (), SOLID
    if k == 2: return FULL, THIN
    if k >= 8: return FULL, SOLID
    run, half = {3: (2, 0), 4: (2, 1), 5: (1, 0), 6: (.5, 0), 7: (.5, 1)}[k]
    return slope(run, half, v & 16, v & 32), SOLID


def valken_map(A):
    """ヴァルケンの属性の地図 A の、rects() に渡す読み方。ますの値だけでは決まらない物が 1 つある：88 は「入ってきた物をいつも上へ押し出す」ますなので（検証 325.4。プ＋実）、下も上も空いていれば、下から抜けて上に立てる床になる。
    上がつまっている所では、押し出された先に体が入らずはさまるだけなので、つまった所のままにする【案】。98 は前の縦で上か下を選ぶので、床にはならない"""
    H = A.shape[0]; free = lambda c, r: 0 <= r < H and not valken(int(A[r, c]))[0]
    return lambda c, r: (FULL, FLOOR) if int(A[r, c]) & 0x9F == 0x88 and free(c, r - 1) and free(c, r + 1) else valken(int(A[r, c]))


def leynos(v):
    """レイノスの地形の種類（処理 $185E、解析 02 の 4 章）：下位 7 ビットが 0＝空き（0x80 は水）。ビット 1〜2 坂の形（0 平ら、2 ゆるい坂、4 は 45 度、6 急な坂）、ビット 0 坂の後半、ビット 3 左右の裏返し、ビット 4 天井側。
    種類 5 は実機で空きになっていたので空きとして扱う（解析 03 の 7 章）。抜けられる床は無い（検証 317.2）"""
    c = v & 0x7f; k = c & 6
    if c == 0 or c == 5: return (), SOLID
    return (slope({2: 2, 4: 1, 6: .5}[k], c & 1 if k != 4 else 0, c & 8, c & 16) if k else FULL), SOLID


def edges(v):
    """列ごとの縦の値（px）を、まっすぐな区間 [列の始め, 列の終わり, 左の辺の値, 右の辺の値] に分ける。段の長さがそろって 1〜2 px ずつ上がる列は 1 本の坂"""
    runs = []
    for x, y in enumerate(v):
        if runs and runs[-1][1] == y: runs[-1][2] += 1
        else: runs.append([x, y, 1])
    out = []; k = 0
    while k < len(runs):
        x, y, n = runs[k]; d = y - runs[k + 1][1] if k + 1 < len(runs) else 0; j = k
        if 1 <= d <= 2:
            while j + 1 < len(runs) and runs[j][2] == n and runs[j + 1][2] >= n and runs[j][1] - runs[j + 1][1] == d: j += 1
        if j == k: out.append([x, x + n, y, y]); k += 1; continue
        xe, ye, ne = runs[j]; out.append([x, xe + n, y + d, ye])
        if ne > n: runs[j] = [xe + n, ye, ne - n]; k = j
        else: k = j + 1
    return out


def leynos2(shapes, code, mat):
    """レイノス2 の当たりの値（解析 13・検証 316.2〜316.3）：下 5 ビットが形の表 shapes の番号、0x20 左右・0x40 上下の裏返し、0x80 空き。材質 5 は下から抜けられる床（下を押しても降りられない。実）"""
    c = shapes[code & 0x1F]; xs = [x for x in range(T) if c[x]]
    if code & 0x80 or not xs: return (), SOLID
    x0 = xs[0]; assert len(xs) == xs[-1] - x0 + 1 and all(c[x][1] == T for x in xs)   # 表の形は、どれも下の辺まで続く
    out = [(x0 + a, x0 + b, l, r, T, T) for a, b, l, r in edges([c[x][0] for x in xs])]
    if code & 0x20: out = [(T - b, T - a, r, l, q, p) for a, b, l, r, p, q in out][::-1]
    if code & 0x40: out = [(a, b, T - p, T - q, T - l, T - r) for a, b, l, r, p, q in out]
    return tuple(out), FLOOR if mat == 5 else SOLID


def leynos2_at(x, y, base, w, h):
    """レイノス2：自機の座標 (x, y) が、大きさ w×h の地図のどこか（px。地図は端でくり返す）。base は面・区域ごとの基点（map_base.json。romtools/leynos2_mapbase.py。検証 318.1）。絵も当たりもこの式で引く"""
    return (x + 1024 - base[0]) % w, (y + 1024 - base[1]) % h


def spots(on):
    """点の絵 on（真の点）を [左, 上, 幅, 高さ] の並びに。横につながる点を 1 つにし、すぐ下の行の同じ幅とつなぐ"""
    import numpy as np
    out = []; up = {}; d = np.diff(np.pad(on.astype(np.int8), ((0, 0), (1, 1))), axis=1); (ya, a), (_, b) = np.nonzero(d == 1), np.nonzero(d == -1)
    for y, x, x1 in zip(ya.tolist(), a.tolist(), b.tolist()):
        q = up.get((x, x1))
        if q and q[1] + q[3] == y: q[3] += 1
        else: q = up[(x, x1)] = [x, y, x1 - x, 1]; out.append(q)
    return out


def rects(rows, cols, at, dy=0):
    """行 rows・列 cols のますの地図を四角にまとめる。at(列, 行) → （区間, 種類）。平らな物は横につなぎ、上の行と同じ幅でくっつく物は縦につなぐ。dy：全体を下げる px"""
    out = []; runs = {}
    for ry in range(rows):
        y = ry * T + dy; flat = []
        for cx in range(cols):
            x = cx * T; seg, f = at(cx, ry)
            for a, b, tl, tr, bl, br in seg:
                if tl != tr or bl != br:
                    assert f == SOLID
                    out.append([x + a, y + min(tl, tr), x + b, y + max(bl, br), f, y + tl, y + tr] + ([y + bl, y + br] if bl != br else [])); continue
                v = (y + tl, y + bl, f)
                if flat and flat[-1][1] == x + a and flat[-1][2] == v: flat[-1][1] = x + b
                else: flat.append([x + a, x + b, v])
        nxt = {}
        for x, x1, (y0, y1, f) in flat:
            q = runs.pop((x, x1, y0, f), None)
            if q: q[3] = y1
            else: q = [x, y0, x1, y1, f]; out.append(q)
            nxt[(x, x1, y1, f)] = q
        runs = nxt
    return out
