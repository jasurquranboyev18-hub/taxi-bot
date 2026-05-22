// bots/client-bot/handlers/order.js
'use strict';

const keyboards = require('../keyboards');
const api = require('../services/api');

/**
 * Buyurtma berish conversation
 */
async function orderConversation(conversation, ctx) {
  await ctx.reply(
    '📍 <b>Lokatsiyangizni yuboring:</b>\n\nGPS tugmasini bosing yoki orqaga qayting.',
    { parse_mode: 'HTML', reply_markup: keyboards.requestLocation() }
  );

  const locMsg = await conversation.wait();

  if (locMsg.message?.text === '🔙 Orqaga') {
    await ctx.reply('Asosiy menyu:', { reply_markup: keyboards.mainMenu() });
    return;
  }

  if (!locMsg.message?.location) {
    await ctx.reply('❌ Lokatsiya yuborilmadi. Qayta urinib ko\'ring.', {
      reply_markup: keyboards.mainMenu(),
    });
    return;
  }

  const { latitude, longitude } = locMsg.message.location;

  await ctx.reply('🔍 Buyurtma yaratilmoqda...', { reply_markup: { remove_keyboard: true } });

  try {
    const order = await api.createOrder({
      telegramId: ctx.from.id,
      pickupLat: latitude,
      pickupLon: longitude,
    });

    await ctx.reply(
      `🔍 <b>Haydovchi qidirilmoqda...</b>\n\n` +
      `Haydovchi topilganda sizga xabar beramiz.\n` +
      `📋 Buyurtma: <code>${order.id.slice(0, 8)}…</code>`,
      {
        parse_mode: 'HTML',
        reply_markup: keyboards.cancelOrderBtn(order.id),
      }
    );
  } catch (err) {
    const errorData = err.response?.data;
    if (errorData?.error === 'ACTIVE_ORDER_EXISTS') {
      await ctx.reply('⚠️ Sizda allaqachon faol buyurtma mavjud.', {
        reply_markup: keyboards.mainMenu(),
      });
    } else if (errorData?.error === 'CLIENT_BLOCKED') {
      await ctx.reply('🚫 Siz vaqtincha bloklangansiz.', {
        reply_markup: keyboards.mainMenu(),
      });
    } else {
      console.error('Buyurtma xatosi:', err.message);
      await ctx.reply('❌ Xato yuz berdi. Qayta urinib ko\'ring.', {
        reply_markup: keyboards.mainMenu(),
      });
    }
  }
}

async function handleCancelOrder(ctx, orderId) {
  try {
    await api.cancelOrder({ telegramId: ctx.from.id, orderId });
    await ctx.editMessageText('✅ Buyurtma bekor qilindi.');
    await ctx.reply('Asosiy menyu:', { reply_markup: keyboards.mainMenu() });
  } catch (err) {
    const msg = err.response?.data?.message || 'Bekor qilib bo\'lmadi';
    await ctx.answerCallbackQuery({ text: `❌ ${msg}`, show_alert: true });
  }
  await ctx.answerCallbackQuery();
}

module.exports = { orderConversation, handleCancelOrder };
