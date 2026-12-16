import sys,glob
R=open(glob.glob('/home/claude/rom/valken/*.sfc')[0],'rb').read()
if len(R)%0x8000==0x200: R=R[0x200:]
def off(b,a): return (b-0x80)*0x8000+(a-0x8000)
def w(b,a): o=off(b,a); return R[o]|R[o+1]<<8
def s(b,a):
    v=w(b,a); return v-65536 if v>=32768 else v
if __name__=='__main__':
    b=int(sys.argv[1],16); a=int(sys.argv[2],16); n=int(sys.argv[3]); m=sys.argv[4] if len(sys.argv)>4 else 'w'
    if m=='b': print(' '.join('%02X'%R[off(b,a)+i] for i in range(n)))
    elif m=='s': print(' '.join(str(s(b,a+2*i)) for i in range(n)))
    else: print(' '.join('%04X'%w(b,a+2*i) for i in range(n)))
