// src/modules/wallets/wallets.controller.ts
import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { WalletsService } from './wallets.service';
import { BotSecretGuard } from '../../common/guards/bot-secret.guard';

@ApiTags('Wallets')
@Controller('api/v1/wallets')
export class WalletsController {
  constructor(private service: WalletsService) {}

  @Post('admin/adjust')
  @UseGuards(BotSecretGuard)
  @ApiOperation({ summary: 'Admin: balans to\'ldirish/ayirish' })
  async adminAdjust(@Body() body: {
    driver_code: string;
    action: 'credit' | 'debit';
    amount: number;
    note?: string;
  }) {
    return this.service.adminAdjust({
      driverCode: body.driver_code,
      action: body.action,
      amount: body.amount,
      note: body.note,
    });
  }
}
