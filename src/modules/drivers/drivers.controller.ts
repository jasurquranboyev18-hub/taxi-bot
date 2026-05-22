// src/modules/drivers/drivers.controller.ts
import {
  Controller, Get, Post, Body, UseGuards, Request, Query, Param,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { DriversService } from './drivers.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { BotSecretGuard } from '../../common/guards/bot-secret.guard';

@ApiTags('Drivers')
@Controller('api/v1/drivers')
export class DriversController {
  constructor(private service: DriversService) {}

  // ── Driver (JWT) ─────────────────────────────────────────────
  @Post('status')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Online/Offline o\'zgartirish' })
  async updateStatus(@Request() req, @Body() body: { status: 'ONLINE' | 'OFFLINE' }) {
    return this.service.updateStatus(req.user.driver.id, body.status);
  }

  @Get('wallet')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Haydovchi hamyoni va tranzaksiyalar' })
  async getWallet(@Request() req) {
    return this.service.getWallet(req.user.driver.id);
  }

  // ── Admin (Bot Secret) ────────────────────────────────────────
  @Post('admin/create')
  @UseGuards(BotSecretGuard)
  @ApiOperation({ summary: 'Admin: yangi haydovchi yaratish' })
  async adminCreate(@Body() body: any) {
    return this.service.adminCreate({
      driverCode: body.driver_code,
      fullName: body.full_name,
      password: body.password,
      carModel: body.car_model,
      carNumber: body.car_number,
      carColor: body.car_color,
      initialBalance: body.initial_balance,
    });
  }

  @Get('admin/list')
  @UseGuards(BotSecretGuard)
  @ApiOperation({ summary: 'Admin: barcha haydovchilar' })
  async adminList() {
    return this.service.adminList();
  }

  @Post('admin/block')
  @UseGuards(BotSecretGuard)
  @ApiOperation({ summary: 'Admin: haydovchini bloklash/blokdan chiqarish' })
  async adminBlock(@Body() body: { driver_code: string; action: 'block' | 'unblock' }) {
    return this.service.adminBlock(body.driver_code, body.action);
  }

  @Get('admin/stats')
  @UseGuards(BotSecretGuard)
  @ApiOperation({ summary: 'Admin: kunlik statistika' })
  async adminStats(@Query('date') date: string) {
    return this.service.adminStats(date);
  }
}
