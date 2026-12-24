# 3 作品の実機：決まった入力で面を動かし、600 f ごとに「画面に居る敵の数・敵の弾の数（平均）・受けた傷・画面の送り」を数える（検証 599 章）。
# 試作の側は sameplay_proto.js（同じ入力・同じ欄）。耐久は毎 f 戻す（傷は、戻す前の減りの合計）。会話で止まっている f は数えない（レイノス2）。
# 使い方：python3 sameplay.py v|l|l2 状態ファイル still|run|path [数える f 2400]
# 環境変数 SRC=19CC：ヴァルケンの画面の左上を $19CC・$19CE で読む（$01BC・$01BE が 512・1024 px で折り返す場面 7・10・11・14・16）
# path：撃たずに右と跳びだけ。自機の通った所（地図の px）を /tmp/path_<状態>.json に書く。試作はその道に自機を置いて比べる（歩きや跳びの違いを除くため）
import os, sys, struct, warnings; warnings.filterwarnings('ignore'); sys.path.insert(0, 'romtools')
g, st, how = sys.argv[1:4]; N = int(sys.argv[4]) if len(sys.argv) > 4 else 2400
talk = [0]   # 会話で止まっている印
KEY = {'v': ('Y', 'B'), 'l': ('A', 'B'), 'l2': ('B', 'A')}[g]   # 撃つ・跳ぶ
def keys(f): return (['A'] if T % 16 < 4 else []) if talk[0] and g != 'l' else [] if how == 'still' else ['RIGHT'] + ([KEY[0]] if how == 'run' else []) + ([KEY[1]] if f % 90 < 20 else [])
s16 = lambda v: v - 65536 if v > 32767 else v
if g == 'l2':
    from saturn_emu import Sat
    e = Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/' + st, 'rb').read()); e.run(1); OT = 0x06018824; HP = 700
    def mem():
        b = bytearray(e.ram()[0x100000:0x140000]); b[0::2], b[1::2] = b[1::2], b[0::2]; return bytes(b)
    W = lambda m, a: struct.unpack_from('>H', m, a - 0x06000000)[0]; L = lambda m, a: struct.unpack_from('>I', m, a - 0x06000000)[0]
    def setHp(): e.poke8(0x060189A8, HP >> 8); e.poke8(0x060189A9, HP & 255)
    def read():
        m = mem(); px, py = L(m, 0x060189FC) / 16, W(m, 0x06018A02) / 16; foes = 0; near = lambda a, b, r: abs((a / 16 - b + 2048) % 4096 - 2048) < r
        for n in range(19, 113):   # 物体 9〜18 は味方
            a = OT + 120 * n; h = L(m, a + 4)
            if 0x060A0000 <= h < 0x060B0000 and 0 < s16(W(m, a + 0x1C)) and near(W(m, a + 0x20), px, 200) and near(W(m, a + 0x22), py, 150): foes += 1
        sh = sum(1 for n in range(128, 160) if L(m, OT + 120 * n + 4)); k = W(m, 0x06018A58); talk[0] = k >> 8 and k & 1   # 世界が止まる条件（検証 336.2）
        return foes, sh, s16(W(m, 0x060189A8)), px, L(m, OT + 360 + 4), px, py
else:
    from emu import Emu
    e = Emu(g); e.load(open('assets/original/romdata/states/' + ('leynos/' if g == 'l' else '') + st, 'rb').read()); e.data.update_ram()
    if g == 'v':
        HP = 256; SRC = int(os.environ.get('SRC', '1BC'), 16); CL = [None, 0, False]   # 前の f の時計・始めの時計・傷を受けて無敵がまだ始まっていない印
        def setHp():   # 傷のあとの無敵 $196A が始まってから（$14FE が追いついてから）戻す。毎 f 戻すと無敵が働かない（検証 416）
            m = e.data.memory; q = e.ram()[0x7E0000]
            if q[0x14D4:0x14D6] == q[0x14FE:0x1500] or not CL[0]:
                for a in (0x7E14D4, 0x7E14FE): m.assign(a, '|u1', HP & 255); m.assign(a + 1, '|u1', HP >> 8)
        def read():
            r = e.ram()[0x7E0000]; w = lambda a: struct.unpack_from('<H', r, a)[0]; talk[0] = CL[0] is not None and w(0x19C2) == CL[0]; CL[0] = w(0x19C2); CL.__setitem__(1, CL[1] or CL[0])   # 面の時計 $19C2 は会話の間止まる
            foes = sum(1 for s in range(0x1578, 0x17F6, 0x3A) if w(s) and -8 <= s16(w(s + 0x22)) < 264 and -8 <= s16(w(s + 0x26)) < 232)
            sh = sum(1 for s in range(0x1286, 0x14CA, 0x3A) if w(s)); hit = w(0x14D4) < HP and not CL[2]; CL[2] = w(0x14D4) < HP and w(0x14FE) != w(0x14D4); return foes, sh, s16(w(0x14D4)) if hit else HP, s16(w(0x1998)), w(0x14CA), w(SRC) + s16(w(0x14EC)), w(SRC + 2) + s16(w(0x14F0))
    else:
        HP = 16; CL = [None]; C = None   # 画面の左上は、毎 f の送り $B766・$B768 を足して持つ（$8058 は背景の折り返しで戻る）
        def setHp(): e.data.memory.assign(0xFF0000 + 0xB044, '|u1', HP)
        def read():
            global C
            b = bytearray(e.data.memory.blocks[0xFF0000]); b[0::2], b[1::2] = b[1::2], b[0::2]; w = lambda a: struct.unpack_from('>H', b, a)[0]
            talk[0] = CL[0] is not None and w(0x8076) == CL[0]; CL[0] = w(0x8076); CL.append(CL[0]) if len(CL) < 2 else 0   # 面の時計 $8076 は会話の間止まる
            C = C or [w(0x8058) - s16(w(0xB766)), 0]; C[0] += s16(w(0xB766)); C[1] += s16(w(0xB768))
            foes = sum(1 for s in range(0xB1E8, 0xB710, 0x2C) if w(s) and -8 <= s16(w(s + 0xC)) < 328 and -8 <= s16(w(s + 8)) < 232)
            sh = sum(1 for s in range(0xACC0, 0xB030, 0x2C) if (w(s) if s >= 0xAE78 else w(s) == 0x6FE4)); return foes, sh, b[0xB044], s16(w(0xB766)), w(0xB030), C[0] + s16(w(0xB03C)), C[1] + s16(w(0xB038))
import os, json
if os.environ.get('SEED') and g == 'l':   # レイノスのくじの種（$805E・$8062）を替える
    for a in (0x805E, 0x8062): e.data.memory.assign(0xFF0000 + a, '>u4', int(os.environ['SEED']) * 0x9E3779B1 & 0xFFFFFFFF)
setHp(); acc = [0, 0, 0, 0, 0]; out = []; lastx = None; big = 0; path = []
f = T = 0; last2 = HP
while f < N and T < 3 * N:
    T += 1; e.step(keys(f)); fo, sh, hp, x, h, mx, my = read()
    if talk[0]: setHp(); lastx = x; continue
    d = max(0, (min(HP, last2 if g == 'l2' else HP)) - hp); last2 = hp   # レイノス2 は、書き戻した耐久が効かない f があるので、前の f からの減りを数える（検証 601）
    if f: big = max(big, d)
    acc[0] += fo; acc[1] += sh; acc[2] += d; acc[4] += d > 0
    if g == 'l2': acc[3] += (x - lastx) if lastx is not None and abs(x - lastx) < 60 else 0; lastx = x
    else: acc[3] += x if abs(x) < 60 else 0
    setHp()
    f += 1; path.append((round(mx, 1), round(my, 1)))
    if f % 600 == 0: out.append('敵 %.1f 弾 %.1f 傷 %d（%d 回） 送り %d' % (acc[0] / 600, acc[1] / 600, acc[2], acc[4], acc[3])); acc = [0] * 5
if how == 'path': json.dump({'t0': CL[1] if g != 'l2' else 0, 'path': path}, open('/tmp/path_%s.json' % st.split('.')[0], 'w'))
if os.environ.get('PNG'): (e.img() if g != 'l2' else e.img()).save(os.environ['PNG'])
print(g, st, how, '面の時計', CL[1] if g != 'l2' else '-', '始め', path[0], '終わり', path[-1], '｜', ' ｜ '.join(out), '｜ 1 回の最大の傷', big, '自機の処理' , '%X' % h)
