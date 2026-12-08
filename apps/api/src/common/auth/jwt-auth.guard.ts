import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from './public.decorator';
import type { AuthUser } from './auth-user.interface';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const request = context.switchToHttp().getRequest();
    const bearer = request.headers?.authorization?.startsWith('Bearer ')
      ? request.headers.authorization.slice(7)
      : undefined;
    const token = request.cookies?.pf_session ?? bearer;

    // Public routes still accept a session when one is present, so a signed-in
    // buyer's marketplace activity can be linked to their account.
    if (token) {
      try {
        request.user = this.jwt.verify<AuthUser>(token);
        return true;
      } catch {
        if (!isPublic) {
          throw new UnauthorizedException('Your session has expired. Please sign in again.');
        }
      }
    }

    if (isPublic) return true;
    throw new UnauthorizedException('Please sign in to continue.');
  }
}
