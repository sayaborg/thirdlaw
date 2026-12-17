"""検証 140：任務 2 の味方 R26 と任務 6 の味方 R32 の処理を、段ごとに命令を並べて比べる（プ）。
  python3 l2_allydiff.py 主記憶の写し(任務 2) 主記憶の写し(任務 6)
  写しは 0x06000000 から（/tmp/dump.py の形）。違う命令の行だけ出す。番地の値（0x060Axxxx）は同じ段どうしの対応に置き換えて比べる。"""
import sys, os, re, subprocess
HERE = os.path.dirname(os.path.abspath(__file__)); DIS = os.path.join(HERE, '..', '..', 'sh2dis.py')
# 段の対応（R26, R32, 名前）。R32 の番地は 43・44・50 章
PAIRS = [('060A9F88', '060AC658', '毎 f'), ('060AA060', '060AC770', '銃：探す'), ('060AA1F8', '060AC89C', '選ぶ'), ('060AA810', '060AC970', '立つ'),
         ('060AA870', '060AC9D0', '歩く'), ('060AA9E4', '060ACB44', '向きを返す'), ('060AAA00', '060ACB60', '跳ぶ'), ('060AAB84', '060ACDEC', '速く')]
def dis(fn, a, n=90):
    out = subprocess.run([sys.executable, DIS, fn, '06000000', a, str(n)], capture_output=True, text=True).stdout.splitlines()
    rows = []
    for l in out:
        p = l.split(None, 1)
        if len(p) < 2: continue
        rows.append((p[0], p[1]))
        if p[1].startswith('rts') or p[1].startswith('jmp @r12'): rows.append(('', '')); break
    return rows
norm = lambda s: re.sub(r'0x60a[0-9a-f]{4}', 'ADDR', re.sub(r'=0x060A[0-9A-F]{4}', '=CODE', s))
for a, b, name in PAIRS:
    A, B = dis(sys.argv[1], a), dis(sys.argv[2], b)
    print('==', name, a, b, '命令', len(A), len(B))
    for (x, s), (y, t) in zip(A, B):
        if norm(s) != norm(t): print('  ', x, s.ljust(40), '|', y, t)
