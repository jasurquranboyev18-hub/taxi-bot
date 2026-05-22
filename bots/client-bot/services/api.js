// bots/client-bot/services/api.js
'use strict';

const axios = require('axios');

const BASE_URL = process.env.API_BASE_URL || 'http://localhost:3000/api/v1';
const HEADERS = {
  'X-Bot-Secret': process.env.BOT_API_SECRET || '',
  'Content-Type': 'application/json',
};

const http = axios.create({ baseURL: BASE_URL, headers: HEADERS, timeout: 10000 });

async function getClient(telegramId) {
  try {
    const { data } = await http.get(`/clients/${telegramId}`);
    return data.found ? data : null;
  } catch {
    return null;
  }
}

async function register({ telegramId, telegramUsername, fullName, phone, extraPhone, refCode }) {
  const { data } = await http.post('/clients/register', {
    telegram_id: telegramId,
    telegram_username: telegramUsername || '',
    full_name: fullName || '',
    phone,
    extra_phone: extraPhone,
    ref_code: refCode,
  });
  return data;
}

async function createOrder({ telegramId, pickupLat, pickupLon, pickupAddress }) {
  const { data } = await http.post('/orders/bot/create', {
    telegram_id: telegramId,
    pickup_lat: pickupLat,
    pickup_lon: pickupLon,
    pickup_address: pickupAddress || '',
  });
  return data;
}

async function getActiveOrder(telegramId) {
  try {
    const { data } = await http.get(`/orders/bot/active/${telegramId}`);
    return data.found ? data : null;
  } catch {
    return null;
  }
}

async function cancelOrder({ telegramId, orderId }) {
  const { data } = await http.post('/orders/bot/cancel', {
    telegram_id: telegramId,
    order_id: orderId,
  });
  return data;
}

module.exports = { getClient, register, createOrder, getActiveOrder, cancelOrder };
