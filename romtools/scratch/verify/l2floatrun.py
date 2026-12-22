"""検証 325：浮く道具 $06032D5C を使う物を実機で見る（実）。状態を進め、段（r10＋36）が渡した番地の物の速さの動きを、段に入ってから出るまで書く。
  python3 l2floatrun.py 状態 f数 段の番地（16進）…"""
import sys, os
from collections import Counter
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..'))
from saturn_emu import Sat
e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/' + sys.argv[1], 'rb').read()); e.run(1); OT = 0x06018824
L = lambda a: (e.peek16(a) << 16) | e.peek16(a + 2)
s16 = lambda v: v - 65536 if v >= 32768 else v
S = {int(a, 16) for a in sys.argv[3:]}; on = {}; pv = {}; seen = Counter()
for f in range(int(sys.argv[2])):
    e.poke8(OT + 360 + 0x1C, 2); e.poke8(OT + 360 + 0x1D, 188); e.step(['A'] if f % 40 < 3 else [])
    for n in range(4, 113):
        b = OT + 120 * n; s = L(b); v = (s16(e.peek16(b + 16)), s16(e.peek16(b + 18)))
        if s in S:
            q = on.setdefault(n, {'f': f, 'h': L(b + 4), 'd': Counter(), 'v': [v]})
            if n in pv: q['d'][(v[0] - pv[n][0], v[1] - pv[n][1])] += 1
            q['v'].append(v)
        elif n in on:
            q = on.pop(n); print('枠', n, '処理 %08X' % q['h'], 'f', q['f'], '長さ', f - q['f'], '速さの変わり', q['d'].most_common(4), 'いちばん速い横', max(abs(a) for a, _ in q['v']), '上', min(c for _, c in q['v'])); seen[q['h']] += 1
        pv[n] = v
for n, q in on.items(): print('続いている 枠', n, '処理 %08X' % q['h'], q['f'], q['d'].most_common(4), min(c for _, c in q['v']))
print('回数', {'%08X' % k: v for k, v in seen.items()})
