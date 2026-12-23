"""ヴァルケンの結末（2 通り）を、原作の画面と音のまま動画にする（設計の見直し 112）。
  python3 romtools/valken_ending.py 0|1 出力.mp4      （0：ふつうの結末、1：エンジンとシャトルの両方に成功）
最後の敵と戦う状態（st_sc17_fight.bin）で部品と芯を壊し、暗くなったあと（縦穴を昇る場面の始め）から、スタッフの名前が終わって暗くなるまでを撮る。
撮った動画は原作のもの。assets/original/ の下にだけ置く。"""
import sys, os, struct, subprocess, wave, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from emu import Emu
import numpy as np
both, out = int(sys.argv[1]), sys.argv[2]; FPS = '60.0988'
e = Emu('v'); u = lambda a: struct.unpack_from('<H', e.ram()[0x7E0000], a)[0]
def W(a, v): e.data.memory.assign(0x7E0000 + a, '<u2', v & 0xFFFF)
def run(n):
    for _ in range(n): W(0x14D4, 400); e.step([])
e.load(open('assets/original/romdata/states/st_sc17_fight.bin', 'rb').read()); run(60)
for p in (0x15EC, 0x1660, 0x16D4): W(p + 10, -1); run(150)   # 砲・足もと・胸の部品
CORE = 0x169A
W(0x84, 2); run(2)   # 壊した数
W(0x19DC, both); W(0x19DE, both); W(CORE + 0x2C, -1); W(CORE + 10, -1)   # 成功の印と、芯
dark = lambda: not np.asarray(e.em.get_screen()).any()
run(280)
while not dark(): run(1)
while dark(): e.step([])   # 暗い間は撮らない
tmp = tempfile.mkdtemp(); vid, snd = tmp + '/v.mp4', tmp + '/a.wav'
ff = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '256x224', '-r', FPS, '-i', '-', '-vf', 'scale=512:448:flags=neighbor', '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-pix_fmt', 'yuv420p', vid], stdin=subprocess.PIPE)
e.em.get_audio(); au, n, d, HOLD = [], 0, 0, 240   # HOLD：この長さ暗いままなら終わり（場面と場面の間の暗い所は、これより短い）
while d < HOLD:
    a = np.asarray(e.em.get_screen()); ff.stdin.write(a.tobytes()); e.step([]); au.append(e.em.get_audio().copy()); n += 1; d = d + 1 if dark() else 0
    if n % 1200 == 0: print(n, flush=True)
    if n > 26000: raise SystemExit('終わりが見つからない')
ff.stdin.close(); ff.wait(); au = np.concatenate(au).astype(np.int16)
with wave.open(snd, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(int(e.em.get_audio_rate())); w.writeframes(au.tobytes())
os.makedirs(os.path.dirname(out) or '.', exist_ok=True)
subprocess.check_call(['ffmpeg', '-y', '-v', 'error', '-i', vid, '-i', snd, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', out])
print(out, n, 'f', os.path.getsize(out), 'バイト')
