# レイノス2：無重力の R14（$060A013C）の段の割合、顔が自機と逆の f、地形で止まった f（速さがあるのに位置が動かない軸）を実機で数える（検証 378 章）。使い方：python3 romtools/scratch/verify/l2r14fly.py 状態 f 数
import collections
import json
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from rom_paths import SATURN_SAVE
from l2energy import e, gb
T = 0x06018824


def load(state):
    e.load((SATURN_SAVE / (state + '.st')).read_bytes())
    e.run(1)


def motion(state, slot):
    """速度と加速は下が正の 1/16 px 単位。+10 は動作のフレーム番号。"""
    load(state)
    o = T + slot * 120
    rows = []
    for frame in range(401):
        if frame:
            e.step([])
        assert P32(o + 4) == 0x060A0234
        row = [S(e.peek16(o + d)) for d in (16, 18, 52, 54, 10, 32, 34)]
        if rows and rows[-1][4] == row[4]:
            # エミュレーターで同じ更新が続く場合は位置を含めて一致を確かめる。
            assert rows[-1] == row
            continue
        rows.append(row)
    return [row[:4] for row in rows]


def targets():
    """任務 6 の物体 104 が目標を更新する直前の位置差と乱数を記録する。"""
    load('l2_run_m6_1500')
    o, player = T + 120 * 104, T + 120 * 3
    rows = []
    for _ in range(590):
        if P32(o) != 0x060A0A44:
            e.step([])
            continue
        # 視点は双方とも位置の 16 px 上。目標選択までに自機は動かない。
        for actor in (o, player):
            ptr = P32(actor - 4)
            assert (e.peek16(ptr), S(e.peek16(ptr + 2))) == (0, -256)
        dx, dy = [(e.peek16(player + d) - e.peek16(o + d)) / 16 for d in (32, 34)]
        seed = gb(e.save(), 3)
        e.step([])
        if P32(o) == 0x060A0AB4:
            left = e.peek16(o - 20)
            rows.append([dx, dy, seed, left + 1, S(e.peek16(o + 52)), S(e.peek16(o + 54))])
    return rows


P32=lambda a:(e.peek16(a)<<16)|e.peek16(a+2); S=lambda v:v-65536 if v&0x8000 else v
if sys.argv[1:] == ['--motion']:
    traces = [motion('l2_run_m5_3000', 96), motion('l2_run_m6_1500', 104)]
    print(json.dumps({'motion': traces, 'targets': targets()}))
    sys.exit(0)

st, N = sys.argv[1], int(sys.argv[2])
load(st)
C=collections.Counter(); H=collections.Counter(); old={}; W=collections.Counter(); run={}; R=[]; ph={}; tr=collections.Counter()
O=lambda a:(P32(a)+0x8000)//65536 if 0 else P32(a)
for f in range(N):
    e.poke8(0x060189A8,0x0B); e.poke8(0x060189A9,0xB8); e.step([]); px=S(e.peek16(0x060189AC))
    for k in range(40,240):
        o=T+120*k
        if P32(o+4)!=0x060A0234: old.pop(k,None); run.pop(k,None); ph.pop(k,None); continue
        s=P32(o); C['%04X'%(s&0xFFFF)]+=1
        if ph.get(k,s)!=s: tr['%04X→%04X'%(ph[k]&0xFFFF,s&0xFFFF)]+=1
        ph[k]=s
        if s!=0x060A0AB4: run.pop(k,None); continue
        x=S(e.peek16(o+0x20)); back=(px<x)!=bool(e.peek8(o+0xE)&1); H['逆' if back else '自機の側']+=1
        if back: run[k]=run.get(k,0)+1
        elif k in run: R.append(run.pop(k))
        vx,vy=S(e.peek16(o+0x10)),S(e.peek16(o+0x12)); W[('横 0' if vx==0 else '横 動','縦 0' if vy==0 else '縦 動')]+=1
print(st,'場の印',e.peekL8(0x002A0026)&1,'段',dict(C)); print('  段の移り',dict(tr.most_common(14))); print('  飛ぶ段の顔',dict(H),'逆の続き f 最大',max(R or [0]),'平均',round(sum(R)/max(1,len(R)),1)); print('  速さ',dict(W))
