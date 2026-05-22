// bots/client-bot/handlers/registration.js
'use strict';

const keyboards = require('../keyboards');
const api = require('../services/api');

/**
 * Ro'yxatdan o'tish conversation (grammY conversations plugin)
 */
async function registerConversation(conversation, ctx) {
  // Telefon raqam so'rash
  await ctx.reply(
    '👋 <b>Salom! Taxi xizmatiga xush kelibsiz.</b>\n\n📱 Telefon raqamingizni yuboring:',
    { parse_mode: 'HTML', reply_markup: keyboards.requestPhone() }
  );

  let phone = null;
  let fullName = ctx.from.first_name + (ctx.from.last_name ? ' ' + ctx.from.last_name : '');

  // Telefon kutish (contact yoki text)
  while (!phone) {
    const phoneMsg = await conversation.wait();

    if (phoneMsg.message?.contact) {
      phone = phoneMsg.message.contact.phone_number;
      if (!phone.startsWith('+')) phone = '+' + phone;
    } else if (phoneMsg.message?.text) {
      const txt = phoneMsg.message.text.trim();
      if (txt === '❌ Bekor qilish') {
        await ctx.reply('❌ Bekor qilindi.', { reply_markup: { remove_keyboard: true } });
        return;
      }
      if (txt.length >= 7) {
        phone = txt;
      } else {
        await ctx.reply('❌ Noto\'g\'ri raqam. Qayta yuboring:');
      }
    }
  }

  // Qo'shimcha telefon
  await ctx.reply(
    '📱 <b>Qo\'shimcha telefon raqam kiriting</b>\n(yo\'q bo\'lsa <b>-</b> yozing):',
    { parse_mode: 'HTML', reply_markup: { remove_keyboard: true } }
  );

  const extraMsg = await conversation.wait();
  const extraText = extraMsg.message?.text?.trim() || '';
  const extraPhone = extraText === '-' ? '' : extraText;

  // API ga yuborish
  try {
    const refCode = conversation.session?.refCode || ctx.session?.refCode;
    const result = await api.register({
      telegramId: ctx.from.id,
      telegramUsername: ctx.from.username || '',
      fullName,
      phone,
      extraPhone,
      refCode,
    });

    await ctx.reply(
      `✅ <b>Ro'yxatdan o'tish muvaffaqiyatli!</b>\n\n` +
      `👤 Ismi: ${result.fullName || fullName}\n` +
      `📱 Tel: ${phone}\n\n` +
      `🎁 Referral kodingiz: <code>${result.referralCode}</code>\n\n` +
      `Taxi chaqirish uchun quyidagi tugmani bosing:`,
      { parse_mode: 'HTML', reply_markup: keyboards.mainMenu() }
    );
  } catch (err) {
    console.error('Ro\'yxat xatosi:', err.message);
    await ctx.reply(
      '❌ Xato yuz berdi. /start dan qayta urinib ko\'ring.',
      { reply_markup: { remove_keyboard: true } }
    );
  }
}

module.exports = { registerConversation };
