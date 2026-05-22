// src/modules/clients/clients.service.ts
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { randomBytes } from 'crypto';

function generateReferralCode(): string {
  return randomBytes(4).toString('hex').toUpperCase();
}

@Injectable()
export class ClientsService {
  constructor(private prisma: PrismaService) {}

  async getByTelegramId(telegramId: number) {
    const client = await this.prisma.client.findUnique({
      where: { telegramId: BigInt(telegramId) },
    });
    if (!client) return null;
    return this.serialize(client);
  }

  async register(dto: {
    telegramId: number;
    telegramUsername: string;
    fullName: string;
    phone: string;
    extraPhone?: string;
    refCode?: string;
  }) {
    const existing = await this.prisma.client.findUnique({
      where: { telegramId: BigInt(dto.telegramId) },
    });
    if (existing) return this.serialize(existing);

    let referredById: string | null = null;
    if (dto.refCode) {
      const referrer = await this.prisma.client.findUnique({
        where: { referralCode: dto.refCode },
      });
      if (referrer) {
        referredById = referrer.id;
        // Referral bonusi
        await this.prisma.client.update({
          where: { id: referrer.id },
          data: { bonusBalance: { increment: parseInt(process.env.REFERRAL_REWARD_POINTS || '1000') } },
        });
      }
    }

    const user = await this.prisma.user.create({
      data: {
        phoneNumber: dto.phone,
        password: '',
        role: 'CLIENT',
      },
    });

    const client = await this.prisma.client.create({
      data: {
        userId: user.id,
        telegramId: BigInt(dto.telegramId),
        telegramUsername: dto.telegramUsername || '',
        fullName: dto.fullName || '',
        additionalPhone: dto.extraPhone || '',
        referralCode: generateReferralCode(),
        referredById,
      },
    });

    return this.serialize(client);
  }

  async blockClient(telegramId: number, days: number) {
    const client = await this.prisma.client.findUnique({
      where: { telegramId: BigInt(telegramId) },
    });
    if (!client) throw new NotFoundException('Mijoz topilmadi');
    const blockedUntil = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    await this.prisma.client.update({
      where: { id: client.id },
      data: { blockedUntil },
    });
    return { success: true };
  }

  private serialize(client: any) {
    return {
      ...client,
      telegramId: Number(client.telegramId),
      isBlocked: client.blockedUntil && client.blockedUntil > new Date(),
    };
  }
}
