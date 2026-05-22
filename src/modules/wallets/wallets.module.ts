// src/modules/wallets/wallets.module.ts
import { Module } from '@nestjs/common';
import { WalletsService } from './wallets.service';
import { WalletsController } from './wallets.controller';

@Module({
  providers: [WalletsService],
  controllers: [WalletsController],
})
export class WalletsModule {}
