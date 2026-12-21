const readPrice = (key, fallback) => {
  const value = Number(process.env[key]);
  return Number.isSafeInteger(value) && value > 0 ? value : fallback;
};

export const cruxnoirConfig = Object.freeze({
  name: process.env.CRUXNOIR_NAME || 'CruxNoir',
  tagline: process.env.CRUXNOIR_TAGLINE || 'Монголын Counter Strike-2 Community',
  inviteUrl: process.env.CRUXNOIR_INVITE_URL || null,
  websiteUrl: process.env.CRUXNOIR_WEBSITE_URL || null,
  accentColor: Number.parseInt((process.env.CRUXNOIR_COLOR || '#E53935').replace('#', ''), 16),
  timezone: process.env.CRUXNOIR_TIMEZONE || 'Asia/Ulaanbaatar',
  vipPackages: Object.freeze({
    vip: { name: 'VIP', price: readPrice('CRUXNOIR_VIP_PRICE', 350000), roleId: process.env.CRUXNOIR_VIP_ROLE_ID || null },
    noble: { name: 'EMPEROR', price: readPrice('CRUXNOIR_NOBLE_PRICE', 20000), roleId: process.env.CRUXNOIR_NOBLE_ROLE_ID || null },
    boss: { name: 'BOSS', price: readPrice('CRUXNOIR_BOSS_PRICE', 30000), roleId: process.env.CRUXNOIR_BOSS_ROLE_ID || null },
  }),
});
export const mnNumber = (value) => new Intl.NumberFormat('mn-MN').format(Number(value) || 0);
export const discordTime = (date, style='R') => `<t:${Math.floor(new Date(date).getTime()/1000)}:${style}>`;
