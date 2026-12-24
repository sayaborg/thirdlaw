"""検証 583：曲の録り方（romtools/valken_bgm.py：何も押さず、敵と弾の枠を空にして 180 秒）をくり返し、曲の頼み（行列 $012F〜、書く位置 $012B）と場面が替わる時を秒で出す。録った mp3 の何秒からが何の曲かが分かる。 python3 vbgmtrack.py 状態=場面 …"""
import sys, os; sys.path[:0] = ['romtools']
from emu import Emu
e = Emu('v'); PR = 'PRESS' in os.environ; FN = int(os.environ.get('F', 10800))   # PRESS=1：会話と説明を START で送る。F：動かす f
def clear():
    for s in list(range(0x1286, 0x14CA, 0x3A)) + list(range(0x1578, 0x17BC, 0x3A)): e.data.memory.assign(0x7E0000 + s, '<u2', 0)
    e.data.memory.assign(0x7E14D4, '|u1', 255)
for a in sys.argv[1:]:
    st, sc = a.split('='); e.load(open('assets/original/romdata/states/%s.bin' % st, 'rb').read())
    for f in range(30): clear(); e.step([])
    m = bytes(e.ram()[0x7E0000]); q = lambda m: (m[0x12F:0x13F], m[0x12B] | m[0x12C] << 8); p = q(m); s = m[0x19D0]; c0 = m[0x19C2] | m[0x19C3] << 8; o = []
    n = p[1]; last = [p[0][(n - 0x12F - k) % 16] for k in range(16)]; last = [k for k in last if 0x80 < k < 0xA0][:3]   # 書く位置は、最後に書いた番地。0x81〜 が曲（0x80 は止める）
    ck = -1
    for f in range(FN):
        clear(); e.step(['START'] if PR and f % 60 < 4 and (m[0x1B7A] or m[0x19C2] | m[0x19C3] << 8 == ck) else []); ck = m[0x19C2] | m[0x19C3] << 8; m = bytes(e.ram()[0x7E0000]); r = q(m)
        if r != p: o.append('%.1f 秒（時計 %d）：頼み %s' % (f / 60.1, m[0x19C2] | m[0x19C3] << 8, ' '.join('%02X' % r[0][(p[1] - 0x12F + k) % 16] for k in range(1, (r[1] - p[1]) % 16 + 1)))); p = r
        if m[0x19D0] != s: o.append('%.1f 秒：場面 %d→%d' % (f / 60.1, s, m[0x19D0])); s = m[0x19D0]
    print('%-14s 場面 %s 始めの行列 %s（新しい順）時計 %d→%d ｜ %s' % (st, sc, ' '.join('%02X' % k for k in last), c0, m[0x19C2] | m[0x19C3] << 8, '／'.join(o)), flush=True)
