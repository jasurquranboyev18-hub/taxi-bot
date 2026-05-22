// src/modules/clients/clients.controller.ts
import { Controller, Get, Post, Body, Param, UseGuards, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { ClientsService } from './clients.service';
import { BotSecretGuard } from '../../common/guards/bot-secret.guard';

@ApiTags('Clients (Bot)')
@Controller('api/v1/clients')
@UseGuards(BotSecretGuard)
export class ClientsController {
  constructor(private service: ClientsService) {}

  @Get(':telegramId')
  @ApiOperation({ summary: 'Telegram ID bo\'yicha mijoz olish' })
  async getByTelegramId(@Param('telegramId') id: string) {
    const client = await this.service.getByTelegramId(Number(id));
    if (!client) return { found: false };
    return { found: true, ...client };
  }

  @Post('register')
  @ApiOperation({ summary: 'Yangi mijoz ro\'yxatdan o\'tkazish' })
  async register(@Body() dto: {
    telegram_id: number;
    telegram_username: string;
    full_name: string;
    phone: string;
    extra_phone?: string;
    ref_code?: string;
  }) {
    return this.service.register({
      telegramId: dto.telegram_id,
      telegramUsername: dto.telegram_username,
      fullName: dto.full_name,
      phone: dto.phone,
      extraPhone: dto.extra_phone,
      refCode: dto.ref_code,
    });
  }
}
