# 試作の行に書いた数が、同じ行に書いた番地の近くの ROM・主記憶にあるかを調べ、無い数だけを並べる（検証 514 章。向き C の下ごしらえ）
# 使い方：python3 romtools/scratch/verify/srcclaims.py ファイル.js v|l|l2 [探す長さ 0x140]
#  数は 8 以上か小数だけ（小さい数はどこにでもあるので見ない）。形は 1・2・4 バイト、倍率 1・16・256・65536、符号の逆、±1
#  無い＝間違いではない（足し合わせた値、実測の値、試作の決まり、px → m の値も出る）。人が読む行を絞るための表
import sys, re, struct
sys.path[:0] = ['romtools']
import emu
f, G = sys.argv[1:3]; SPAN = int((sys.argv + ['0x140'])[3], 0)
if G == 'l2': MEM = [open('/tmp/l2wram%d.bin' % m, 'rb').read() for m in range(1, 8)]
else: MEM = [open(emu.ROM[G], 'rb').read()]
en = '<' if G == 'v' else '>'
ADR = {'v': r'\$([89][0-9A-F]):([0-9A-F]{4})((?:・[0-9A-F]{4}\b)*)', 'l': r'\$([0-9A-F]{4,5})\b', 'l2': r'\$(060[0-9A-F]{5})'}[G]
def addrs(t):
    for m in re.finditer(ADR, t):
        if G == 'v':
            for a in [m[2]] + re.findall('[0-9A-F]{4}', m[3] or ''):
                if int(a, 16) >= 0x8000: yield (int(m[1], 16) & 0x7F) << 15 | int(a, 16) & 0x7FFF
        else: yield int(m[1], 16) - (0x6000000 if G == 'l2' else 0)
def near(x, win):
    for k in (1, 16, 256, 4096, 65536):
        for d in (0, 1, -1) if k == 1 else (0,):
            for s in (1, -1):
                v = (x + d) * k * s
                if abs(v - round(v)) > .02 * (k > 1): continue
                v = round(v)
                if -128 <= v < 256 and bytes([v & 255]) in win: return True
                if -32768 <= v < 65536 and struct.pack(en + 'H', v & 65535) in win: return True
                if k == 65536 and struct.pack(en + 'I', v & 0xFFFFFFFF) in win: return True
                if k == 65536 and G == 'v' and v & 65535 and struct.pack('<H', v & 65535) in win: return True
    return False
tot = hit = 0
for i, l in enumerate(open('src/' + f), 1):
    A = sorted(set(a for a in addrs(l) if a < len(MEM[0])))
    if not A: continue
    wins = [b''.join(m[max(0, a - 0x10):a + SPAN] for a in A) for m in MEM]
    t = re.sub(ADR, ' ', l); t = re.sub(r'(検証|解析|試作|設計の見直し|PLAN|HANDOFF)[ 0-9.・、〜]*[0-9]', ' ', t); t = re.sub(r'202\d-\d\d-\d\d', ' ', t); t = re.sub(r"'[^']*'", ' ', t); t = re.sub(r'\b\d+ 章', ' ', t)
    bad = []
    for m in re.finditer(r'(?<![\w.$])(0x[0-9A-Fa-f]+|\d+(?:\.\d+)?)(?:\s*/\s*(16|256|65536|0x100|0x10000)\b)?(?![\w.])', t):
        x = float(int(m[1], 16)) if m[1].startswith('0x') else float(m[1])
        if m[2]: x /= int(m[2], 0)
        if x == int(x) and x < 8: continue
        tot += 1
        if any(near(x, w) for w in wins): hit += 1
        elif m[0] not in bad: bad.append(m[0].replace(' ', ''))
    if bad: print('%s:%d 無い %s ｜ %s' % (f, i, ' '.join(bad), l.strip()[:70]))
print('#', f, '数', tot, 'あり', hit)
