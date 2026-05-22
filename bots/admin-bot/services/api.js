// bots/admin-bot/services/api.js
'use strict';

const axios = require('axios');

const BASE_URL = process.env.API_BASE_URL || 'http://localhost:3000/api/v1';
const HEADERS = {
  'X-Bot-Secret': process.env.BOT_API_SECRET || '',
  'Content-Type': 'application/json',
};

const http = axios.create({ baseURL: BASE_URL, headers: HEADERS, timeout: 10000 });

async function adminCreateDriver({ driverCode, fullName, password, carModel, carNumber, carColor, initialBalance }) {
  const { data } = await http.post('/drivers/admin/create', {
    driver_code: driverCode,
    full_name: fullName,
    password,
    car_model: carModel || '',
    car_number: carNumber || '',
    car_color: carColor || '',
    initial_balance: initialBalance || 0,
  });
  return data;
}

async function adminListDrivers() {
  const { data } = await http.get('/drivers/admin/list');
  return data;
}

async function adminBlockDriver(driverCode, action) {
  const { data } = await http.post('/drivers/admin/block', { driver_code: driverCode, action });
  return data;
}

async function adminAdjustWallet(driverCode, action, amount, note) {
  const { data } = await http.post('/wallets/admin/adjust', {
    driver_code: driverCode,
    action,
    amount,
    note,
  });
  return data;
}

async function adminStats(date) {
  const params = date ? `?date=${date}` : '';
  const { data } = await http.get(`/drivers/admin/stats${params}`);
  return data;
}

module.exports = {
  adminCreateDriver,
  adminListDrivers,
  adminBlockDriver,
  adminAdjustWallet,
  adminStats,
};
