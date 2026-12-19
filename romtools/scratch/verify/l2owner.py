"""検証 279：呼ぶ所の持ち主を、段の番地を ＋40／＋36 に入れる所をさかのぼって種類の表の入口まで追う（写しは /tmp/l2/m<任務>all.txt＝sh2dis の出力と /tmp/l2m<任務>.bin）。
  python3 romtools/scratch/verify/l2owner.py <任務> <番地 hex> ..."""
import re, struct, sys
def load(m):
    L=open('/tmp/l2/m%dall.txt'%m).read().split('\n'); return L
def stages(L):
    inst={}  # value -> list of (addr)
    for i,l in enumerate(L):
        mm=re.search(r'mov\.l 0x[0-9a-f]+,r(\d+)\s+; =0x(060A[0-9A-F]{4}|060B[0-9A-F]{4})',l)
        if mm:
            r=mm.group(1); v=int(mm.group(2),16)
            for j in range(i+1,min(i+4,len(L))):
                if re.search(r'mov\.l r%s,@\((40|36),r10\)'%r,L[j]) or (re.search(r'jsr @r14',L[j]) and r=='0'):
                    inst.setdefault(v,[]).append(int(l[:8],16)); break
    return inst
m=int(sys.argv[1]); L=load(m); inst=stages(L)
d=open('/tmp/l2m%d.bin'%m,'rb').read()
types={struct.unpack('>I',d[0xA0000+i:0xA0004+i])[0] for i in range(0,0x80,4)}
starts=sorted(set(inst)|types)
def stage_of(a): return max([s for s in starts if s<=a] or [0])
def chain(a,depth=0):
    s=stage_of(a)
    if s in types: return ['%08X(種類)'%s]
    if depth>8 or s not in inst: return ['%08X(?)'%s]
    return ['%08X'%s]+chain(inst[s][0],depth+1)
for a in sys.argv[2:]:
    print(a, ' <- '.join(chain(int(a,16))))
