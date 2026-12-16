import sys; sys.path.insert(0,'/home/claude/thirdlaw/romtools')
exec(open('leynos2_hunt.py',encoding='utf-8').read().split("got = 0;")[0].replace("m = int(sys.argv[1]); a0 = int(sys.argv[2], 16); N = int(sys.argv[4]) if len(sys.argv) > 4 else 20000","m=5;a0=0x060A1CA8;N=0").replace("e.load(open(D + sys.argv[3], 'rb').read())","e.load(open(D + 'l2_m5_wave.st', 'rb').read())"))
for t in range(400):
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC)
    o=objs()
    if t%30==0: print(t,'自機',L(0x060189FC)//16,L(0x06018A00)//16,[(n,'%08X'%h,hp,int(x),int(y)) for n,h,hp,x,y in o][:5],flush=True)
    if t%30==0 and o:
        tg=min(o,key=lambda x:abs(x[3])+abs(x[4])); a=0x06018824+tg[0]*120; e.poke8(a+0x1C,0); e.poke8(a+0x1D,1)
        px,py=L(0x060189FC),L(0x06018A00); W32(0x060189FC,(px+int((tg[3]-80)*16))&0xFFFFFFFF); W32(0x06018A00,(py+int(tg[4]*16))&0xFFFFFFFF)
    e.step(['RIGHT','B'] if t%8<4 else ['RIGHT'])
e.img().save('/tmp/h5dbg.png')
for n in range(0,160):
    a=0x06018824+n*120; h=L(a+4); h0=L(a)
    if h or h0: print(n,'%08X %08X'%(h0,h),e.peek16(a+0x1C),(e.peek16(a+0x20)-0x4000)//16,(e.peek16(a+0x22)-0x4000)//16)
