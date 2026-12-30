import { HttpException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { FixedWindowRateLimiter } from '../src/common/http/rate-limit';
import { RateLimit } from '../src/common/http/rate-limit.decorator';
import { RateLimitGuard } from '../src/common/http/rate-limit.guard';

describe('FixedWindowRateLimiter', () => {
  it('allows requests up to the limit and resets after the window', () => {
    let now = 1_000;
    const limiter = new FixedWindowRateLimiter(() => now);

    expect(limiter.consume('bucket:ip', 2, 1_000)).toMatchObject({
      allowed: true,
      remaining: 1,
    });
    expect(limiter.consume('bucket:ip', 2, 1_000)).toMatchObject({
      allowed: true,
      remaining: 0,
    });
    expect(limiter.consume('bucket:ip', 2, 1_000)).toMatchObject({
      allowed: false,
      remaining: 0,
      retryAfterMs: 1_000,
    });

    now += 1_000;
    expect(limiter.consume('bucket:ip', 2, 1_000)).toMatchObject({
      allowed: true,
      remaining: 1,
    });
  });

  it('isolates buckets by key', () => {
    const limiter = new FixedWindowRateLimiter(() => 1_000);
    expect(limiter.consume('a:1', 1, 60_000).allowed).toBe(true);
    expect(limiter.consume('a:1', 1, 60_000).allowed).toBe(false);
    expect(limiter.consume('b:1', 1, 60_000).allowed).toBe(true);
  });
});

class TestController {
  @RateLimit({ limit: 2, windowMs: 60_000 })
  limited() {}

  open() {}
}

function contextFor(handler: () => void, ip = '203.0.113.10') {
  const headers: Record<string, string> = {};
  const response = {
    setHeader(name: string, value: string) {
      headers[name] = value;
    },
  };
  const request = { ip, socket: { remoteAddress: ip } };
  const context = {
    getHandler: () => handler,
    getClass: () => TestController,
    switchToHttp: () => ({
      getRequest: () => request,
      getResponse: () => response,
    }),
  } as unknown as ExecutionContext;
  return { context, headers };
}

describe('RateLimitGuard', () => {
  it('allows undecorated routes', () => {
    const guard = new RateLimitGuard(new Reflector());
    expect(guard.canActivate(contextFor(TestController.prototype.open).context)).toBe(true);
  });

  it('returns 429 with Retry-After once the limit is exceeded', () => {
    const guard = new RateLimitGuard(new Reflector());
    const first = contextFor(TestController.prototype.limited);
    expect(guard.canActivate(first.context)).toBe(true);
    expect(guard.canActivate(first.context)).toBe(true);

    const third = contextFor(TestController.prototype.limited);
    try {
      guard.canActivate(third.context);
      throw new Error('Expected rate limit rejection');
    } catch (error) {
      expect(error).toBeInstanceOf(HttpException);
      expect((error as HttpException).getStatus()).toBe(429);
    }
    expect(Number(third.headers['Retry-After'])).toBeGreaterThan(0);
    expect(third.headers['X-RateLimit-Remaining']).toBe('0');

    const otherIp = contextFor(TestController.prototype.limited, '203.0.113.11');
    expect(guard.canActivate(otherIp.context)).toBe(true);
  });
});
