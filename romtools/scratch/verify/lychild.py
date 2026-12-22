# レイノス：物の枠を取る道具（$BB66 敵・$BB32 自機側・$BB18 弾・$BB9A ほか）を呼ぶ所を ROM から全部拾い、入れる処理の番地を一覧にする（検証 334 章）
# 使い方：python3 romtools/scratch/verify/lychild.py   出力：処理の番地、枠の種類、呼ぶ所、文書・試作に番地が出てくるか
import sys,glob,collections; sys.path[:0]=['romtools']
import leynos_spawners as S
R=S.R; T={0xBB66:'敵',0xBB32:'自機側',0xBB18:'弾',0xBB9A:'ほか'}; N=0x40000
w=lambda a:(R[a]<<8)|R[a+1]
s16=lambda v:v-65536 if v&32768 else v
def callers(ts):
    out=[]
    for a in range(0x200,N,2):
        o=w(a); t=None
        if o in(0x4EB8,0x4EF8): t=w(a+2)
        elif o in(0x4EB9,0x4EF9): t=(w(a+2)<<16)|w(a+4)
        elif o in(0x6100,0x6000): t=a+2+s16(w(a+2))
        elif o>>8==0x61 and o&255: t=a+2+((o&255)-256 if o&128 else o&255)
        if t in ts: out.append((a,t))
    return out
if __name__=='__main__':
    src=''.join(open(f,errors='ignore').read() for f in glob.glob('docs/handoff/leynos*.md')+['docs/handoff/verify-20261216.md','docs/handoff/coverage.md']).upper(); code=''.join(open(f,errors='ignore').read() for f in glob.glob('src/*.js')+['assets/original/leynosdata.js']).upper()
    H=collections.defaultdict(list); un=[]
    for a,t in callers(T):
        f=S.rec(a); h=f.get(0) if f else None
        (H[h].append((T[t],a)) if h and h!='0' else un.append((T[t],'%X'%a)))
    for h in sorted(H,key=str):
        k=h.lstrip('0') or '0'; print(h,'文書' if k in src else '文書に無い','試作' if k in code else '試作に無い',[(q,'%X'%a) for q,a in H[h]][:6],len(H[h]))
    print('読めない所',un)
