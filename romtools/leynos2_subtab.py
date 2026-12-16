"""レイノス2：副種類（置き場の添え値）で引く種類ごとの表を主記憶から取り出す（検証 49 章。プ＋実）。
python3 romtools/leynos2_subtab.py <状態ファイル（.st.gz）> <出力の json>
今は任務 6 の 68 機の敵 $060A66C4 の表 $0603A2D0（1 行 32 バイト、副種類 0〜4）：行の +4 が逃げた時の DP、+6 が耐久力、+14 が装甲の番号。"""
import sys, gzip, json, struct, os
sys.path.insert(0, os.path.dirname(__file__))
from saturn_emu import Sat
TABS = {'60A66C4': (0x0603A2D0, 5)}
e = Sat(); e.run(2); e.load(gzip.open(sys.argv[1]).read()); e.run(1)
out = {}
for h, (a, n) in TABS.items():
    rows = []
    for k in range(n):
        w = lambda o: struct.unpack('>h', bytes([e.peek8(a + 32 * k + o), e.peek8(a + 32 * k + o + 1)]))[0]
        rows.append([w(4), w(6), w(14)])
    out[h] = {'tab': '%08X' % a, 'cols': ['dp', 'hp', 'arm'], 'rows': rows}
json.dump(out, open(sys.argv[2], 'w'))
print(out)
