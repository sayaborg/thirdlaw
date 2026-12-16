"""ヴァルケン：場面ごとの会話の表（バンク $83 の $96C8〜。解析 47）を取り出す。出力は assets/original/romdata/valken/dlg_lists.json（原作のデータ）。
表の形：比べる変数の番地（$19C2 時計、$19CC 画面の横、$19CE 画面の縦）、そのあと（値, 会話の番地）の組が並び、0 で終わる。$84:A29F が表を受けとる。
どの場面の表かは、状態ファイルの RAM（表を持つ物の処理 $84:A39D と、今の位置）で確かめた。"""
import struct, json, os
ROM = os.environ.get('VALKEN_ROM', '/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc')
r = open(ROM, 'rb').read(); base = 3 * 0x8000 - 0x8000
W = lambda a: struct.unpack('<H', r[base + a:base + a + 2])[0]
SCENE = {0x96C8: 0, 0x96E0: 1, 0x9700: 2, 0x970C: 2, 0x9718: 5, 0x9754: 7, 0x9764: 7, 0x9790: 10, 0x979C: 12, 0x97A8: 13, 0x97B8: 14, 0x97D0: 17, 0x977C: 9, 0x9734: 6, 0x97C4: 15, 0xF318: 16}   # 977C・9734・97C4・F318 は会話の中身と、場面の始めの処理の並び（$80:A060 は場面 16 の通路を作る $84:D01C を呼ぶ）で決めた（解析 47 の追記）
VAR = {0x19C2: 'clock', 0x19CC: 'camX', 0x19CE: 'camY'}
out = []
for st, sc in sorted(SCENE.items()):
    a = st; v = W(a); a += 2; pr = []
    while W(a): pr.append([W(a), '%04X' % W(a + 2)]); a += 4
    out.append({'list': '%04X' % st, 'scene': sc, 'var': VAR[v], 'pairs': pr})
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'original', 'romdata', 'valken', 'dlg_lists.json')
json.dump(out, open(p, 'w'), indent=1); print(len(out), '表')
