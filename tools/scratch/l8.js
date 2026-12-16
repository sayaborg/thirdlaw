module.exports = ({ T, frames, sel, vm, ctx }) => { const names = vm.runInContext('LS.names', ctx); const out = [];
  for (const nm of names) { sel(201 + names.indexOf(nm)); const w = T.w(); w.ghost = 1; let zg = 0; for (let k = 0; k < 150; k++) { frames(10); zg = Math.max(zg, w.enemies.filter(e => e.hp > 0 && /^lyzg|lyallyd/.test(e.type) || e.type === 'lyzg').length); } out.push(nm + ':' + zg); }
  console.log(out.join(' ')); };
