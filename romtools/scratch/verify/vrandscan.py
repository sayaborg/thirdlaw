"""検証 351：ヴァルケンで乱数（$19E2 ← 2×$19E2 ＋ $19E0）を引く所を全部拾い、そのあとの命令を並べる。 python3 vrandscan.py [命令の数]"""
import re, sys, subprocess
from concurrent.futures import ThreadPoolExecutor
r = open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc', 'rb').read(); N = int(sys.argv[1]) if len(sys.argv) > 1 else 10
S = [m.start() for m in re.finditer(rb'\x8d\xe2\x19', r)]
def f(o):
    b, a = o >> 15 | 0x80, (o & 0x7fff) | 0x8000; t = subprocess.run(['python3', 'romtools/dis65816.py', '%02X' % b, '%04X' % a, str(N + 1), 'go'], capture_output=True, text=True).stdout.split('\n')
    return '%02X:%04X' % (b, a), [re.sub(r'\s+', ' ', re.sub(r'^\S+\s+((?:[0-9A-Fa-f]{2}\s)+)?\s*', '', l)).strip() for l in t if l.strip()][1:N + 1]
with ThreadPoolExecutor(4) as p: R = list(p.map(f, S))
print('引く所', len(R)); [print(a, '‖', ' | '.join(l)) for a, l in R]
