// prisma/seed.js
// Bu fayl: npx ts-node prisma/seed.js
// Ma'lumotlar bazasini boshlang'ich ma'lumotlar bilan to'ldiradi

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seed boshlandi...');

  // Admin foydalanuvchi yaratish (agar kerak bo'lsa kelajakda)
  // Hozircha bitta test haydovchi

  const existing = await prisma.driver.findUnique({ where: { driverCode: '001' } });
  if (!existing) {
    const hash = await bcrypt.hash('123456', 10);
    await prisma.user.create({
      data: {
        phoneNumber: '+998900010000',
        password: hash,
        role: 'DRIVER',
        driver: {
          create: {
            driverCode: '001',
            fullName: 'Test Haydovchi',
            carModel: 'Nexia 3',
            carNumber: '01A001BC',
            carColor: 'Oq',
            wallet: {
              create: { balance: 50000 },
            },
          },
        },
      },
    });
    console.log('✅ Test haydovchi yaratildi: kod=001, parol=123456');
  } else {
    console.log('ℹ️  Test haydovchi allaqachon mavjud (#001)');
  }

  console.log('✅ Seed tugadi!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
