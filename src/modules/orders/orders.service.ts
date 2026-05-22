// src/modules/orders/orders.service.ts
import {
  Injectable, NotFoundException, BadRequestException, ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class OrdersService {
  constructor(private prisma: PrismaService) {}

  // ── Buyurtma yaratish (bot orqali) ──────────────────────────
  async botCreateOrder(dto: {
    telegramId: number;
    pickupLat: number;
    pickupLon: number;
    pickupAddress?: string;
  }) {
    const client = await this.prisma.client.findUnique({
      where: { telegramId: BigInt(dto.telegramId) },
    });
    if (!client) throw new NotFoundException('Mijoz topilmadi — avval ro\'yxatdan o\'ting');

    if (client.blockedUntil && client.blockedUntil > new Date()) {
      throw new ForbiddenException({ error: 'CLIENT_BLOCKED', blockedUntil: client.blockedUntil });
    }

    const activeOrder = await this.prisma.order.findFirst({
      where: {
        clientId: client.id,
        status: { in: ['SEARCHING', 'ACCEPTED', 'WAITING', 'IN_PROGRESS'] },
      },
    });
    if (activeOrder) {
      throw new BadRequestException({ error: 'ACTIVE_ORDER_EXISTS', orderId: activeOrder.id });
    }

    const minPrice = parseFloat(process.env.MIN_RIDE_PRICE || '5000');
    const order = await this.prisma.order.create({
      data: {
        clientId: client.id,
        status: 'SEARCHING',
        pickupLat: dto.pickupLat,
        pickupLon: dto.pickupLon,
        pickupAddress: dto.pickupAddress || '',
        basePrice: minPrice,
        totalPrice: minPrice,
      },
    });

    // Auto-cancel timer (7 daqiqadan keyin)
    const cancelMins = parseInt(process.env.ORDER_AUTO_CANCEL_MINUTES || '7');
    setTimeout(async () => {
      const o = await this.prisma.order.findUnique({ where: { id: order.id } });
      if (o && o.status === 'SEARCHING') {
        await this.prisma.order.update({
          where: { id: order.id },
          data: { status: 'CANCELED', canceledBy: 'SYSTEM', canceledAt: new Date(), cancelReason: 'Auto-bekor: haydovchi topilmadi' },
        });
      }
    }, cancelMins * 60 * 1000);

    return { id: order.id, status: order.status };
  }

  async botGetActiveOrder(telegramId: number) {
    const client = await this.prisma.client.findUnique({
      where: { telegramId: BigInt(telegramId) },
    });
    if (!client) return null;

    const order = await this.prisma.order.findFirst({
      where: {
        clientId: client.id,
        status: { in: ['SEARCHING', 'ACCEPTED', 'WAITING', 'IN_PROGRESS'] },
      },
      include: { driver: true },
    });
    if (!order) return null;

    return {
      id: order.id,
      status: order.status,
      driver: order.driver
        ? {
            fullName: order.driver.fullName,
            carModel: order.driver.carModel,
            carNumber: order.driver.carNumber,
            carColor: order.driver.carColor,
          }
        : null,
    };
  }

  async botCancelOrder(telegramId: number, orderId: string) {
    const client = await this.prisma.client.findUnique({
      where: { telegramId: BigInt(telegramId) },
    });
    if (!client) throw new NotFoundException('Mijoz topilmadi');

    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order || order.clientId !== client.id) {
      throw new NotFoundException('Buyurtma topilmadi');
    }
    if (!['SEARCHING', 'ACCEPTED', 'WAITING'].includes(order.status)) {
      throw new BadRequestException('Bu buyurtmani bekor qilib bo\'lmaydi');
    }

    await this.prisma.order.update({
      where: { id: orderId },
      data: { status: 'CANCELED', canceledBy: 'CLIENT', canceledAt: new Date() },
    });

    return { success: true };
  }

  // ── Driver harakatlari ────────────────────────────────────────
  async driverGetPending(driverId: string) {
    const driver = await this.prisma.driver.findUnique({
      where: { id: driverId },
      include: { wallet: true },
    });
    if (!driver || driver.isBlocked || driver.status !== 'ONLINE') return { orders: [] };
    if ((driver.wallet?.balance || 0) <= 0) return { orders: [] };

    const orders = await this.prisma.order.findMany({
      where: { status: 'SEARCHING', driverId: null },
      orderBy: { createdAt: 'asc' },
      take: 10,
    });
    return { orders };
  }

  async driverAccept(orderId: string, driverId: string) {
    const driver = await this.prisma.driver.findUnique({
      where: { id: driverId },
      include: { wallet: true },
    });
    if (!driver || driver.isBlocked) throw new ForbiddenException('Haydovchi bloklangan');
    if ((driver.wallet?.balance || 0) <= 0) throw new ForbiddenException('Balansingiz nolda');

    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order || order.status !== 'SEARCHING') {
      throw new BadRequestException('Buyurtma band yoki mavjud emas');
    }

    const updated = await this.prisma.order.update({
      where: { id: orderId },
      data: { status: 'ACCEPTED', driverId, acceptedAt: new Date() },
      include: { client: true },
    });
    return updated;
  }

  async driverWaiting(orderId: string, driverId: string) {
    const order = await this.getDriverOrder(orderId, driverId, 'ACCEPTED');
    return this.prisma.order.update({
      where: { id: orderId },
      data: { status: 'WAITING', waitingStartedAt: new Date() },
    });
  }

  async driverStart(orderId: string, driverId: string) {
    const order = await this.getDriverOrder(orderId, driverId, 'WAITING');
    return this.prisma.order.update({
      where: { id: orderId },
      data: { status: 'IN_PROGRESS', startedAt: new Date() },
    });
  }

  async driverComplete(orderId: string, driverId: string, dto: {
    distanceKm: number;
    dropoffLat?: number;
    dropoffLon?: number;
    dropoffAddress?: string;
  }) {
    const order = await this.getDriverOrder(orderId, driverId, 'IN_PROGRESS');

    const pricePerKm = parseFloat(process.env.PRICE_PER_KM || '2000');
    const minPrice = parseFloat(process.env.MIN_RIDE_PRICE || '5000');
    const commissionPct = parseFloat(process.env.COMMISSION_PERCENT || '10');
    const freeWaiting = parseInt(process.env.FREE_WAITING_MINUTES || '3');
    const waitingRate = parseFloat(process.env.WAITING_PRICE_PER_MINUTE || '500');

    let basePrice = Math.max(dto.distanceKm * pricePerKm, minPrice);
    let waitingFee = 0;
    if (order.waitingStartedAt) {
      const waitMins = (Date.now() - order.waitingStartedAt.getTime()) / 60000;
      const billable = Math.max(0, waitMins - freeWaiting);
      waitingFee = Math.round(billable * waitingRate);
    }
    const totalPrice = basePrice + waitingFee;
    const commission = (totalPrice * commissionPct) / 100;
    const driverEarns = totalPrice - commission;

    // Hamyon yangilash
    const wallet = await this.prisma.driverWallet.findUnique({ where: { driverId } });
    if (wallet) {
      await this.prisma.driverWallet.update({
        where: { driverId },
        data: {
          balance: { decrement: commission },
          totalEarned: { increment: driverEarns },
          totalCommissionPaid: { increment: commission },
          transactions: {
            create: [
              {
                transactionType: 'CREDIT',
                amount: driverEarns,
                balanceAfter: wallet.balance + driverEarns - commission,
                reason: `Buyurtma #${orderId.slice(0, 8)} daromad`,
                orderId,
              },
              {
                transactionType: 'COMMISSION',
                amount: commission,
                balanceAfter: wallet.balance - commission,
                reason: `Komissiya %${commissionPct}`,
                orderId,
              },
            ],
          },
        },
      });
    }

    return this.prisma.order.update({
      where: { id: orderId },
      data: {
        status: 'COMPLETED',
        completedAt: new Date(),
        distanceKm: dto.distanceKm,
        basePrice,
        waitingFee,
        totalPrice,
        commissionAmount: commission,
        dropoffLat: dto.dropoffLat,
        dropoffLon: dto.dropoffLon,
        dropoffAddress: dto.dropoffAddress || '',
      },
    });
  }

  async driverCancel(orderId: string, driverId: string) {
    const order = await this.getDriverOrder(orderId, driverId);
    const fine = parseFloat(process.env.DRIVER_CANCEL_FINE || '3000');

    if (fine > 0) {
      const wallet = await this.prisma.driverWallet.findUnique({ where: { driverId } });
      if (wallet) {
        await this.prisma.driverWallet.update({
          where: { driverId },
          data: {
            balance: { decrement: fine },
            totalCommissionPaid: { increment: fine },
            transactions: {
              create: {
                transactionType: 'FINE',
                amount: fine,
                balanceAfter: wallet.balance - fine,
                reason: 'Buyurtmani bekor qilish jarima',
                orderId,
              },
            },
          },
        });
      }
    }

    return this.prisma.order.update({
      where: { id: orderId },
      data: { status: 'CANCELED', canceledBy: 'DRIVER', canceledAt: new Date() },
    });
  }

  async driverActiveOrder(driverId: string) {
    const order = await this.prisma.order.findFirst({
      where: {
        driverId,
        status: { in: ['ACCEPTED', 'WAITING', 'IN_PROGRESS'] },
      },
      include: { client: true },
    });
    if (!order) return null;
    return {
      id: order.id,
      status: order.status,
      pickupLat: order.pickupLat,
      pickupLon: order.pickupLon,
      pickupAddress: order.pickupAddress,
      client: {
        fullName: order.client?.fullName,
        phone: null,
      },
    };
  }

  private async getDriverOrder(orderId: string, driverId: string, requireStatus?: string) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order || order.driverId !== driverId) throw new NotFoundException('Buyurtma topilmadi');
    if (requireStatus && order.status !== requireStatus) {
      throw new BadRequestException(`Buyurtma holati ${requireStatus} bo'lishi kerak`);
    }
    return order;
  }
}
