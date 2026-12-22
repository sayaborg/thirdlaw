"""検証 299：盾の物（19 番）の装甲・箱・壊れるまで。python3 romtools/scratch/verify/l2shieldbox.py"""
import sys, os; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, os.path.join(H, '..', '..')]
import leynos2_weapon_fire as W, l2energy as E
e=W.e; P=lambda n:W.OT+120*n; u=lambda p:e.peek16(p)<<16|e.peek16(p+2)
W.load('l2_run_m1_12000.st'); e.run(2)
for a in (0,2,9,19,20,21): print('装甲',a,[(u(0x06039470+a*32+t*8),u(0x06039470+a*32+t*8+4)) for t in range(3)])
print('箱',[W.s16(e.peek16(0x0602CD04+2*i))/16 for i in range(8)],[W.s16(e.peek16(0x0602CD16+2*i))/16 for i in range(8)])
sh=P(19); 
for f in range(12): e.step(['R'])
e.poke8(sh+0x1C,0); e.poke8(sh+0x1D,12); q=None
for f in range(600):
    e.step(['R']); v=(e.peek16(sh+0x1C),W.slot(3)[4],e.peek8(0x060FB7C1),e.peek16(sh+32)//160,u(sh+4))
    if (v[0],v[1],v[2],v[4])!=q: print('f',f,'盾の耐久',v[0],'枠',v[1],'今の種類',v[2],'処理 %08X'%v[4],'自機',E.g(164)); q=(v[0],v[1],v[2],v[4])
    if f>400 and v[0]==0: break
