# レイノス（MD）：面ごとの「位置で置く物」の一覧（$A48 が読む。8 バイト＝横、縦、出す処理の番地。語の上位が $F で終わり）を取り出す。
# 出力：assets/original/romdata/leynos/placed.json（原作のデータなので、ここだけ）。
import struct, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import leynos_spawners as SP
R = SP.R; W = lambda a: struct.unpack('>H', R[a:a + 2])[0]; L = lambda a: struct.unpack('>I', R[a:a + 4])[0]
LISTS = {'4b': 0xBF2, '4c': 0xC1A, '6b': 0xF9A, '6c': 0x15D2, '7a': 0xDFA, '8a': 0x1012, '8b': 0x10FA, '8c': 0x118A}
if __name__ == '__main__':
    out = {}
    for k, a in LISTS.items():
        e = []
        while W(a) & 0xF000 != 0xF000: e.append([W(a), W(a + 2), '%X' % L(a + 4)]); a += 8
        out[k] = e; print(k, len(e))
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    json.dump(out, open(os.path.join(root, 'assets/original/romdata/leynos/placed.json'), 'w'))
