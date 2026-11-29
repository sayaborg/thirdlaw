# レイノス（MD）の観察の共通の道具。RAM は $FF0000〜（64K）。
from emu import *
import numpy as np, math
e=Emu('l')
def R():
    b=e.ram()[16711680]; return b
def raw(): return np.frombuffer(R(),np.uint8)
def mem():
    a=raw(); b=np.empty_like(a); b[0::2]=a[1::2]; b[1::2]=a[0::2]; return b   # 正しい並び（ビッグエンディアン）
def w16(m,a): a&=0xffff; return int(m[a])<<8|int(m[a+1])
def s16(v): return v-65536 if v>=32768 else v
def l32(m,a): return w16(m,a)<<16|w16(m,a+2)
def s32(v): return v-(1<<32) if v>=(1<<31) else v
import os
ROM=open(os.environ.get('LEYNOS_ROM','/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md'),'rb').read()   # ROM はリポジトリの外
def dis(addr,n=40):
    import capstone
    md=capstone.Cs(capstone.CS_ARCH_M68K,capstone.CS_MODE_M68K_000); out=[]
    for i in md.disasm(ROM[addr:addr+n*6],addr):
        out.append('%06X  %-8s %s'%(i.address,i.mnemonic,i.op_str))
        if len(out)>=n: break
    return out
def disr(a,b):
    # a〜b を順に逆アセンブル。読めない語は dc.w として飛ばす
    import capstone
    md=capstone.Cs(capstone.CS_ARCH_M68K,capstone.CS_MODE_M68K_000); out=[]
    while a<b:
        got=False
        for i in md.disasm(ROM[a:a+12],a):
            out.append('%06X  %-8s %s'%(i.address,i.mnemonic,i.op_str)); a+=i.size; got=True; break
        if not got:
            out.append('%06X  dc.w     $%04x'%(a,ROM[a]<<8|ROM[a+1])); a+=2
    return out
