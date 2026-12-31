"""ガンハザード：面 4-3 の甲板の艦橋（D329）の撃ち方。自機を決まった所に留めて、弾の出た f・拍・場所と、同時に出ている弾の数の最大を出す
  ghtower.py 状態 横 縦 [f]   状態は、艦橋の前に来た時の物（段 6）"""
import sys
from ghplay import SUIT, Play, two, u

SHOT, SLOTS = 0xE3B0, range(0xBC0, 0xE00, 0x30)   # 艦橋の弾の係、敵の弾の枠
x, y, n = int(sys.argv[2]), int(sys.argv[3]), int((sys.argv[4:] or [600])[0]); p = Play(sys.argv[1], 'ghtower'); was = {}; out = []; most = 0; used = set()
for f in range(n):
    w = p.w(); p.guard(); p.put(SUIT + 0x16, x - u(w, 0x89) & 0xFFFF); p.put(SUIT + 0x1A, y - u(w, 0x8B) & 0xFFFF); [p.put(SUIT + o, 0) for o in (0xC, 0xE, 0x10, 0x12)]
    p.step([]); p.talk(); w = p.w(); live = [a for a in SLOTS if u(w, a)]; most = max(most, len(live)); used |= set(live)
    for a in SLOTS:
        at = (u(w, a), two(w, a + 0x16), two(w, a + 0x1A)); q = was.get(a); was[a] = at
        if at[0] == SHOT and (not q or q[0] != SHOT or abs(at[1] - q[1]) + abs(at[2] - q[2]) > 14): out.append((f, u(w, 0x1BA7) & 255, at[1] + u(w, 0x89), at[2] + u(w, 0x8B)))
print('同時の最大', most, '使った枠', ['%X' % a for a in sorted(used)], '弾', len(out)); print(*out[:40])
