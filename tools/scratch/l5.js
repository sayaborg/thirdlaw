module.exports = ({ T, frames, sel, vm, ctx }) => { const names = vm.runInContext('LS.names', ctx); sel(201 + names.indexOf('5')); frames(30); const w = T.w(), s = w.ls; w.ghost = 1;
  const e = { type: 'lyflyally', art: 'lyu_flyally', mirR: 1, ls: 1, ly: 1, ext: true, ally: 1, x: w.m.x - 2, y: w.m.y, hp: 3, hp0: 3, hb: S.pxBoxes([1.4, 1.4], 1), vx: 1.5, vy: -0.03, t: 0 }; w.enemies.push(e);
  const n0 = w.shots.length; let fired = 0; for (let k = 0; k < 300; k++) { const b = w.shots.length; frames(1); if (w.shots.length > b) fired++; }
  console.log('alive', e.hp > 0, 'pt', e.pt, 'pdir', e.pdir, 'fired-frames', fired); };
