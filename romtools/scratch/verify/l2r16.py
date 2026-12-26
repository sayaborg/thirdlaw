# レイノス2：R16・R20（$060A1CA8、任務 6 の 3 機）の段（考える処理 r10+36）と銃の段（r10+28）の移りを 1 f ずつ追う（検証 376 章）。
# 使い方：python3 romtools/scratch/verify/l2r16.py [状態] [f 数]
import json
import sys; sys.path[:0]=['romtools','romtools/scratch/verify']
from saturn_emu import Sat
from rom_paths import SATURN_SAVE
st=sys.argv[1] if len(sys.argv)>1 else 'l2_run_m6_6000'; N=int(sys.argv[2]) if len(sys.argv)>2 else 1500
T=0x06018824; e=Sat(); e.run(2); e.load((SATURN_SAVE / f'{st}.st').read_bytes()); e.run(1)
P32=lambda a:(e.peek16(a)<<16)|e.peek16(a+2); S=lambda v:v-65536 if v&0x8000 else v
NM={0x1E7C:'始',0x1EB0:'流',0x1F18:'止',0x1F44:'間',0x1F64:'選',0x1F94:'弾0',0x1FAC:'弾待',0x20EC:'弾後',0x2100:'狙0',0x2110:'狙待',0x2154:'狙腕',0x2170:'狙撃',0x2204:'子0',0x2248:'子腕',0x22A8:'子待',0x22CC:'銃始',0x22DC:'銃待',0x22F4:'銃撃',0x1F56:'銃切'}
nm=lambda a:NM.get(a-0x060A0000,'%X'%a)
ids=[k for k in range(20,160) if P32(T+120*k)-0x060A0000 in NM]   # 考える処理は o＋0
# --trace 105 では流れ始めの状態から停止の印が出るまでを、原作の自機に対する px で記録する。
if '--trace' in sys.argv:
    k = int(sys.argv[sys.argv.index('--trace') + 1])
    if k not in ids:
        raise ValueError(f'指定した枠 {k} に対象がいない')
    o, me = T + 120 * k, T + 120 * 3
    points = []
    for f in range(N):
        xy = [(e.peek16(o + d) - e.peek16(me + d)) / 16 for d in (32, 34)]
        velocity = [S(e.peek16(o + d)) / 16 for d in (16, 18)]
        points.append(xy + velocity)
        if nm(P32(o)) == '止':
            print(json.dumps(points))
            sys.exit(0)
        e.run(1)
    raise RuntimeError('停止の印を確認できなかった')
print('物',ids); L={}; seg={}
for f in range(N):
    e.poke16(0x060189A8,3000) if hasattr(e,'poke16') else (e.poke8(0x060189A8,0x0B),e.poke8(0x060189A9,0xB8))
    e.run(1)
    for k in ids:
        o=T+120*k; th,gun=P32(o),P32(o-8); vx,x,y=S(e.peek16(o+0x10)),e.peek16(o+0x20),e.peek16(o+0x22)
        key=(nm(th),nm(gun)); p=seg.get(k)
        if p is None or p[0]!=key:
            if p: L.setdefault(k,[]).append((p[0],f-p[1],p[2],(S((x-p[3])&65535)/16,S((y-p[4])&65535)/16)))
            seg[k]=[key,f,vx,x,y]
for k in ids:
    print('--',k)
    for q in L.get(k,[]): print('  段 %s 銃 %s'%q[0],q[1],'f  始めの横の速さ',q[2]/16,' 動き px',q[3])
