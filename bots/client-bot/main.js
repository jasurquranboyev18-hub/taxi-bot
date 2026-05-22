// bots/client-bot/main.js
'use strict';

require('dotenv').config();
const { Bot, session, GrammyError, HttpError } = require('grammy');
const { conversations, createConversation } = require('@grammyjs/conversations');

const api = require('./services/api');
const keyboards = require('./keyboards');
const { registerConversation } = require('./handlers/registration');
const { orderConversation, handleCancelOrder } = require('./handlers/order');
const { handleMenu } = require('./handlers/menu');

const token = process.env.CLIENT_BOT_TOKEN;
if (!token) {
  console.error('❌ CLIENT_BOT_TOKEN .env faylda topilmadi!');
  process.exit(1);
}

const bot = new Bot(token);

// Session & Conversations
bot.use(session({ initial: () => ({}) }));
bot.use(conversations());
bot.use(createConversation(registerConversation, 'register'));
bot.use(createConversation(orderConversation, 'order'));

// ── /start ────────────────────────────────────────────────────
bot.command('start', async (ctx) => {
  const tgId = ctx.from.id;
  const args = ctx.match;

  const client = await api.getClient(tgId);
  if (client) {
    return ctx.reply(
      `👋 Xush kelibsiz, <b>${client.fullName || ctx.from.first_name}</b>!\n\nTaxi chaqirish uchun tugmani bosing:`,
      { parse_mode: 'HTML', reply_markup: keyboards.mainMenu() }
    );
  }

  // Referral kodni saqlash
  if (args) {
    ctx.session.refCode = args;
  }

  await ctx.conversation.enter('register');
});

// ── Menyular ──────────────────────────────────────────────────
bot.hears('🚕 Taxi chaqirish', async (ctx) => {
  const client = await api.getClient(ctx.from.id);
  if (!client) return ctx.reply('❌ Avval /start orqali ro\'yxatdan o\'ting');

  if (client.isBlocked) {
    const until = (client.blockedUntil || '').toString().slice(0, 10);
    return ctx.reply(`🚫 Siz <b>${until}</b> gacha bloklangansiz.`, { parse_mode: 'HTML' });
  }

  const active = await api.getActiveOrder(ctx.from.id);
  if (active) {
    const labels = {
      SEARCHING: '🔍 Haydovchi qidirilmoqda',
      ACCEPTED: '✅ Haydovchi topildi',
      WAITING: '⏳ Haydovchi kutmoqda',
      IN_PROGRESS: '🚗 Yo\'lda',
    };
    return ctx.reply(
      `⚠️ Sizda faol buyurtma bor.\n<b>Holat:</b> ${labels[active.status] || active.status}`,
      { parse_mode: 'HTML', reply_markup: keyboards.cancelOrderBtn(active.id) }
    );
  }

  await ctx.conversation.enter('order');
});

bot.hears('👥 Do\'stlarni taklif qilish', async (ctx) => {
  const client = await api.getClient(ctx.from.id);
  if (!client) return ctx.reply('❌ Avval /start orqali ro\'yxatdan o\'ting');
  const botInfo = await bot.api.getMe();
  const link = `https://t.me/${botInfo.username}?start=${client.referralCode}`;
  return ctx.reply(
    `🎁 <b>Referral Dasturi</b>\n\nDo'stingizni taklif qiling va <b>${process.env.REFERRAL_REWARD_POINTS || 1000} ball</b> oling!\n\n🔗 Sizning havolangiz:\n<code>${link}</code>`,
    { parse_mode: 'HTML', reply_markup: keyboards.shareReferralBtn(link) }
  );
});

bot.hears('🎁 Bonus', async (ctx) => {
  const client = await api.getClient(ctx.from.id);
  if (!client) return ctx.reply('❌ Avval /start orqali ro\'yxatdan o\'ting');
  return ctx.reply(
    `🎁 <b>Bonus Balansingiz</b>\n\n💰 Balans: <b>${client.bonusBalance || 0} ball</b>`,
    { parse_mode: 'HTML' }
  );
});

bot.hears('📞 Admin bilan aloqa', async (ctx) => {
  return ctx.reply(
    '📞 <b>Admin bilan bog\'lanish</b>\n\nSavollaringiz bo\'lsa, quyidagi havolaga yozing:',
    { parse_mode: 'HTML', reply_markup: keyboards.adminContactBtn() }
  );
});

bot.hears('📷 Instagram sahifasi', async (ctx) => {
  const url = process.env.INSTAGRAM_URL || 'https://instagram.com';
  return ctx.reply('📷 Instagram sahifamizga tashrif buyuring:', {
    reply_markup: keyboards.instagramBtn(url),
  });
});

// ── Buyurtmani bekor qilish (inline button) ──────────────────
bot.callbackQuery(/^cancel:(.+)/, async (ctx) => {
  const orderId = ctx.match[1];
  await handleCancelOrder(ctx, orderId);
});

// ── Xato boshqaruvi ───────────────────────────────────────────
bot.catch((err) => {
  const { ctx } = err;
  console.error(`Bot xatosi [${ctx.from?.id}]:`, err.error);
  if (err.error instanceof GrammyError) {
    console.error('Grammy xatosi:', err.error.description);
  } else if (err.error instanceof HttpError) {
    console.error('HTTP xatosi:', err.error);
  }
});

// ── Ishga tushirish ───────────────────────────────────────────
console.log('🤖 Mijoz boti ishga tushmoqda...');
bot.start({
  onStart: (info) => console.log(`✅ @${info.username} boti ishga tushdi`),
});
