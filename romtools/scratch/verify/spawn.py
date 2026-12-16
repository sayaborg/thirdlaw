# follow a spawn routine: track a0 offset for (a0)+ writes, follow bra; report fields
import sys, capstone, re
R=open('/home/claude/rom/leynos/Juusou Kihei Leynos (Japan).md','rb').read()
md=capstone.Cs(capstone.CS_ARCH_M68K, capstone.CS_MODE_BIG_ENDIAN|capstone.CS_MODE_M68K_000)
def run(a):
    off=0; out=[]; steps=0
    while steps<60:
        ins=next(md.disasm(R[a:a+12],a)); steps+=1
        m,o=ins.mnemonic,ins.op_str
        if m in('rts','jmp'): break
        if m.startswith('bra'): a=int(o.lstrip('$'),16); continue
        mm=re.match(r'(.*), (\$?-?\w*)\(a0\)$',o)
        if '(a0)+' in o:
            sz={'b':1,'w':2,'l':4}[m.split('.')[1]]
            out.append('+%02X%s=%s'%(off,m[-2:],o.split(',')[0])); off+=sz
        elif mm and m.startswith('move'): out.append('[%s(a0)%s=%s]'%(mm.group(2),m[-2:],mm.group(1)))
        a+=ins.size
    return ' '.join(out)
for x in sys.argv[1:]: print(x, run(int(x,16)))
