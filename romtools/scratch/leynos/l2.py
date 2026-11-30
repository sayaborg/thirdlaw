from lu import *
def words(): 
    m=mem().astype(np.int32); return (m[0::2]<<8|m[1::2])
e.load(open('st_boot_22.bin','rb').read()); e.run(40)
S=[words()]
for k in range(24): e.run(2,['B'] if k<8 else []); S.append(words())
for k in range(30): e.run(3); S.append(words())
S=np.array(S).astype(np.int64); S=np.where(S>=32768,S-65536,S)
base=S[0]; end=S[-1]
cand=[]
for i in range(S.shape[1]):
    col=S[:,i]; 
    if col.min()==col.max(): continue
    if abs(end[i]-base[i])<=1 and (base[i]-col.min()>=20) and col.argmin()>4 and col.argmin()<40 and np.abs(np.diff(col)).max()<14 and len(set(col.tolist()))>12 and col.max()<=base[i]+2:
        cand.append(i)
print(len(cand))
for i in cand[:20]: print('$FF%04X'%(i*2), S[::3,i].tolist())
ref=S[:,0xF098//2].astype(float); out=[]
for i in range(S.shape[1]):
    col=S[:,i].astype(float)
    if col.std()<2: continue
    c=np.corrcoef(ref,col)[0,1]
    if abs(c)>0.985: out.append((i*2,round(c,3),S[::6,i].tolist()))
for a,c,v in out[:30]: print('$FF%04X'%a,c,v)
# long（16.16）の候補：上位語が相関する場所の前後
