"""ヴァルケンの自機が、向きを固定して（L）後ろへ歩く・走る時の、15・30・60 f の速さ [px/f]。前歩き・固定しない時・R・撃ちながらと比べる。使い方：python3 backspeed.py"""
import sys, struct; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); S = 'assets/original/romdata/states/'
for st in ('st_sc12_play','st_after11b'):
  for name, pre, keys in (('前歩き',[],['RIGHT']),('左だけ',[],['LEFT']),('L+左',['L'],['L','LEFT']),('R+左',['R'],['R','LEFT']),('L+左+A',['L'],['L','LEFT','A']),('Y撃ち左',['Y'],['Y','LEFT'])):
    e.load(open(S+st+'.bin','rb').read()); T=[]; m0=None
    for f in range(130):
        e.data.memory.assign(0x7E14D4,'<u2',384); m=bytes(e.ram()[0x7E0000]); talk=struct.unpack_from('<h',m,0x1B7A)[0]
        if f==60: m0=m
        e.step((['A'] if f%16<3 else []) if talk else pre if f<60 else keys); m=bytes(e.ram()[0x7E0000]); v=struct.unpack_from('<h',m,0x14E3)[0]/256
        if f-59 in (15,30,60): T.append('%d f %.2f'%(f-59,v))
    d=[hex(a) for a in range(0x14C0,0x1500) if m[a]!=m0[a]]
    print(st,name,*T,'変わった番地',' '.join(d))
