import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import type { Response } from 'express';
import { AuthService } from './auth.service';
import {
  AcceptInvitationDto,
  ChangePasswordDto,
  LoginDto,
  RegisterAgencyDto,
  RegisterBuyerDto,
} from './auth.dto';
import { Public } from '../../common/auth/public.decorator';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import { RateLimit } from '../../common/http/rate-limit.decorator';
import type { AuthUser } from '../../common/auth/auth-user.interface';

const COOKIE_NAME = 'pf_session';
const MAX_AGE = 7 * 24 * 60 * 60 * 1000;

function setSessionCookie(res: Response, token: string) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: MAX_AGE,
  });
}

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @RateLimit({ limit: 20, windowMs: 60_000 })
  @Post('login')
  @HttpCode(200)
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const session = await this.auth.login(dto.email, dto.password);
    setSessionCookie(res, session.token);
    return { user: session.user, agency: session.agency };
  }

  @Public()
  @RateLimit({ limit: 10, windowMs: 10 * 60_000 })
  @Post('register')
  async register(@Body() dto: RegisterAgencyDto, @Res({ passthrough: true }) res: Response) {
    const session = await this.auth.register(dto);
    setSessionCookie(res, session.token);
    return { user: session.user, agency: session.agency };
  }

  @Public()
  @RateLimit({ limit: 10, windowMs: 10 * 60_000 })
  @Post('buyer/register')
  async registerBuyer(
    @Body() dto: RegisterBuyerDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const session = await this.auth.registerBuyer(dto);
    setSessionCookie(res, session.token);
    return { user: session.user, agency: session.agency };
  }

  @Public()
  @RateLimit({ limit: 60, windowMs: 60_000 })
  @Get('invitations/:token')
  async invitation(@Param('token') token: string) {
    return this.auth.invitation(token);
  }

  @Public()
  @RateLimit({ limit: 10, windowMs: 60_000 })
  @Post('invitations/:token/accept')
  @HttpCode(200)
  async acceptInvitation(
    @Param('token') token: string,
    @Body() dto: AcceptInvitationDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const session = await this.auth.acceptInvitation(token, dto);
    setSessionCookie(res, session.token);
    return { user: session.user, agency: session.agency };
  }

  @Public()
  @Post('logout')
  @HttpCode(200)
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie(COOKIE_NAME, { path: '/' });
    return { ok: true };
  }

  @Get('me')
  async me(@CurrentUser() user: AuthUser) {
    if (!user?.sub) throw new UnauthorizedException();
    const session = await this.auth.me(user.sub);
    return { user: session.user, agency: session.agency };
  }

  @RateLimit({ limit: 10, windowMs: 60_000 })
  @Patch('password')
  @HttpCode(200)
  async changePassword(@CurrentUser() user: AuthUser, @Body() dto: ChangePasswordDto) {
    return this.auth.changePassword(user.sub, dto.currentPassword, dto.newPassword);
  }
}
