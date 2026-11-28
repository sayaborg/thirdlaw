from emu import *; import emu
emu.ROM['v']='/home/claude/rom/valken/patched_11.sfc'
e=Emu('v'); st=open('st_sc11_19.bin','rb').read(); mem=e.data.memory
def freeze():
    mem.assign(0x7e14f0,'|u1',159); mem.assign(0x7e1954,'|u1',159)
poses={'ground R':lambda f:['Y'], 'walkR fire':lambda f:['Y','RIGHT'], 'aim up':lambda f:['Y','UP'] , 'hover':lambda f:['Y','B'], 'hover right':lambda f:['Y','B','RIGHT'], 'hover upR':lambda f:['Y','B','RIGHT'] if f%60<30 else ['Y','B','UP'], 'aim down R':lambda f:['Y','B','DOWN'] if f%120<60 else ['Y','RIGHT']}
ims=[]
for name,fn in poses.items():
    e.load(st); R=[]
    for f in range(900):
        freeze(); e.step(fn(f))
        if f%6==0: R.append(np.frombuffer(e.ram()[0x7e0000][:0x2000],np.uint8).astype(int))
    R=np.array(R); d=np.diff(R,axis=0)
    ok=np.where((d<=0).all(0)&((d<0).sum(0)>=3)&(R[0]-R[-1]<250))[0]
    print(name,[(hex(a),int(R[0,a]),int(R[-1,a]),int((d[:,a]<0).sum())) for a in ok if a not in (0x14f0,0x1954)])
    ims.append(e.img())
sheet(ims,4,'boss2.png',0.75)
