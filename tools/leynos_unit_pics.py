#!/usr/bin/env python3
"""レイノスの敵・味方・置く物の絵を、取りこんだ見本（assets/original/sprites/leynos/byhandler/。物体のまわり 112×96 を切ったもの。ほかの物も写っている）から 1 枚ずつ切り出す。
  tools/make_leynos.py が読みこんで使う（cut(処理の番地) → (絵, 物体の中心の位置)）。単体で動かすと、切った結果を 1 枚に並べて /tmp/cut/sheet.png に書く（確かめる用。リポジトリには入れない）。
切り方：見本の中で、物体の中心（横 56・縦 48）にいちばん近い「つながった絵のかたまり」を取る（すき間 2 px まではつながっているとみなす）。見本が何枚もあるときは、かたまりの大きさが真ん中のものを使う。
向き：見本の記録の face が 1（右向き）のものは左右を返して、どれも左向きにそろえる。原作の絵なので assets/original の外へは出さない。"""
import os, json, sys
from PIL import Image
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BH = os.path.join(root, 'assets/original/sprites/leynos/byhandler')
IDX = json.load(open(os.path.join(BH, 'index.json'))) if os.path.exists(BH) else []
def comp(im, cx, cy, gap=2):
    W, H = im.size; a = im.getchannel('A').load(); seen = set(); best = None
    for sy in range(H):
        for sx in range(W):
            if not a[sx, sy] or (sx, sy) in seen: continue
            st = [(sx, sy)]; seen.add((sx, sy)); pts = []
            while st:
                x, y = st.pop(); pts.append((x, y))
                for dx in range(-gap, gap + 1):
                    for dy in range(-gap, gap + 1):
                        u, v = x + dx, y + dy
                        if 0 <= u < W and 0 <= v < H and a[u, v] and (u, v) not in seen: seen.add((u, v)); st.append((u, v))
            d = min((x - cx) ** 2 + (y - cy) ** 2 for x, y in pts)
            if best is None or d < best[0]: best = (d, pts)
    return best
def cut(handler, pick=None, gap=2, box=None):   # box：物体の中心からの範囲 (左, 上, 右, 下) で切り直す（となりの物がつながって写っているとき）
    qs = [q for q in IDX if q['handler'] == handler]; res = []
    for q in qs:
        f = os.path.join(BH, 's%s_%s_%d.png' % (q['scene'], handler, q['i']))
        if not os.path.exists(f): continue
        im = Image.open(f).convert('RGBA'); b = comp(im, q['cx'], q['cy'], gap)
        if not b or b[0] > 20 ** 2: continue
        pts = b[1]; x0 = min(p[0] for p in pts); x1 = max(p[0] for p in pts) + 1; y0 = min(p[1] for p in pts); y1 = max(p[1] for p in pts) + 1
        out = Image.new('RGBA', (x1 - x0, y1 - y0), (0, 0, 0, 0)); src = im.load(); o = out.load()
        for x, y in pts: o[x - x0, y - y0] = src[x, y]
        ax, ay = q['cx'] - x0, q['cy'] - y0
        if q.get('face') == 1: out = out.transpose(Image.FLIP_LEFT_RIGHT); ax = out.width - ax
        res.append((len(pts), out, [ax, ay], q['i']))
    if not res: return None
    if pick is not None: res = [r for r in res if r[3] == pick] or res
    res.sort(key=lambda r: r[0]); r = res[len(res) // 2]; im, a = r[1], r[2]
    if box:
        x0, y0, x1, y1 = max(0, a[0] + box[0]), max(0, a[1] + box[1]), min(im.width, a[0] + box[2]), min(im.height, a[1] + box[3]); im = im.crop((x0, y0, x1, y1)); a = [a[0] - x0, a[1] - y0]
    return im, a
# 使う物：絵の名前 → (処理の番地, 見本の番号を決めるとき None 以外, すき間)
UNITS = {'lyu_hop': ('3060', None, 2), 'lyu_float': ('2EEA', 0, 2), 'lyu_lower': ('31F6', 0, 2), 'lyu_flyally': ('2B1C', None, 2), 'lyu_lob': ('4ED8', None, 2), 'lyu_lob2': ('4EF0', 0, 2),
         'lyu_ace': ('4FCE', 0, 2), 'lyu_suit2': ('4E8E', None, 2), 'lyu_zgsuit': ('4E5E', 0, 2), 'lyu_two': ('599C', 0, 2), 'lyu_drift': ('5A6C', None, 2), 'lyu_zgace': ('50B8', 0, 2),
         'lyu_fall': ('2A12', None, 2), 'lyu_rock': ('2AB8', None, 2), 'lyu_walk2': ('33F0', 0, 1, (-20, -20, 30, 30)), 'lyu_wait': ('4298', None, 2),
         'lyu_turA': ('63DC', 0, 2), 'lyu_turB': ('644E', 0, 1, (-12, -8, 12, 8)), 'lyu_turC': ('659A', None, 2), 'lyu_turD': ('64C6', None, 2), 'lyu_turR': ('65AA', None, 2), 'lyu_target': ('6896', 0, 1, (-17, -13, 17, 14)),
         'lyu_mine': ('68A8', None, 2),
         # 試作 57：4b の案内役の味方、6b の入口へ突っこむ味方の機体、3 面目の護衛の味方、2 面目の体当たりの機体（噴射の光ごと）
         'lyu_guide': ('4472', None, 2), 'lyu_strike': ('3F76', 1, 1, (-30, -14, 12, 14)), 'lyu_guard': ('2916', None, 1, (-12, -8, 22, 8)), 'lyu_kami': ('4F40', None, 1, (-16, -18, 16, 16)),
         # 試作 93：一騎打ちの相手（8b の撮り直しの見本 2 番）
         'lyu_rival': ('51AC', 2, 2),
         # 試作 94：横切る艦（8a の撮り直しの見本 2 番。256×96）
         'lyu_cruiser': ('582A', 2, 2),
         # 試作 107：光の柵（置く物の枠を書きこんで撮った見本。解析 23）
         'lyu_fence': ('6626', 0, 3),
         # 試作 108：8c の障壁と最後の相手（最後の部屋へ画面を動かしてから書きこんだ見本。解析 23）
         'lyu_barrier': ('3D7E', 0, 2), 'lyu_final': ('3DE6', 0, 2)}
# 切れなかった物（見本に爆発やほかの物が重なっている）：（横切る艦 $582A と一騎打ちの相手 $51AC は試作 93 で撮り直して切った）、破片を出す物 $68DC、8b の砲 $69C6。見本に無い物：光の柵、出てくる砲、障壁、最後の相手、6c の大きい機体、4c の番人、追う弾
if __name__ == '__main__':
    from PIL import ImageDraw
    os.makedirs('/tmp/cut', exist_ok=True); sh = Image.new('RGB', (7 * 120, 4 * 110), (60, 0, 60)); d = ImageDraw.Draw(sh)
    for k, (name, u) in enumerate(UNITS.items()):
        h = u[0]; r = cut(*u); x, y = (k % 7) * 120, (k // 7) * 110; d.text((x + 2, y), name[4:] + ' ' + h, fill=(255, 255, 0))
        if not r: d.text((x + 2, y + 20), 'なし', fill=(255, 0, 0)); continue
        im, a = r; sh.paste(im, (x + 4, y + 14), im); d.line((x + 4 + a[0] - 3, y + 14 + a[1], x + 4 + a[0] + 3, y + 14 + a[1]), fill=(255, 0, 255)); d.line((x + 4 + a[0], y + 14 + a[1] - 3, x + 4 + a[0], y + 14 + a[1] + 3), fill=(255, 0, 255)); d.text((x + 2, y + 98), '%dx%d' % im.size, fill=(200, 200, 200))
    sh = sh.resize((sh.width * 2, sh.height * 2), Image.NEAREST); sh.save('/tmp/cut/sheet.png')
