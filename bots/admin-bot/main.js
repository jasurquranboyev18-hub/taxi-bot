// bots/admin-bot/main.js
'use strict';

require('dotenv').config();
const { Bot, GrammyError, HttpError } = require('grammy');
const api = require('./services/api');
const { handleAddDriver, handleDrivers } = require('./handlers/drivers');
const { handleCredit, handleDebit, handleBalance } = require('./handlers/wallets');
const { handleBlock, handleUnblock } = require('./handlers/block');
const { handleStats } = require('./handlers/stats');
const keyboards = require('./keyboards');

const token = process.env.ADMIN_BOT_TOKEN;
if (!token) {
  console.error('❌ ADMIN_BOT_TOKEN .env faylda topilmadi!');
  process.exit(1);
}

const ADMIN_ID = parseInt(process.env.ADMIN_TELEGRAM_ID || '0');
if (!ADMIN_ID) {
  console.error('❌ ADMIN_TELEGRAM_ID .env faylda topilmadi!');
  process.exit(1);
}

const bot = new Bot(token);

// ── Admin tekshiruvi ──────────────────────────────────────────
function adminOnly(handler) {
  return async (ctx) => {
    if (ctx.from?.id !== ADMIN_ID) {
      return ctx.reply('🚫 Bu bot faqat admin uchun!');
    }
    return handler(ctx);
  };
}

// ── /start ────────────────────────────────────────────────────
bot.command('start', adminOnly(async (ctx) => {
  await ctx.reply(
    '👋 <b>Admin Boshqaruv Paneli</b>\n\n' +
    '📋 <b>Buyruqlar:</b>\n\n' +
    '👷 <b>Haydovchilar:</b>\n' +
    '/adddriver — Yangi haydovchi qo\'shish\n' +
    '/drivers — Barcha haydovchilar\n\n' +
    '💰 <b>Balans:</b>\n' +
    '/credit [kod] [summa] [izoh] — Balans qo\'shish\n' +
    '/debit [kod] [summa] [izoh] — Balans ayirish\n' +
    '/balance [kod] — Balansni ko\'rish\n\n' +
    '🔒 <b>Boshqaruv:</b>\n' +
    '/block [kod] — Haydovchini bloklash\n' +
    '/unblock [kod] — Blokdan chiqarish\n\n' +
    '📊 /stats — Bugungi statistika\n' +
    '/cancel — Jarayonni bekor qilish',
    { parse_mode: 'HTML', reply_markup: keyboards.adminMenu() }
  );
}));

// ── Haydovchi qo'shish (interaktiv) ──────────────────────────
const pendingAddDriver = new Map(); // chatId → step & data

bot.command('adddriver', adminOnly(async (ctx) => {
  pendingAddDriver.set(ctx.chat.id, { step: 'code', data: {} });
  await ctx.reply(
    '👷 <b>Yangi haydovchi qo\'shish</b>\n\n' +
    '1️⃣ Haydovchi kodi (3 ta raqam, masalan: 001):',
    { parse_mode: 'HTML', reply_markup: keyboards.cancelKb() }
  );
}));

// ── /drivers ─────────────────────────────────────────────────
bot.command('drivers', adminOnly(handleDrivers));

// ── /credit ──────────────────────────────────────────────────
bot.command('credit', adminOnly(handleCredit));

// ── /debit ───────────────────────────────────────────────────
bot.command('debit', adminOnly(handleDebit));

// ── /balance ─────────────────────────────────────────────────
bot.command('balance', adminOnly(handleBalance));

// ── /block ───────────────────────────────────────────────────
bot.command('block', adminOnly(handleBlock));

// ── /unblock ─────────────────────────────────────────────────
bot.command('unblock', adminOnly(handleUnblock));

// ── /stats ───────────────────────────────────────────────────
bot.command('stats', adminOnly(handleStats));

// ── /cancel ──────────────────────────────────────────────────
bot.command('cancel', adminOnly(async (ctx) => {
  pendingAddDriver.delete(ctx.chat.id);
  await ctx.reply('❌ Bekor qilindi.', { reply_markup: keyboards.adminMenu() });
}));

// ── Menyu tugmalari ───────────────────────────────────────────
bot.hears('📊 Statistika', adminOnly(handleStats));
bot.hears('👷 Haydovchilar', adminOnly(handleDrivers));
bot.hears('❌ Bekor qilish', adminOnly(async (ctx) => {
  pendingAddDriver.delete(ctx.chat.id);
  await ctx.reply('❌ Bekor qilindi.', { reply_markup: keyboards.adminMenu() });
}));

// ── Multi-step adddriver handler ──────────────────────────────
bot.on('message:text', adminOnly(async (ctx) => {
  if (ctx.from.id !== ADMIN_ID) return;
  const state = pendingAddDriver.get(ctx.chat.id);
  if (!state) return;

  const text = ctx.message.text.trim();

  if (text === '❌ Bekor qilish' || text === '/cancel') {
    pendingAddDriver.delete(ctx.chat.id);
    return ctx.reply('❌ Bekor qilindi.', { reply_markup: keyboards.adminMenu() });
  }

  if (text === '⏭ O\'tkazib yuborish') {
    // Optional fieldlar uchun
    if (state.step === 'car_model') { state.data.carModel = ''; state.step = 'car_number'; }
    else if (state.step === 'car_number') { state.data.carNumber = ''; state.step = 'car_color'; }
    else if (state.step === 'car_color') { state.data.carColor = ''; state.step = 'balance'; }
    else if (state.step === 'balance') { state.data.initialBalance = 0; state.step = 'confirm'; }
    return showNextStep(ctx, state);
  }

  switch (state.step) {
    case 'code':
      if (!/^\d{3}$/.test(text)) {
        return ctx.reply('❌ Kod aynan 3 ta raqam bo\'lishi kerak (masalan: 001)');
      }
      state.data.driverCode = text;
      state.step = 'name';
      await ctx.reply('2️⃣ Haydovchi to\'liq ismi:');
      break;

    case 'name':
      if (text.length < 3) return ctx.reply('❌ Ism kamida 3 ta harf bo\'lsin');
      state.data.fullName = text;
      state.step = 'password';
      await ctx.reply('3️⃣ Parol (aynan 6 ta belgi):');
      break;

    case 'password':
      if (text.length !== 6) return ctx.reply('❌ Parol aynan 6 ta belgi bo\'lishi kerak');
      state.data.password = text;
      state.step = 'car_model';
      await ctx.reply('4️⃣ Avtomobil modeli (masalan: Nexia 3):', { reply_markup: keyboards.skipKb() });
      break;

    case 'car_model':
      state.data.carModel = text;
      state.step = 'car_number';
      await ctx.reply('5️⃣ Davlat raqami (masalan: 01A123BC):', { reply_markup: keyboards.skipKb() });
      break;

    case 'car_number':
      state.data.carNumber = text;
      state.step = 'car_color';
      await ctx.reply('6️⃣ Rang (masalan: Oq):', { reply_markup: keyboards.skipKb() });
      break;

    case 'car_color':
      state.data.carColor = text;
      state.step = 'balance';
      await ctx.reply('7️⃣ Boshlang\'ich balans (UZS, 0 bo\'lsa 0 yozing):', { reply_markup: keyboards.skipKb() });
      break;

    case 'balance': {
      const bal = parseFloat(text.replace(/\s+/g, '').replace(',', '.'));
      if (isNaN(bal) || bal < 0) return ctx.reply('❌ To\'g\'ri summa kiriting');
      state.data.initialBalance = bal;
      state.step = 'confirm';
      await ctx.reply(
        '✅ <b>Ma\'lumotlarni tekshiring:</b>\n\n' +
        `📋 Kod: <b>${state.data.driverCode}</b>\n` +
        `👤 Ism: <b>${state.data.fullName}</b>\n` +
        `🔑 Parol: <b>${state.data.password}</b>\n` +
        `🚗 Avtomobil: <b>${state.data.carModel || '—'}</b>\n` +
        `🔢 Raqam: <b>${state.data.carNumber || '—'}</b>\n` +
        `🎨 Rang: <b>${state.data.carColor || '—'}</b>\n` +
        `💰 Balans: <b>${state.data.initialBalance.toLocaleString('uz-UZ')} UZS</b>`,
        { parse_mode: 'HTML', reply_markup: keyboards.confirmKb() }
      );
      break;
    }

    case 'confirm':
      if (text === '✅ Ha, yaratish') {
        pendingAddDriver.delete(ctx.chat.id);
        try {
          const result = await api.adminCreateDriver(state.data);
          await ctx.reply(
            `✅ <b>Haydovchi muvaffaqiyatli yaratildi!</b>\n\n` +
            `📋 Kod: <b>#${result.driverCode}</b>\n` +
            `👤 Ism: <b>${result.fullName}</b>\n` +
            `🚗 Avtomobil: <b>${result.carModel || '—'}</b>\n` +
            `🔑 Parol: <b>${result.password}</b>\n` +
            `💰 Balans: <b>${result.balance.toLocaleString('uz-UZ')} UZS</b>`,
            { parse_mode: 'HTML', reply_markup: keyboards.adminMenu() }
          );
        } catch (err) {
          const msg = err.response?.data?.message || err.message;
          await ctx.reply(`❌ Xato: ${msg}`, { reply_markup: keyboards.adminMenu() });
        }
      } else {
        pendingAddDriver.delete(ctx.chat.id);
        await ctx.reply('❌ Bekor qilindi.', { reply_markup: keyboards.adminMenu() });
      }
      break;
  }
}));

async function showNextStep(ctx, state) {
  const steps = {
    car_number: '5️⃣ Davlat raqami (masalan: 01A123BC):',
    car_color: '6️⃣ Rang (masalan: Oq):',
    balance: '7️⃣ Boshlang\'ich balans (UZS):',
  };
  if (steps[state.step]) {
    await ctx.reply(steps[state.step], { reply_markup: keyboards.skipKb() });
  }
}

// ── Xato boshqaruvi ───────────────────────────────────────────
bot.catch((err) => {
  console.error('Admin bot xatosi:', err.error);
});

// ── Ishga tushirish ───────────────────────────────────────────
console.log('🤖 Admin boti ishga tushmoqda...');
bot.start({
  onStart: (info) => console.log(`✅ Admin @${info.username} boti ishga tushdi`),
});
