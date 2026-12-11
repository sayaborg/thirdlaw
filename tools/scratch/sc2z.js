module.exports = ({ frames, key, shot, sel }) => { for (const n of [121,122,123,126]) { sel(n); frames(150); shot('z'+n); } };
