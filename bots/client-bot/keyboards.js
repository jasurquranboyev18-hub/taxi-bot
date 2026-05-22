// bots/client-bot/keyboards.js
'use strict';

const { Keyboard, InlineKeyboard } = require('grammy');

function mainMenu() {
  return new Keyboard()
    .text('🚕 Taxi chaqirish').text('👥 Do\'stlarni taklif qilish').row()
    .text('🎁 Bonus').text('📞 Admin bilan aloqa').row()
    .text('📷 Instagram sahifasi')
    .resized()
    .oneTime(false);
}

function requestPhone() {
  return new Keyboard()
    .requestContact('📱 Raqamni yuborish')
    .resized()
    .oneTime(true);
}

function requestLocation() {
  return new Keyboard()
    .requestLocation('📍 Lokatsiyamni yuborish').row()
    .text('🔙 Orqaga')
    .resized()
    .oneTime(true);
}

function cancelBtn() {
  return new Keyboard()
    .text('❌ Bekor qilish')
    .resized()
    .oneTime(true);
}

function cancelOrderBtn(orderId) {
  return new InlineKeyboard()
    .text('❌ Buyurtmani bekor qilish', `cancel:${orderId}`);
}

function shareReferralBtn(link) {
  return new InlineKeyboard()
    .url('🔗 Havolani ulashish', `https://t.me/share/url?url=${encodeURIComponent(link)}`);
}

function instagramBtn(url) {
  return new InlineKeyboard().url('📷 Instagram', url);
}

function adminContactBtn() {
  return new InlineKeyboard().url('✉️ Admin', 'https://t.me/' + (process.env.ADMIN_USERNAME || 'admin'));
}

module.exports = {
  mainMenu,
  requestPhone,
  requestLocation,
  cancelBtn,
  cancelOrderBtn,
  shareReferralBtn,
  instagramBtn,
  adminContactBtn,
};
