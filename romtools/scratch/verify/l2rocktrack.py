# レイノス2：任務 2 の落石の、毎 f の位置と速さを実機から書き出す（見直し 84。試作の tests/l2_rocks.js が同じ始めから比べる）
# 使い方：python3 romtools/scratch/verify/l2rocktrack.py f 数 くり返しの数 > /tmp/t.json（500 14 で 77 個）。岩ごとの [大きさ, 始めの横・縦・横の速さ・縦の速さ, 終わりの横, かかった f] だけを docs/handoff/measure/l2_rock_start_20261222.json に残した
#  2 回目からは、始めの f に、原作の出る時と同じ範囲の乱数の速さ（横 −(0〜63)/16、縦 (0〜127 − 56)/16）を岩に書きこむ（同じ所から違う速さで転がす）
#  位置は地図の px（画面の輪の座標から 1024 を引く。地面の高さが試作の地図と合うことで確かめた）。速さは px／f（縦は下が＋）
import sys, json, random; sys.path[:0] = ['romtools']
NF, NR = int(sys.argv[1]), int(sys.argv[2]); sys.argv = ['x', 'l2_run_m2_1500', '1']
import io, contextlib
with contextlib.redirect_stdout(io.StringIO()): exec(open('romtools/scratch/verify/l2rockbounce.py').read().split("H=[384")[0])
st0 = open('/home/claude/rom/saturn_save/l2_run_m2_1500.st', 'rb').read(); random.seed(84); out = []
for rep in range(NR):
    e.load(st0); e.run(1); tr = {}
    if rep:
        for k in range(20, 250):
            o = T + 120 * k
            if P32(o) == 0x060A9838 and P32(o + 4) == 0x060A9668: pk(o + 0x10, -random.randrange(64) & 65535); pk(o + 0x12, (random.randrange(128) - 56) & 65535)
    for f in range(NF):
        pk(0x060189A8, 3000); e.run(1); cx, cy = P32(0x060189FC), P32(0x06018A00)
        for k in range(20, 250):
            o = T + 120 * k
            if P32(o) != 0x060A9838 or P32(o + 4) != 0x060A9668: continue
            x, y = [(((S(e.peek16(o + a)) + c) & 0xffffffff) / 16) - 1024 for a, c in ((0x20, cx), (0x22, cy))]
            tr.setdefault(k, []).append([f, round(x, 2), round(y, 2), S(e.peek16(o + 0x10)) / 16, S(e.peek16(o + 0x12)) / 16, e.peek16(o - 20) & 7])
    for k, t in tr.items():   # 枠の使い回しと、地図の左の端（横 20）の先で切る
        a = [t[0]]; end = 0
        for q in t[1:]:
            if q[1] < 20: end = 1; break
            if q[0] != a[-1][0] + 1 or abs(q[1] - a[-1][1]) > 12 or q[5] != a[-1][5]: break
            a.append(q)
        if len(a) > 40: out.append({'rep': rep, 'k': k, 'sz': a[0][5], 'end': end, 't': [q[:5] for q in a]})
print(json.dumps(out))
