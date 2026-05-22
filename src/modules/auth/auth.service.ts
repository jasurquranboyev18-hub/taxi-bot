// src/modules/auth/auth.service.ts
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
  ) {}

  async driverLogin(driverCode: string, password: string) {
    if (!driverCode || !password) {
      throw new UnauthorizedException('driver_code va password kerak');
    }
    if (!/^\d{3}$/.test(driverCode)) {
      throw new UnauthorizedException('driver_code aynan 3 ta raqam bo\'lishi kerak');
    }

    const driver = await this.prisma.driver.findUnique({
      where: { driverCode },
      include: { user: true, wallet: true },
    });

    if (!driver) throw new UnauthorizedException('Noto\'g\'ri ma\'lumotlar');
    if (driver.isBlocked) throw new UnauthorizedException('Haydovchi bloklangan');

    const valid = await bcrypt.compare(password, driver.user.password);
    if (!valid) throw new UnauthorizedException('Noto\'g\'ri parol');

    const token = this.jwt.sign({
      sub: driver.user.id,
      role: 'DRIVER',
      driverId: driver.id,
    });

    return {
      access_token: token,
      driver: {
        id: driver.id,
        driverCode: driver.driverCode,
        fullName: driver.fullName,
        carModel: driver.carModel,
        carNumber: driver.carNumber,
        carColor: driver.carColor,
        status: driver.status,
        balance: driver.wallet?.balance || 0,
        canAccept: driver.status === 'ONLINE' && !driver.isBlocked && (driver.wallet?.balance || 0) > 0,
      },
    };
  }
}
