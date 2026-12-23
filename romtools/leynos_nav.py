# レイノス（MD）：地図の当たり（assets/original/leynosdata.js の rects。make_leynos.py が 16 px 下げてあるので戻す）から、
# 自機の中心が通れる道を 8 px のますで探し、目ざす点の並び（bot_path に渡す形）を返す。無重力の場面向け（重力のある場面は跳ぶ高さを見ないので使えない）。
import json, subprocess, os, collections
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OFF = 16
def rects(scene):
    js = 'const L=require(%r).LEYNOS; const d=L[%r]; console.log(JSON.stringify([d.rects, Object.values(d.pats||{}).filter(q=>q.cut).flatMap(q=>q.cut)]))' % (os.path.join(ROOT, 'assets/original/leynosdata.js'), scene)
    return json.loads(subprocess.check_output(['node', '-e', js]))
def route(scene, a, b, margin=(10, 14), cell=8):
    R, CUT = rects(scene)   # CUT：壊すと空く所（地図の書きかえ $9A6 の切るます。撃って開ける前提で通れるとみなす）
    inside = lambda r: all(any(c[0] <= x < c[2] and c[1] <= y < c[3] for c in CUT) for x in range(r[0], r[2], 16) for y in range(r[1], r[3], 16))
    R = [r for r in R if not inside(r)]
    W = max(r[2] for r in R) + 64; H = max(r[3] for r in R) + 64
    nx, ny = W // cell + 1, H // cell + 1
    def free(cx, cy):
        x, y = cx * cell, cy * cell
        if any(c[0] <= x < c[2] and c[1] - OFF - 8 <= y < c[3] - OFF + 8 for c in CUT): return True
        for r in R:
            if r[0] - margin[0] < x < r[2] + margin[0] and r[1] - OFF - margin[1] < y < r[3] - OFF + margin[1]: return False
        return 0 <= x < W and 0 <= y < H
    def near(pt):   # いちばん近い通れるます
        c0 = (pt[0] // cell, pt[1] // cell)
        for rr in range(0, 12):
            for dx in range(-rr, rr + 1):
                for dy in range(-rr, rr + 1):
                    if max(abs(dx), abs(dy)) == rr and free(c0[0] + dx, c0[1] + dy): return (c0[0] + dx, c0[1] + dy)
        return c0
    s = near(a); g = near(b)
    prev = {s: None}; q = collections.deque([s]); F = {}
    while q:
        c = q.popleft()
        if c == g: break
        for d in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            n = (c[0] + d[0], c[1] + d[1])
            if n in prev: continue
            if n not in F: F[n] = free(*n)
            if F[n]: prev[n] = c; q.append(n)
    if g not in prev: return None
    p = []; c = g
    while c: p.append((c[0] * cell, c[1] * cell)); c = prev[c]
    p.reverse()
    out = [p[0]]   # 向きが変わる所だけ残す
    for i in range(1, len(p) - 1):
        if (p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) != (p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]): out.append(p[i])
    out.append(p[-1]); return out
if __name__ == '__main__':
    import sys
    print(route(sys.argv[1], tuple(map(int, sys.argv[2].split(','))), tuple(map(int, sys.argv[3].split(',')))))
