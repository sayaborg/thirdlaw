"""検証 297：自機の耐久の自然な戻り（$06027492〜$06027500）。自機の物（3 番）の耐久を書きかえ、300 f で戻った量を数える。
  python3 romtools/scratch/verify/l2regen.py
決まり（プ）：力 gbr＋160 が 0 でなければ、段 q＝耐久×8／満タン（切り捨て。7 まで）に応じた割合／256 ずつ貯め、1 をこえた f に耐久 ＋1。"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import l2energy as E
e = E.e; W = E.W; H = W.OT + 360 + 0x1C
print('表 $06025535', [e.peek8(0x06025535 + i) for i in range(32)])
for hp in (650, 480, 300, 150, 40) if len(sys.argv) < 2 else ():
    W.load('l2_m1_play.st'); e.run(2); e.poke8(H, hp >> 8); e.poke8(H + 1, hp & 255); e.run(2)
    p0 = p = E.g(164); f1 = []; e0 = E.g(160)
    for f in range(300):
        e.step([]); q = W.s16(e.peek16(H))
        if q != p: f1.append((f, q - p)); p = q
    q8 = p0*8//700; r = e.peek8(0x06025535 + 22 - 2*q8)
    print('耐久 %d（段 %d）→ 300 f 後 %d（gbr %d）、力 %d→%d、プの見込み ＋%.0f、はじめの増え %s' % (p0, q8, p, E.g(164), e0, E.g(160), 300*r/256, f1[:5]))
print('— 撃たれたあと（任務 4、敵のいる所）：減った f から、次に増えるまで')
W.load('l2_run_m4_12000.st'); e.run(2); p = W.s16(e.peek16(H)); last = None; out = []
for f in range(900):
    e.step(['LEFT'] if f % 200 < 60 else []); q = W.s16(e.peek16(H))
    if q < p: last = (f, p - q)
    elif q > p and last: out.append((last[1], f - last[0])); last = None
    p = q
print('（最後の傷, 増えるまでの f）', out)
