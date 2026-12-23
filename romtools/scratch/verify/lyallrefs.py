# レイノス：主記憶の番地に触れる命令を、書き・読み・lea・1 つ手前からの 4 バイト書きまで分けて ROM 全体から数える（検証 529 章）
#  使い方：lyallrefs.py 番地[,番地…]（16 進 4 桁）。命令の切れ目は見ないので、偽の行が混じる。
import sys, struct, capstone; sys.path[:0]=['romtools']
import emu
r=open(emu.ROM['l'],'rb').read(); C=capstone.Cs(capstone.CS_ARCH_M68K,capstone.CS_MODE_BIG_ENDIAN|capstone.CS_MODE_M68K_000)
WR=('move','clr','add','sub','bset','bclr','bchg','or','and','eor','neg','not','st','sf','abcd','sbcd','as','ls','ro')
for t in sys.argv[1].split(','):
    v=int(t,16); w=[];o=[]
    for tgt,off in((v,0),(v-1,1),(v-2,2),(v-3,3)):
        k='$%x'%tgt; b=struct.pack('>H',tgt); i=r.find(b,0x400)
        while 0<=i<0x40000:
            if i%2==0:
                for back in(2,4,6):
                    n=next(C.disasm(r[i-back:i-back+10],i-back),None)
                    if not n or n.size<back+2-0 or k not in n.op_str.replace('$ffff','$'): continue
                    m=n.mnemonic; ops=n.op_str.replace('$ffff','$'); dst=ops.split(',')[-1].strip()
                    if off and not((m.endswith('.l') and off<4) or (m.endswith('.w') and off<2)): break
                    isw=k in dst and m.startswith(WR) and not m.startswith('movea')
                    (w if isw else o).append('%X %s %s'%(i-back,m,ops)); break
            i=r.find(b,i+1)
    print('$'+t,'書く',len(w),' / '.join(w[:30]),'\n   読む・lea',len(o),' / '.join(o[:16]))
