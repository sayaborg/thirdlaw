# レイノス：物を出す処理が枠に書く位置（＋8 縦・＋C 横）と速さ（＋1E 横・＋22 縦）を、ROM の命令の並びから全部並べる（検証 352 章）
import sys; sys.path[:0]=['romtools','romtools/scratch/verify']
import lychild as C, leynos_spawners as S
def v(s,n):
    if s is None: return '-'
    try: k=int(s,16)
    except ValueError: return s
    if n==2: return str(k-65536 if k>>15 else k)
    return '%g'%((k-(1<<32) if k>>31 else k)/65536)
for a,t in C.callers(C.T):
    f=S.rec(a)
    if not f or f.get(0) in(None,'0'): continue
    pos=lambda k:v(f.get(k),4 if len(f.get(k) or '')==8 else 2)
    print('%5X'%a,C.T[t],f[0].lstrip('0'),'縦',pos(8),'横',pos(0xC),'横速',pos(0x1E),'縦速',pos(0x22),'耐久',f.get(0x14))
