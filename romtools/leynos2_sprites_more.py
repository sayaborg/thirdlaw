"""レイノス2：足りない絵を取りに行く（leynos2_sprites.py がためたもの /tmp/l2spr_acc.pkl に足す）。
  python3 romtools/leynos2_sprites_more.py duel            任務 3 の試合を 1 回戦ずつ進め、相手の絵を回ごとに集める
  python3 romtools/leynos2_sprites_more.py boss <任務> <始めの番地(16 進)> <状態ファイル>   その任務を進め、番地が近い物体（最後の敵）が近くに来たら集める
進め方：自機の耐久力を戻す。じゃまな敵は耐久力を 0 に書いて倒す（集めたい相手は倒さない）。"""
import sys, os, pickle, struct
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from saturn_emu import Sat
import leynos2_sprites as S
D = '/home/claude/rom/saturn_save/'; acc = S.Acc(); acc.cnt, acc.votes, acc.keep = pickle.load(open('/tmp/l2spr_acc.pkl', 'rb'))
e = Sat(); e.run(2)
def objs():
    out = []
    for n in range(81, 113):
        a = 0x06018824 + n * 120
        if e.peek16(a + 4) == 0x060A: out.append((n, (e.peek16(a + 4) << 16) | e.peek16(a + 6), e.peek16(a + 0x1C), (e.peek16(a + 0x20) - 0x4000) / 16, (e.peek16(a + 0x22) - 0x4000) / 16))
    return out
def hp(): e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC)
def kill(n): a = 0x06018824 + n * 120; e.poke8(a + 0x1C, 0); e.poke8(a + 0x1D, 0)
if sys.argv[1] == 'duel':
    e.load(open(D + 'l2_run_m3_3000.st', 'rb').read()); e.run(1); rnd = 0; t = 0
    while rnd < 5 and t < 40000:
        o = [x for x in objs() if x[2] > 500]
        if not o: hp(); e.step(['B'] if t % 8 < 4 else []); t += 1; continue
        n0, h0, hp0 = o[0][0], o[0][1], o[0][2]; print('回', rnd + 1, '物体', n0, '処理 %08X' % h0, '耐久力', hp0, 't', t, flush=True)
        for k in range(600):
            hp(); keys = ['LEFT'] if (k // 100) % 2 else ['RIGHT']; e.step(keys); t += 1
            if k % 12 == 11: acc.add(3, e.save(), 'duel%d+%d' % (rnd + 1, k), rnd)
        open(D + 'l2_duel_m3_r%d.st' % (rnd + 1), 'wb').write(e.save())
        for k in range(3000):
            if k % 4 == 0 and any(x[0] == n0 and x[2] > 0 for x in objs()): kill(n0)
            hp(); e.step(['B'] if k % 8 < 4 else []); t += 1
            if not any(x[2] > 500 for x in objs()) and k > 200: break
        rnd += 1
else:
    m = int(sys.argv[2]); a0 = int(sys.argv[3], 16); e.load(open(D + sys.argv[4], 'rb').read()); e.run(1); got = 0; jump = 0; lastx = 0; stuck = 0
    for t in range(int(sys.argv[5]) if len(sys.argv) > 5 else 15000):
        hp(); o = objs(); boss = [x for x in o if 0 <= x[1] - a0 < 0x400 and x[2] > 0]
        near = [x for x in boss if abs(x[3]) < 230 and abs(x[4]) < 160]
        if t % 4 == 0:
            for x in o:
                if x not in boss and 0 < x[2] < 20000: kill(x[0])
        keys = [] if near else ['RIGHT']
        if t % 8 < 4: keys.append('B')
        if jump > 0:
            jump -= 1
            if jump > 62 or (jump < 56 and jump % 20 > 3): keys.append('A')
        e.step(keys)
        if t % 30 == 0:
            x = ((e.peek16(0x060189FC) << 16) | e.peek16(0x060189FE)) // 16
            stuck = stuck + 1 if abs(x - lastx) < 8 else 0; lastx = x
            if stuck >= 3 and jump == 0 and not near: jump = 90
            if t % 1500 == 0: print('t', t, 'x', x, '最後の敵', [(n, '%08X' % h, p, int(rx), int(ry)) for n, h, p, rx, ry in boss], flush=True)
        if near and t % 10 == 0:
            acc.add(m, e.save(), 'boss+%d' % t); got += 1
            if got == 1: open(D + 'l2_boss_m%d.st' % m, 'wb').write(e.save()); print('最後の敵が近くに来た t', t, near[0], flush=True)
            if got >= 60: break
    print('集めたコマ', got)
pickle.dump((acc.cnt, acc.votes, acc.keep), open('/tmp/l2spr_acc.pkl', 'wb'))
