module.exports = ({ T, frames, key, shot, sel }) => { for (const n of [121, 122, 124]) { sel(n); frames(90); shot('g' + n); } };
