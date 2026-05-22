// src/modules/orders/orders.controller.ts
import {
  Controller, Get, Post, Body, Param, UseGuards, Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { OrdersService } from './orders.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { BotSecretGuard } from '../../common/guards/bot-secret.guard';

@ApiTags('Orders')
@Controller('api/v1/orders')
export class OrdersController {
  constructor(private service: OrdersService) {}

  // ── Bot API ───────────────────────────────────────────────────
  @Post('bot/create')
  @UseGuards(BotSecretGuard)
  @ApiOperation({ summary: 'Bot: buyurtma yaratish' })
  async botCreate(@Body() body: any) {
    return this.service.botCreateOrder({
      telegramId: body.telegram_id,
      pickupLat: body.pickup_lat,
      pickupLon: body.pickup_lon,
      pickupAddress: body.pickup_address,
    });
  }

  @Get('bot/active/:telegramId')
  @UseGuards(BotSecretGuard)
  @ApiOperation({ summary: 'Bot: faol buyurtma' })
  async botActive(@Param('telegramId') id: string) {
    const order = await this.service.botGetActiveOrder(Number(id));
    if (!order) return { found: false };
    return { found: true, ...order };
  }

  @Post('bot/cancel')
  @UseGuards(BotSecretGuard)
  @ApiOperation({ summary: 'Bot: buyurtmani bekor qilish' })
  async botCancel(@Body() body: { telegram_id: number; order_id: string }) {
    return this.service.botCancelOrder(body.telegram_id, body.order_id);
  }

  // ── Driver API (JWT) ──────────────────────────────────────────
  @Get('driver/pending')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Driver: yangi buyurtmalar' })
  async pending(@Request() req) {
    return this.service.driverGetPending(req.user.driver.id);
  }

  @Get('driver/active')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Driver: faol buyurtma' })
  async driverActive(@Request() req) {
    const order = await this.service.driverActiveOrder(req.user.driver.id);
    if (!order) return { found: false };
    return { found: true, ...order };
  }

  @Post('driver/:id/accept')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async accept(@Request() req, @Param('id') id: string) {
    return this.service.driverAccept(id, req.user.driver.id);
  }

  @Post('driver/:id/waiting')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async waiting(@Request() req, @Param('id') id: string) {
    return this.service.driverWaiting(id, req.user.driver.id);
  }

  @Post('driver/:id/start')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async start(@Request() req, @Param('id') id: string) {
    return this.service.driverStart(id, req.user.driver.id);
  }

  @Post('driver/:id/complete')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async complete(@Request() req, @Param('id') id: string, @Body() body: any) {
    return this.service.driverComplete(id, req.user.driver.id, {
      distanceKm: body.distance_km,
      dropoffLat: body.dropoff_lat,
      dropoffLon: body.dropoff_lon,
      dropoffAddress: body.dropoff_address,
    });
  }

  @Post('driver/:id/cancel')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async cancel(@Request() req, @Param('id') id: string) {
    return this.service.driverCancel(id, req.user.driver.id);
  }
}
