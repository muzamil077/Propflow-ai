import { BadRequestException, Logger, type ArgumentsHost } from '@nestjs/common';
import { GlobalExceptionFilter } from '../src/common/filters/global-exception.filter';

function mockHost(requestId = 'req-12345678') {
  const response = {
    headersSent: false,
    statusCode: 0,
    body: undefined as unknown,
    headers: {} as Record<string, string>,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      this.body = payload;
      return this;
    },
    setHeader(name: string, value: string) {
      this.headers[name] = value;
    },
  };
  const request = {
    requestId,
    method: 'POST',
    originalUrl: '/api/public/agencies/marina/inquiries?token=secret',
    path: '/api/public/agencies/marina/inquiries',
    baseUrl: '',
    route: { path: '/api/public/agencies/:slug/inquiries' },
    headers: {},
  };
  const host = {
    getType: () => 'http',
    switchToHttp: () => ({
      getRequest: () => request,
      getResponse: () => response,
    }),
  } as unknown as ArgumentsHost;
  return { host, response };
}

describe('GlobalExceptionFilter', () => {
  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('preserves HttpException payloads and adds the request ID', () => {
    const { host, response } = mockHost();
    new GlobalExceptionFilter().catch(
      new BadRequestException(['email must be an email']),
      host,
    );

    expect(response.statusCode).toBe(400);
    expect(response.body).toMatchObject({
      statusCode: 400,
      message: ['email must be an email'],
      requestId: 'req-12345678',
    });
  });

  it('maps known Prisma errors without leaking details', () => {
    const { host, response } = mockHost();
    const error = Object.assign(new Error('unique constraint failed'), {
      name: 'PrismaClientKnownRequestError',
      code: 'P2002',
    });
    new GlobalExceptionFilter().catch(error, host);

    expect(response.statusCode).toBe(409);
    expect(response.body).toMatchObject({
      statusCode: 409,
      message: 'That record already exists.',
      code: 'P2002',
      requestId: 'req-12345678',
    });
  });

  it('returns 503 with Retry-After for exhausted transient database failures', () => {
    const { host, response } = mockHost();
    const error = Object.assign(new Error("Can't reach database server at `db:5432`"), {
      name: 'PrismaClientInitializationError',
    });
    new GlobalExceptionFilter().catch(error, host);

    expect(response.statusCode).toBe(503);
    expect(response.headers['Retry-After']).toBe('2');
    expect(response.body).toMatchObject({
      statusCode: 503,
      code: 'SERVICE_UNAVAILABLE',
      requestId: 'req-12345678',
    });
    expect(JSON.stringify(response.body)).not.toContain('db:5432');
  });

  it('hides unexpected error messages behind a generic 500 response', () => {
    const { host, response } = mockHost();
    new GlobalExceptionFilter().catch(new Error('sensitive internal detail'), host);

    expect(response.statusCode).toBe(500);
    expect(response.body).toMatchObject({
      statusCode: 500,
      message: 'Something went wrong. Please try again.',
      requestId: 'req-12345678',
    });
    expect(JSON.stringify(response.body)).not.toContain('sensitive internal detail');
  });
});
