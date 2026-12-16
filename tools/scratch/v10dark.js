module.exports = ({ T, frames, shot, sel, key }) => { sel(110); frames(60); shot('dark'); T.w().m.aim = 1.0; frames(1); shot('darkup'); };
