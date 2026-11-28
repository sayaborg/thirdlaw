import sys
from dis65816 import *
rom=open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc','rb').read()
def lin(bank,a0,a1,m8=False,x8=False):
    pc=a0; out=[]
    while pc<a1:
        d=dis1(rom,bank,pc,m8,x8); out.append(d); m8,x8=d['m8'],d['x8']; pc+=d['n']
    return out
if __name__=='__main__':
    bank,a0,a1=int(sys.argv[1],16),int(sys.argv[2],16),int(sys.argv[3],16); L=lin(bank,a0,a1)
    # 速度への加算：ADC/SBC #imm の直後に STA $18/$1C（dp）
    for i,d in enumerate(L[:-1]):
        if d['mn'] in ('ADC','SBC') and d['mode']=='immM' and L[i+1]['mn']=='STA' and L[i+1]['mode']=='dp' and L[i+1]['v'] in (0x18,0x1c,0x1a,0x1e):
            print(f"{bank:02X}:{d['pc']:04X} {d['text']:14s} -> {L[i+1]['text']}   ({d['v']/65536:.4f})")
        if d['mn']=='LDA' and d['mode']=='immM' and L[i+1]['mn']=='STA' and L[i+1]['mode']=='dp' and L[i+1]['v'] in (0x1c,0x1e,0x18,0x1a,0x1d,0x19):
            print(f"{bank:02X}:{d['pc']:04X} {d['text']:14s} -> {L[i+1]['text']}")
