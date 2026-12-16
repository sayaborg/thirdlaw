module.exports = ({ frames, shot, sel, vm, ctx, T }) => {
  const names = vm.runInContext('LS.names', ctx); const n = k => 201 + names.indexOf(k);
  sel(n('4c')); frames(10); vm.runInContext('TL_TEST.w().ls.clear = true', ctx); frames(60 * 5); console.log('4c の成功のあと：面の番号', T.stage(), '場面', vm.runInContext('TL_TEST.w().ls.name', ctx));
  sel(7); frames(10); vm.runInContext('TL_TEST.w().l1.clear = true', ctx); frames(60 * 5); console.log('1 面目の成功のあと：面の番号', T.stage(), '場面', vm.runInContext('TL_TEST.w().ls && TL_TEST.w().ls.name', ctx)); console.log('文：', ctx.document.getElementById('msg').textContent);
  sel(n('8c')); frames(10); vm.runInContext('TL_TEST.w().ls.clear = true', ctx); frames(60 * 5); console.log('8c の成功のあと：面の番号', T.stage());
};
