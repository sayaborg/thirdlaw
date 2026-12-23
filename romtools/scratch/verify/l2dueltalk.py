# レイノス2 任務 3：相手と自機の耐久で出る会話（検証 515 章）。相手の耐久（$0601BCC0）と自機の耐久（$060189A8）を書き、会話の番号 $06018A58 を毎 f 見る
# 使い方：python3 romtools/scratch/verify/l2dueltalk.py [状態]
import sys, gzip; sys.path[:0] = ['romtools']
import saturn_emu as S
st = (sys.argv + ['l2_go_m3'])[1]
q = S.Sat(); q.run(2); q.load(gzip.open('assets/original/romdata/states/leynos2/%s.st.gz' % st).read()); q.run(1)
def P16(a, v): q.poke8(a, v >> 8 & 255); q.poke8(a + 1, v & 255)
FOE, ME = 0x0601BCC0, 0x060189A8   # 相手（物 81）の耐久、自機の耐久（gbr＋164）
def go(n, hold):
    last = q.peek8(0x06018A58); out = []
    for f in range(n):
        for a, v in hold.items(): P16(a, v)
        q.step(['A'] if f % 40 < 2 else []); t = q.peek8(0x06018A58)
        if t != last: out.append((f, t)); last = t
    return out
go(200, {FOE: 9000, ME: 700})
for foe, me in ((6700, 700), (6600, 700), (3400, 700), (3300, 700), (3300, 470), (3300, 460), (3300, 235), (3300, 230)):
    print('相手', foe, '自機', me, '→ 会話が替わった［f, 番号］', go(400, {FOE: foe, ME: me}))
