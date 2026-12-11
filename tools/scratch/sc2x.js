module.exports = ({ frames, key, shot, sel }) => { for (const n of [121,122,123,124,125,126,127]) { sel(n); frames(150); shot('l2_'+n+'_a'); } };
