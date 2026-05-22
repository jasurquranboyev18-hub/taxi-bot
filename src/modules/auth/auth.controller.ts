// src/modules/auth/auth.controller.ts
import { Controller, Post, Body, HttpCode } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { IsString, Length } from 'class-validator';

class DriverLoginDto {
  @IsString()
  driver_code: string;

  @IsString()
  password: string;
}

@ApiTags('Auth')
@Controller('api/v1/auth')
export class AuthController {
  constructor(private auth: AuthService) {}

  @Post('driver/login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Haydovchi login (3 xonali kod + parol)' })
  async driverLogin(@Body() dto: DriverLoginDto) {
    return this.auth.driverLogin(dto.driver_code, dto.password);
  }
}
