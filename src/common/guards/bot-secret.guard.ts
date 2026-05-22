// src/common/guards/bot-secret.guard.ts
import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';

@Injectable()
export class BotSecretGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const secret = request.headers['x-bot-secret'];
    if (!secret || secret !== process.env.BOT_API_SECRET) {
      throw new ForbiddenException('Bot secret noto\'g\'ri');
    }
    return true;
  }
}
