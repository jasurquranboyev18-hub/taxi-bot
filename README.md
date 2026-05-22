# 🚕 Taxi Dispatch — NestJS Backend + 2 Telegram Bot

**Stack:** NestJS · Prisma ORM · PostgreSQL · grammY (Telegram) · Docker

---

## ⚡ Tezkor Ishga Tushirish

### 1. Loyihani oching
```bash
cd taxi-nestjs
```

### 2. `.env` faylini yarating
```bash
cp .env.example .env
```

`.env` faylida **faqat shu maydonlarni** to'ldiring:
| Maydon | Tavsif |
|---|---|
| `DATABASE_URL` | PostgreSQL URL |
| `CLIENT_BOT_TOKEN` | Mijoz boti token (@BotFather) |
| `ADMIN_BOT_TOKEN` | Admin boti token (@BotFather) |
| `ADMIN_TELEGRAM_ID` | Sizning Telegram ID raqamingiz |
| `JWT_SECRET` | 50+ belgili tasodifiy matn |
| `BOT_API_SECRET` | Tasodifiy ichki secret |

> ℹ️ **Boshqa hech narsa o'zgartirmanng.** Botlar faqat `.env` to'ldirilgach ishlaydi.

---

## 🐳 Docker bilan ishga tushirish (tavsiya etiladi)

```bash
# 1. Build va ishga tushirish
docker-compose up -d --build

# 2. Loglarni ko'rish
docker-compose logs -f

# 3. To'xtatish
docker-compose down
```

Docker avtomatik ravishda:
- ✅ PostgreSQL ishga tushiradi
- ✅ Migratsiyalarni amalga oshiradi
- ✅ NestJS backendni ishga tushiradi
- ✅ 2 ta Telegram botni ishga tushiradi

---

## 💻 Lokal ishga tushirish (Docker'siz)

### Talablar
- Node.js ≥ 20
- PostgreSQL (lokal yoki remote)

### Qadamlar
```bash
# 1. Bog'liqliklarni o'rnating
npm install

# 2. Prisma client generate qiling
npx prisma generate

# 3. Migratsiya
npx prisma migrate deploy

# 4. Test ma'lumot (ixtiyoriy)
node prisma/seed.js

# 5. Backend ishga tushirish
npm run start:dev

# 6. Mijoz botini ishga tushirish (boshqa terminal)
node bots/client-bot/main.js

# 7. Admin botini ishga tushirish (yana boshqa terminal)
node bots/admin-bot/main.js
```

---

## 📁 Loyiha tuzilmasi

```
taxi-nestjs/
├── src/                          # NestJS backend
│   ├── main.ts                   # Kirish nuqtasi
│   ├── app.module.ts
│   ├── common/
│   │   └── guards/               # JWT, BotSecret guard
│   └── modules/
│       ├── prisma/               # DB xizmati
│       ├── auth/                 # Login (haydovchi)
│       ├── clients/              # Mijozlar API
│       ├── drivers/              # Haydovchilar API
│       ├── orders/               # Buyurtmalar API
│       └── wallets/              # Hamyon API
├── bots/
│   ├── client-bot/               # 🤖 Mijoz boti
│   │   ├── main.js
│   │   ├── keyboards.js
│   │   ├── services/api.js
│   │   └── handlers/
│   │       ├── registration.js   # Ro'yxatdan o'tish
│   │       └── order.js          # Buyurtma berish
│   └── admin-bot/                # 🔑 Admin boti
│       ├── main.js
│       ├── keyboards.js
│       ├── services/api.js
│       └── handlers/
│           ├── drivers.js        # Haydovchi ro'yxati
│           ├── wallets.js        # Balans boshqaruv
│           ├── block.js          # Bloklash
│           └── stats.js          # Statistika
├── prisma/
│   ├── schema.prisma             # DB sxemasi
│   └── seed.js                   # Test ma'lumot
├── .env.example                  # Muhit o'zgaruvchilari namunasi
├── docker-compose.yml
├── Dockerfile.backend
├── Dockerfile.bots
└── README.md
```

---

## 🤖 Bot Buyruqlari

### Mijoz Bot
| Tugma | Tavsif |
|---|---|
| 🚕 Taxi chaqirish | Lokatsiya yuboring → buyurtma yaratiladi |
| 👥 Do'stlarni taklif qilish | Referral havola |
| 🎁 Bonus | Bonus balansni ko'rish |
| 📞 Admin bilan aloqa | Admin bilan bog'lanish |

### Admin Bot
| Buyruq | Tavsif |
|---|---|
| `/adddriver` | Interaktiv haydovchi qo'shish |
| `/drivers` | Barcha haydovchilar ro'yxati |
| `/credit 001 50000 Izoh` | Balans qo'shish |
| `/debit 001 10000 Jarima` | Balans ayirish |
| `/balance 001` | Balansni ko'rish |
| `/block 001` | Bloklash |
| `/unblock 001` | Blokdan chiqarish |
| `/stats` | Bugungi statistika |

---

## 🔌 API Endpointlar

**Base URL:** `http://localhost:3000/api/v1`  
**Swagger UI:** `http://localhost:3000/api/docs`

### Auth
```
POST /auth/driver/login     → { driver_code, password } → token
```

### Mijoz Bot API (X-Bot-Secret header kerak)
```
GET  /clients/:telegramId
POST /clients/register
GET  /orders/bot/active/:telegramId
POST /orders/bot/create
POST /orders/bot/cancel
```

### Haydovchi API (Bearer token kerak)
```
POST /drivers/status              → { status: ONLINE|OFFLINE }
GET  /drivers/wallet
GET  /orders/driver/pending
GET  /orders/driver/active
POST /orders/driver/:id/accept
POST /orders/driver/:id/waiting
POST /orders/driver/:id/start
POST /orders/driver/:id/complete
POST /orders/driver/:id/cancel
```

### Admin API (X-Bot-Secret header kerak)
```
POST /drivers/admin/create
GET  /drivers/admin/list
POST /drivers/admin/block
GET  /drivers/admin/stats
POST /wallets/admin/adjust
```

---

## ⚙️ Biznes Sozlamalari (.env)

| O'zgaruvchi | Default | Tavsif |
|---|---|---|
| `ORDER_AUTO_CANCEL_MINUTES` | 7 | Haydovchi topilmasa avtomatik bekor |
| `COMMISSION_PERCENT` | 10 | Komissiya foizi |
| `DRIVER_CANCEL_FINE` | 3000 | Haydovchi bekor qilsa jarima (UZS) |
| `MIN_RIDE_PRICE` | 5000 | Minimal narx (UZS) |
| `PRICE_PER_KM` | 2000 | 1 km narxi (UZS) |
| `FREE_WAITING_MINUTES` | 3 | Bepul kutish (daqiqa) |
| `WAITING_PRICE_PER_MINUTE` | 500 | Kutish narxi (UZS/daqiqa) |
| `REFERRAL_REWARD_POINTS` | 1000 | Referral bonus ball |

---

## 🔑 Test Haydovchi (seed dan)

Agar `node prisma/seed.js` ishlatgan bo'lsangiz:
- **Kod:** `001`
- **Parol:** `123456`
