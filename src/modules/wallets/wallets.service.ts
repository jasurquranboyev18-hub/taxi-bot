// src/modules/wallets/wallets.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class WalletsService {
  constructor(private prisma: PrismaService) {}

  async adminAdjust(dto: {
    driverCode: string;
    action: 'credit' | 'debit';
    amount: number;
    note?: string;
  }) {
    const driver = await this.prisma.driver.findUnique({
      where: { driverCode: dto.driverCode },
      include: { wallet: true },
    });
    if (!driver) throw new NotFoundException(`#${dto.driverCode} haydovchi topilmadi`);

    const wallet = driver.wallet;
    if (!wallet) throw new NotFoundException('Hamyon topilmadi');

    const newBalance =
      dto.action === 'credit'
        ? wallet.balance + dto.amount
        : wallet.balance - dto.amount;

    await this.prisma.driverWallet.update({
      where: { id: wallet.id },
      data: {
        balance: newBalance,
        totalEarned: dto.action === 'credit' ? { increment: dto.amount } : undefined,
        totalCommissionPaid: dto.action === 'debit' ? { increment: dto.amount } : undefined,
        transactions: {
          create: {
            transactionType: 'ADMIN_ADJUST',
            amount: dto.amount,
            balanceAfter: newBalance,
            reason: dto.note || (dto.action === 'credit' ? 'Admin kirim' : 'Admin chiqim'),
          },
        },
      },
    });

    return { success: true, newBalance };
  }
}
