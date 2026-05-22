// bots/admin-bot/handlers/block.js
'use strict';

const api = require('../services/api');
const keyboards = require('../keyboards');

async function handleBlock(ctx) {
  const code = (ctx.match || '').trim();
  if (!code) return ctx.reply('❌ Format: /block [kod]\nMasalan: /block 001');

  try {
    await api.adminBlockDriver(code, 'block');
    await ctx.reply(`🚫 <b>#${code}</b> haydovchi bloklandi.`, {
      parse_mode: 'HTML',
      reply_markup: keyboards.adminMenu(),
    });
  } catch (err) {
    const msg = err.response?.data?.message || err.message;
    await ctx.reply(`❌ Xato: ${msg}`);
  }
}

async function handleUnblock(ctx) {
  const code = (ctx.match || '').trim();
  if (!code) return ctx.reply('❌ Format: /unblock [kod]\nMasalan: /unblock 001');

  try {
    await api.adminBlockDriver(code, 'unblock');
    await ctx.reply(`✅ <b>#${code}</b> blokdan chiqarildi.`, {
      parse_mode: 'HTML',
      reply_markup: keyboards.adminMenu(),
    });
  } catch (err) {
    const msg = err.response?.data?.message || err.message;
    await ctx.reply(`❌ Xato: ${msg}`);
  }
}

module.exports = { handleBlock, handleUnblock };
