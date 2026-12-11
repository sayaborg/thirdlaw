module.exports = ({ frames, shot, sel, vm, ctx }) => {
  sel(105); frames(400); shot('v5_fight'); vm.runInContext('TL_TEST.w().vs.clock = 2399', ctx); frames(330); shot('v5_deck');
  sel(106); frames(700); shot('v6_duel');
};
