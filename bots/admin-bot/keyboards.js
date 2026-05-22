// bots/admin-bot/keyboards.js
'use strict';

const { Keyboard } = require('grammy');

function adminMenu() {
  return new Keyboard()
    .text('📊 Statistika').text('👷 Haydovchilar').row()
    .text('➕ Haydovchi qo\'shish').row()
    .resized();
}

function skipKb() {
  return new Keyboard()
    .text('⏭ O\'tkazib yuborish').text('❌ Bekor qilish').row()
    .resized()
    .oneTime(true);
}

function confirmKb() {
  return new Keyboard()
    .text('✅ Ha, yaratish').text('❌ Yo\'q, bekor').row()
    .resized()
    .oneTime(true);
}

function cancelKb() {
  return new Keyboard()
    .text('❌ Bekor qilish')
    .resized()
    .oneTime(true);
}

module.exports = { adminMenu, skipKb, confirmKb, cancelKb };
