# レイノス2：弾が当たった火花の台本（体 $06023426・地形 $060235F0）を武器の種類ごとにたどり、L2WPN の欄 fx と組で並べる（検証 497 章）。使い方：python3 l2fxmap.py
import sys,json,struct,re,subprocess; sys.path[:0]=['romtools']
from leynos2_sprites import ramof
r=ramof(open('/home/claude/rom/saturn_save/l2_m1_play.st','rb').read()); B=0x06000000-0x100000
w=lambda a: struct.unpack('>H',r[a-B:a-B+2])[0]
def walk(a,k):
    for _ in range(200):
        op=w(a)
        if op==0x1003:
            v=w(a+2)&0x7fff if 0 else w(a+2); d=w(a+4); t=a+4+(d-65536 if d>32767 else d)
            if (k&(v>>8))==(v&255): return t
            a+=6
        elif op==0x0C00: a+=4
        elif op==0x1C1E: a+=6
        elif op==0x0400: a+=4+(w(a+2)-65536 if w(a+2)>32767 else w(a+2))
        else: return ('op',hex(a),hex(op))
rows=json.load(open('assets/original/romdata/leynos2/weapon_rows.json')); nm=json.load(open('assets/original/romdata/leynos2/weapon_names.json'))
fx=json.loads(subprocess.run(['node','-e',"const A=require('./src/sim.js');console.log(JSON.stringify(Object.fromEntries(Object.entries(A.L2WPN).map(([k,q])=>[k,q.fx||null]))))"],capture_output=True,text=True).stdout)
G={}
h=lambda t: hex(t) if isinstance(t,int) else t
for k,n in nm.items():
    if k not in rows: continue
    kd=rows[k][0]>>8; kd2=rows[k][0]&255
    key=(h(walk(0x06023426,kd2)),h(walk(0x060235F0,kd2)),str(fx.get(n,'無')))
    G.setdefault(key,[]).append('%s(%02x)'%(n,kd2))
for k,v in G.items(): print(k,v)
