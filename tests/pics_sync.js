// 組み立てた HTML をブラウザなしで動かす道具（page_vm.js・page_smoke.js・tools/render_shots.js）のための、絵の束の読み口。src/pics.js が使う物（fetch・Blob・URL・Image）を、その場で答える形にする
//  picsSync(HTML のファイルの道, Image) → vm へ足す名前。Image を渡さなければ、どの絵も 64×64
const fs = require('fs'), path = require('path');
const now = v => ({ then: f => { const r = f(v); return r && r.then ? r : now(r); }, catch() { return this; } });
class Flat { constructor() { this.width = 0; this.height = 0; } set src(v) { this._src = v; this.width = this.height = 64; if (this.onload) this.onload(); } get src() { return this._src; } }
module.exports = (file, Image = Flat) => ({ Image, TextDecoder, DataView, Uint8Array, Blob: class { constructor(parts) { this.data = Buffer.from(parts[0]); } }, URL: { createObjectURL: b => b.data, revokeObjectURL() {} },
  fetch: url => { const f = path.join(path.dirname(file), url.split('?')[0]), ok = fs.existsSync(f), b = ok && fs.readFileSync(f); return now({ ok, status: ok ? 200 : 404, arrayBuffer: () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }); } });
