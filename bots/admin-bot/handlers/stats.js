// bots/admin-bot/handlers/stats.js
'use strict';

const api = require('../services/api');
const keyboards = require('../keyboards');

async function handleStats(ctx) {
  const today = new Date().toISOString().slice(0, 10);
  try {
    const data = await api.adminStats(today);
    await ctx.reply(
      `📊 <b>Bugungi statistika</b> — ${today}\n\n` +
      `📦 Buyurtmalar: <b>${data.orderCount || 0} ta</b>\n` +
      `💵 Jami daromad: <b>${(data.totalRevenue || 0).toLocaleString('uz-UZ')} UZS</b>\n` +
      `💸 Komissiya: <b>${(data.totalCommission || 0).toLocaleString('uz-UZ')} UZS</b>`,
      { parse_mode: 'HTML', reply_markup: keyboards.adminMenu() }
    );
  } catch (err) {
    await ctx.reply('❌ Statistikani olishda xato: ' + err.message);
  }
}

module.exports = { handleStats };
