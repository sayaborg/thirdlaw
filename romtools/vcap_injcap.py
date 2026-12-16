"""ヴァルケン：ひな形を物の表に書きこみ、capture.py の「物ごとのかたまり」で、その物の絵だけを集める（解析 54）。
  PYTHONPATH=romtools:. python3 injcap.py 名前 状態ファイル ひな形(16進) 横 縦 [フレーム数]"""
import sys, pickle
import capture
from inject import e, R, rd16, inject
name, st, tpl, x, y = sys.argv[1], sys.argv[2], int(sys.argv[3], 16), int(sys.argv[4]), int(sys.argv[5]); N = int(sys.argv[6]) if len(sys.argv) > 6 else 60
e.load(open(st, 'rb').read()); e.run(2); r = R(); slot = None
for s in range(0x1578, 0x1800, 0x3a):
    if rd16(r, s) == 0: slot = s; break
import os
if os.environ.get('CAMREL'): x += rd16(r, 0x19CC); y += rd16(r, 0x19CE)   # 地図の位置で持つ種類（場面 10 の 5A など）
ex = {0x12: 1}
for kv in os.environ.get('EXTRA', '').split(','):
    if kv: k, v = kv.split('='); ex[int(k, 16)] = int(v, 16)
inject(slot, tpl, x, y, ex)
capture.EVERY = 1
for f in range(N):
    if os.environ.get('PIN'):   # 位置と耐久力を毎フレーム書き戻す（消えたり画面の外へ出たりしないように）
        from inject import w16
        w16(slot + 0x22, x); w16(slot + 0x26, y); w16(slot + 0x0A, 300)
    e.step([]); capture.tick()
    if os.environ.get("DBG") and f < 6: rr = R(); print(f, "%04X" % rd16(rr, slot), rd16(rr, slot + 0x22), rd16(rr, slot + 0x26), "cam", rd16(rr, 0x19CC), rd16(rr, 0x19CE))
lab = capture.SLOTLAB.get(slot); print('枠', hex(slot), '名', lab, '処理 %04X' % rd16(R(), slot))
print('全部', {('%d/%s' % k): len(v) for k, v in capture.STORE.items()}); pickle.dump({k: v for k, v in capture.STORE.items() if lab and lab in k[1]}, open('cap/inj_%s.pkl' % name, 'wb'))
print({('%d/%s' % k): len(v) for k, v in capture.STORE.items() if lab and lab in k[1]})
