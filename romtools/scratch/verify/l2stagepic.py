# レイノス2：人型の足の段と絵の台本をこちらで書き、横・縦の速さごとに出る胴と脚の絵を読む（検証 490 章。l2hoverpic.py を、どの機体・どの段でも使える形にした物）
# 使い方：python3 l2stagepic.py 状態 物の番号 段 台本 胴の絵,… 縦の速さ [進める f] 例：l2_d5go 112 60A80BC 60A85AA 398C0,39DC0 0
# 毎 f、横の速さは V=値,… で変えられる。位置を始めの所（AT=x,y があれば自機からその px）へ戻し、数え（r10＋16）200 と速さ（px/f。右・下が＋）を書き、14 f 後に読む。向きは「印 ＋0x0E のビット 0」が 1 で左。胴から 45 px より近い、回っていない絵（$20000〜$6FFFF）を並べる
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
from saturn_emu import Sat
from leynos2_vdp1 import parse, cmds
st, n, stage, script, body, vy = sys.argv[1], int(sys.argv[2]), int(sys.argv[3], 16), int(sys.argv[4], 16), {int(c, 16) for c in sys.argv[5].split(',')}, float(sys.argv[6]); adv = int(sys.argv[7]) if len(sys.argv) > 7 else 0
O = 0x06018824 + 120 * n; e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/%s.st' % st, 'rb').read())
def w16(a, v): v &= 65535; e.poke8(a, v >> 8); e.poke8(a + 1, v & 255)
def w32(a, v): w16(a, v >> 16); w16(a + 2, v)
def hold(): e.poke8(0x060189A8, 2); e.poke8(0x060189A9, 0xBC)
mid = lambda q: (sum(p[0] for p in q['xy']) / len(q['xy']), sum(p[1] for p in q['xy']) / len(q['xy']))
for f in range(adv): hold(); e.step([])
P = e.peek16(O + 0x20), e.peek16(O + 0x22); P = tuple(0x4000 + 16 * int(v) for v in os.environ['AT'].split(',')) if 'AT' in os.environ else P; w32(O, stage); w32(O + 40, script); e.poke8(O + 15, 0); s0 = e.save()
print('# ' + ' '.join(sys.argv[1:]), {k: os.environ[k] for k in ('AT', 'V') if k in os.environ}); print(st, '物', n, '段 %X 台本 %X' % (stage, script), '自機から', (P[0] - 0x4000) / 16, (P[1] - 0x4000) / 16, '縦', vy)
B0 = []   # 胴の絵がどれでもない時は、前に見えた胴の所のまわりを並べる
for v in map(float, os.environ.get('V', '0,.7,1.4,1.7,3,-.7,-1.4,-1.7,-3').split(',')):
    e.load(s0)
    for f in range(14):
        hold(); w16(O - 36 + 16, 200); w16(O + 0x20, P[0]); w16(O + 0x22, P[1]); w16(O + 0x10, int(v * 16)); w16(O + 0x12, int(vy * 16)); e.step([])
    A = [q for q in cmds(parse(e.save())[0]) if q.get('xy')]; B = [mid(q) for q in A if q['src'] in body] or B0; B0 = B
    c = [q for q in A if 0x20000 <= q['src'] < 0x70000 and q['src'] not in body and len({p[0] for p in q['xy']}) == 2 and any(abs(mid(q)[0] - b[0]) < 45 and abs(mid(q)[1] - b[1]) < 45 for b in B)]
    print('横 %+.2f' % v, '（読んだ時 %+.2f）' % ((e.peek16(O + 0x10) + 32768 & 65535) / 16 - 2048), '左向き' if e.peek8(O + 0x0E) & 1 else '右向き', '段 %04X' % e.peek16(O + 2), '胴', ','.join(sorted({'%X' % q['src'] for q in A if q['src'] in body})) or '無し',
          'ほか', ' '.join('%X@%d,%d' % (q['src'], mid(q)[0] - B[0][0], mid(q)[1] - B[0][1]) for q in c), flush=True)
