// bots/admin-bot/handlers/drivers.js
'use strict';

const api = require('../services/api');
const keyboards = require('../keyboards');

async function handleDrivers(ctx) {
  try {
    const { count, drivers } = await api.adminListDrivers();
    if (!count) return ctx.reply('📋 Hali haydovchilar yo\'q.');

    let msg = `👷 <b>Barcha haydovchilar (${count} ta)</b>\n\n`;
    for (const d of drivers) {
      const st = d.status === 'ONLINE' ? '🟢' : '⚫';
      const bl = d.isBlocked ? ' 🚫' : '';
      msg +=
        `${st} <b>#${d.driverCode}</b>${bl} — ${d.fullName}\n` +
        `🚗 ${d.carModel || '—'} ${d.carNumber || ''}\n` +
        `💰 ${(d.balance || 0).toLocaleString('uz-UZ')} UZS\n\n`;
    }

    // Telegram 4096 limit
    if (msg.length > 4000) {
      const chunks = msg.match(/.{1,4000}/gs) || [];
      for (const chunk of chunks) {
        await ctx.reply(chunk, { parse_mode: 'HTML' });
      }
    } else {
      await ctx.reply(msg, { parse_mode: 'HTML', reply_markup: keyboards.adminMenu() });
    }
  } catch (err) {
    await ctx.reply('❌ Ma\'lumot olishda xato: ' + err.message);
  }
}

// /adddriver — main.js ichida handle qilinadi (multi-step)
async function handleAddDriver(ctx) {
  // placeholder — main.js da boshqariladi
}

module.exports = { handleDrivers, handleAddDriver };
