// src/modules/drivers/drivers.service.ts
import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class DriversService {
  constructor(private prisma: PrismaService) {}

  async adminCreate(dto: {
    driverCode: string;
    fullName: string;
    password: string;
    carModel?: string;
    carNumber?: string;
    carColor?: string;
    initialBalance?: number;
  }) {
    if (!/^\d{3}$/.test(dto.driverCode)) {
      throw new BadRequestException('driver_code aynan 3 ta raqam bo\'lishi kerak (masalan: 001)');
    }
    if (!dto.password || dto.password.length !== 6) {
      throw new BadRequestException('password aynan 6 ta belgi bo\'lishi kerak');
    }

    const exists = await this.prisma.driver.findUnique({ where: { driverCode: dto.driverCode } });
    if (exists) throw new ConflictException(`#${dto.driverCode} kodli haydovchi allaqachon mavjud`);

    const hashedPassword = await bcrypt.hash(dto.password, 10);
    const phone = `+9989${dto.driverCode}0000000`;

    const user = await this.prisma.user.create({
      data: {
        phoneNumber: phone,
        password: hashedPassword,
        role: 'DRIVER',
      },
    });

    const driver = await this.prisma.driver.create({
      data: {
        userId: user.id,
        driverCode: dto.driverCode,
        fullName: dto.fullName,
        carModel: dto.carModel || '',
        carNumber: dto.carNumber || '',
        carColor: dto.carColor || '',
        wallet: {
          create: { balance: 0 },
        },
      },
      include: { wallet: true },
    });

    if (dto.initialBalance && dto.initialBalance > 0) {
      await this.prisma.driverWallet.update({
        where: { driverId: driver.id },
        data: {
          balance: dto.initialBalance,
          totalEarned: dto.initialBalance,
          transactions: {
            create: {
              transactionType: 'CREDIT',
              amount: dto.initialBalance,
              balanceAfter: dto.initialBalance,
              reason: 'Boshlang\'ich balans (admin orqali)',
            },
          },
        },
      });
    }

    return {
      success: true,
      driverCode: driver.driverCode,
      fullName: driver.fullName,
      carModel: driver.carModel,
      carNumber: driver.carNumber,
      carColor: driver.carColor,
      balance: dto.initialBalance || 0,
      password: dto.password,
    };
  }

  async adminList() {
    const drivers = await this.prisma.driver.findMany({
      include: { wallet: true },
      orderBy: { driverCode: 'asc' },
    });

    return {
      count: drivers.length,
      drivers: drivers.map((d) => ({
        driverCode: d.driverCode,
        fullName: d.fullName,
        carModel: d.carModel,
        carNumber: d.carNumber,
        carColor: d.carColor,
        status: d.status,
        isBlocked: d.isBlocked,
        balance: d.wallet?.balance || 0,
      })),
    };
  }

  async adminBlock(driverCode: string, action: 'block' | 'unblock') {
    const driver = await this.prisma.driver.findUnique({ where: { driverCode } });
    if (!driver) throw new NotFoundException(`#${driverCode} haydovchi topilmadi`);

    await this.prisma.driver.update({
      where: { driverCode },
      data: {
        isBlocked: action === 'block',
        status: action === 'block' ? 'OFFLINE' : undefined,
      },
    });

    return {
      success: true,
      driverCode,
      isBlocked: action === 'block',
    };
  }

  async updateStatus(driverId: string, status: 'ONLINE' | 'OFFLINE') {
    const driver = await this.prisma.driver.findUnique({
      where: { id: driverId },
      include: { wallet: true },
    });
    if (!driver) throw new NotFoundException('Haydovchi topilmadi');

    await this.prisma.driver.update({
      where: { id: driverId },
      data: { status, locationUpdatedAt: status === 'ONLINE' ? new Date() : undefined },
    });

    const canAccept =
      status === 'ONLINE' && !driver.isBlocked && (driver.wallet?.balance || 0) > 0;
    return { status, canAccept };
  }

  async getWallet(driverId: string) {
    const wallet = await this.prisma.driverWallet.findUnique({
      where: { driverId },
      include: {
        transactions: {
          orderBy: { createdAt: 'desc' },
          take: 30,
        },
      },
    });

    if (!wallet) return { balance: 0, transactions: [] };

    return {
      balance: wallet.balance,
      totalEarned: wallet.totalEarned,
      totalCommissionPaid: wallet.totalCommissionPaid,
      transactions: wallet.transactions.map((t) => ({
        type: t.transactionType,
        amount: t.amount,
        balanceAfter: t.balanceAfter,
        reason: t.reason,
        createdAt: t.createdAt,
      })),
    };
  }

  async adminStats(date?: string) {
    const targetDate = date ? new Date(date) : new Date();
    const start = new Date(targetDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(targetDate);
    end.setHours(23, 59, 59, 999);

    const orders = await this.prisma.order.findMany({
      where: {
        createdAt: { gte: start, lte: end },
        status: 'COMPLETED',
      },
    });

    const orderCount = orders.length;
    const totalRevenue = orders.reduce((sum, o) => sum + o.totalPrice, 0);
    const totalCommission = orders.reduce((sum, o) => sum + o.commissionAmount, 0);

    return { orderCount, totalRevenue, totalCommission };
  }
}
