"""ヴァルケン：原作の状態を N f 動かし、敵ごとの道筋・撃った弾・自機の傷を JSON に書く。vmind.js が、開発版を同じ所・同じ押し方で動かして並べる。
  python3 romtools/scratch/verify/vmind.py 出力.json N 押し方 状態…     押し方：「キー+キー:長さ」を , で並べ、くり返す（立つだけは ':1'）
  状態の後ろに @種類(16進),横,縦[,副番号] を付けると、居る敵を消し、その種類 1 つだけを地図の (横, 縦) に置く（例 st_sc12_play@66,980,180）
自機の耐久は毎 f 戻す。位置は地図の px（体の中心）。耐久が 0 以下の物（煙・効果）と、20 f 未満の物は書かない。"""
import json, sys
sys.path[:0] = ['romtools']
from emu import Emu
from valken_put import put
FOE = [a for a in range(0x088E, 0x1008, 0x3A)] + [a for a in range(0x1578, 0x17BC, 0x3A)]
SHOT = range(0x1286, 0x14CA, 0x3A)
s16 = lambda v: v - 65536 if v > 32767 else v

def play(e, st, n, push):
    st, _, one = st.partition('@'); e.load(open(st if '/' in st else 'assets/original/romdata/states/%s.bin' % st, 'rb').read()); e.run(1); seq = []
    if one:
        r = e.ram()[0x7E0000]; w = lambda a: r[a] | r[a + 1] << 8; k, x, y, *sub = one.split(',')
        for a in FOE:
            for b in (a, a + 1): e.data.memory.assign(0x7E0000 + b, '|u1', 0)
        put(e, int(k, 16), int(x) - w(0x19CC), int(y) - w(0x19CE), int(sub[0]) if sub else 0)
    for q in push.split(','): k, c = q.split(':'); seq += [[x for x in k.split('+') if x]] * int(c)
    for f in range(n):
        for a in (0x14D4, 0x14FE): e.data.memory.assign(0x7E0000 + a, '|u1', 0); e.data.memory.assign(0x7E0001 + a, '|u1', 1)
        e.step(seq[f % len(seq)]); r = e.ram()[0x7E0000]; w = lambda a: r[a] | r[a + 1] << 8; cx, cy = s16(w(0x19CC)), s16(w(0x19CE))
        obj = lambda a: dict(a=a, h=w(a), hp=s16(w(a + 0xA)), x=s16(w(a + 0x22)) + cx, y=s16(w(a + 0x26)) + cy, set=w(a + 0x2A), vx=s16(w(a + 0x1A)) + w(a + 0x18) / 65536, vy=s16(w(a + 0x1E)) + w(a + 0x1C) / 65536)
        yield f, dict(scene=w(0x19D0), cam=(cx, cy), me=obj(0x14CA), hurt=256 - w(0x14D4), foes=[obj(a) for a in FOE if w(a) >= 0x8000], shots=[obj(a) for a in SHOT if w(a) >= 0x8000], clock=w(0x19C2))

if __name__ == '__main__':
    out, n, push = sys.argv[1], int(sys.argv[2]), sys.argv[3]; e = Emu('v'); R = []
    for st in sys.argv[4:]:
        live, done, old, hurt, me = {}, [], {}, [], []; head = None
        for f, q in play(e, st, n, push):
            if not head: head = dict(state=st, scene=q['scene'], cam=q['cam'], clock=q['clock'], push=push, n=n)
            if q['scene'] != head['scene']: break
            if q['hurt'] > 0: hurt.append((f, q['hurt']))
            me.append((q['me']['x'], q['me']['y'], *q['cam'])); on = {o['a']: o for o in q['foes'] if o['hp'] > 0}
            for a, o in on.items():
                L = live.get(a)
                if not L or abs(o['x'] - L['x'][-1]) > 60 or abs(o['y'] - L['y'][-1]) > 60:
                    if L: done.append(L)
                    L = live[a] = dict(a=a, f0=f, set=o['set'], hp=o['hp'], x=[], y=[], h=[], shot=[])
                L['x'].append(o['x']); L['y'].append(o['y'])
                if not L['h'] or L['h'][-1][0] != o['h']: L['h'].append([o['h'], f])
            for a in list(live):
                if a not in on: done.append(live.pop(a))
            now = {o['a']: o for o in q['shots']}
            for a, o in now.items():
                p = old.get(a)
                if p and p['h'] == o['h'] and abs(p['x'] - o['x']) < 30 and abs(p['y'] - o['y']) < 30: continue
                near = min(live.values(), key=lambda L: abs(L['x'][-1] - o['x']) + abs(L['y'][-1] - o['y']), default=None)
                if near and abs(near['x'][-1] - o['x']) + abs(near['y'][-1] - o['y']) < 90: near['shot'].append((f, o['h'], o['x'] - near['x'][-1], o['y'] - near['y'][-1], round(o['vx'], 2), round(o['vy'], 2)))
            old = now
        L = sorted((x for x in done + list(live.values()) if len(x['x']) >= 20), key=lambda x: x['f0']); R.append(dict(head, me=me, hurt=hurt, foes=L))
        print(st, '場面', head['scene'], '自機', me[0][:2], '敵', len(L), ' '.join(sorted({'%04X' % x['h'][0][0] for x in L})), flush=True)
    json.dump(R, open(out, 'w'))
