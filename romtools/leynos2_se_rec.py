# レイノス2 の効果音を取り出す（解析 24）。CD の音の部分を 0 にしたディスクの写し（leynos2_quiet。リポジトリの外）で、押したとき・敵の耐久力（＋1C）を 0 にしたときと、何もしないときの差を録る。録った音は assets/original/ にだけ置く
import sys, wave
sys.path.insert(0,'/home/claude/thirdlaw/romtools')
from saturn_emu import Sat
import numpy as np
e=Sat(disc='/home/claude/rom/leynos2_quiet/Assault Suit Leynos 2 (Japan).cue')
st=open('/home/claude/rom/saturn_save/'+sys.argv[1],'rb').read()
def rec(name,plan,n=240):
    e.load(st); e.rec=True; e.aud=[]
    for i in range(n): e.step(plan(i))
    a=np.concatenate(e.aud).reshape(-1,2); e.rec=False
    with wave.open(f'l2/{name}.wav','wb') as w: w.setnchannels(2);w.setsampwidth(2);w.setframerate(44100);w.writeframes(a.tobytes())
    win=882; en=[int(np.sqrt((a[i:i+win].astype(float)**2).mean())) for i in range(0,len(a)-win,win*6)]
    print(name, en)
rec('idle', lambda i: [])
rec('fire1', lambda i: ['B'] if 60<=i<62 else [])
rec('firehold', lambda i: ['B'] if 60<=i<120 else [])
rec('jump', lambda i: ['A'] if 60<=i<64 else [])
rec('boost', lambda i: ['A'] if 60<=i<64 or 90<=i<130 else [])
