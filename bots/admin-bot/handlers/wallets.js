// bots/admin-bot/handlers/wallets.js
'use strict';

const api = require('../services/api');
const keyboards = require('../keyboards');

/**
 * /credit [kod] [summa] [izoh]
 */
async function handleCredit(ctx) {
  const args = (ctx.match || '').trim().split(/\s+/);
  if (args.length < 2 || !args[0]) {
    return ctx.reply(
      '❌ Format: /credit [kod] [summa] [izoh]\nMasalan: /credit 001 50000 Oylik to\'lov'
    );
  }
  const [code, amtStr, ...noteArr] = args;
  const amount = parseFloat(amtStr.replace(',', '.'));
  if (isNaN(amount) || amount <= 0) return ctx.reply('❌ To\'g\'ri summa kiriting');

  const note = noteArr.join(' ') || 'Admin kirim';
  try {
    const res = await api.adminAdjustWallet(code, 'credit', amount, note);
    await ctx.reply(
      `✅ <b>#${code}</b> ga <b>${amount.toLocaleString('uz-UZ')} UZS</b> qo\'shildi.\n` +
      `💰 Yangi balans: <b>${res.newBalance.toLocaleString('uz-UZ')} UZS</b>`,
      { parse_mode: 'HTML', reply_markup: keyboards.adminMenu() }
    );
  } catch (err) {
    const msg = err.response?.data?.message || err.message;
    await ctx.reply(`❌ Xato: ${msg}`);
  }
}

/**
 * /debit [kod] [summa] [izoh]
 */
async function handleDebit(ctx) {
  const args = (ctx.match || '').trim().split(/\s+/);
  if (args.length < 2 || !args[0]) {
    return ctx.reply(
      '❌ Format: /debit [kod] [summa] [izoh]\nMasalan: /debit 001 10000 Jarima'
    );
  }
  const [code, amtStr, ...noteArr] = args;
  const amount = parseFloat(amtStr.replace(',', '.'));
  if (isNaN(amount) || amount <= 0) return ctx.reply('❌ To\'g\'ri summa kiriting');

  const note = noteArr.join(' ') || 'Admin chiqim';
  try {
    const res = await api.adminAdjustWallet(code, 'debit', amount, note);
    await ctx.reply(
      `✅ <b>#${code}</b> dan <b>${amount.toLocaleString('uz-UZ')} UZS</b> ayirildi.\n` +
      `💰 Yangi balans: <b>${res.newBalance.toLocaleString('uz-UZ')} UZS</b>`,
      { parse_mode: 'HTML', reply_markup: keyboards.adminMenu() }
    );
  } catch (err) {
    const msg = err.response?.data?.message || err.message;
    await ctx.reply(`❌ Xato: ${msg}`);
  }
}

/**
 * /balance [kod]
 */
async function handleBalance(ctx) {
  const code = (ctx.match || '').trim();
  if (!code) return ctx.reply('❌ Format: /balance [kod]\nMasalan: /balance 001');

  try {
    const { drivers } = await api.adminListDrivers();
    const driver = drivers.find((d) => d.driverCode === code);
    if (!driver) return ctx.reply(`❌ #${code} haydovchi topilmadi.`);

    const st = driver.status === 'ONLINE' ? '🟢 Online' : '⚫ Offline';
    const bl = driver.isBlocked ? '🚫 Bloklangan' : '✅ Faol';
    await ctx.reply(
      `💰 <b>Haydovchi #${code}</b>\n\n` +
      `👤 ${driver.fullName}\n` +
      `🚗 ${driver.carModel || '—'} • ${driver.carNumber || '—'}\n` +
      `📡 ${st} | ${bl}\n\n` +
      `💰 Balans: <b>${(driver.balance || 0).toLocaleString('uz-UZ')} UZS</b>`,
      { parse_mode: 'HTML', reply_markup: keyboards.adminMenu() }
    );
  } catch (err) {
    await ctx.reply('❌ Ma\'lumot olishda xato: ' + err.message);
  }
}

module.exports = { handleCredit, handleDebit, handleBalance };
