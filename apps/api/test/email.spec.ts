import {
  EmailDeliveryError,
  EmailService,
  renderEmailHtml,
} from '../src/modules/email/email.service';
import type { PrismaService } from '../src/common/prisma/prisma.service';

function createHarness() {
  const created = { id: 'email-1', status: 'QUEUED' };
  const prisma = {
    emailNotification: {
      create: jest.fn().mockResolvedValue(created),
      update: jest.fn().mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({
        ...created,
        ...data,
      })),
      findMany: jest.fn(),
    },
  };
  const service = new EmailService(prisma as unknown as PrismaService);
  return { service, prisma };
}

const INPUT = {
  agencyId: 'agency-1',
  to: 'buyer@example.com',
  subject: 'Viewing confirmed',
  body: 'Hi <b>there</b>,\n\nSee you soon.',
};

describe('EmailService', () => {
  const originalKey = process.env.RESEND_API_KEY;

  afterEach(() => {
    if (originalKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = originalKey;
    jest.restoreAllMocks();
  });

  it('escapes user-supplied HTML and preserves lines', () => {
    const html = renderEmailHtml('Hi <script>alert("x")</script>\n\nThanks & bye');
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');
    expect(html).toContain('<p>&nbsp;</p>');
    expect(html).toContain('Thanks &amp; bye');
  });

  it('creates a QUEUED record before calling Resend and marks it SENT', async () => {
    process.env.RESEND_API_KEY = 're_test_key';
    const { service, prisma } = createHarness();
    const order: string[] = [];
    prisma.emailNotification.create.mockImplementation(async () => {
      order.push('create');
      return { id: 'email-1', status: 'QUEUED' };
    });
    const fetchSpy = jest.spyOn(globalThis, 'fetch').mockImplementation(async () => {
      order.push('fetch');
      return {
        ok: true,
        json: async () => ({ id: 'resend-1' }),
      } as unknown as Response;
    });
    prisma.emailNotification.update.mockImplementation(
      async ({ data }: { data: Record<string, unknown> }) => {
        order.push('update');
        return { id: 'email-1', ...data };
      },
    );

    await service.send({ ...INPUT, subject: 'Hello\r\nBcc: attacker' });

    expect(order).toEqual(['create', 'fetch', 'update']);
    expect(prisma.emailNotification.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        status: 'QUEUED',
        provider: 'resend',
        subject: 'Hello Bcc: attacker',
      }),
    });
    const request = fetchSpy.mock.calls[0]?.[1] as RequestInit;
    const payload = JSON.parse(String(request.body)) as { html: string; subject: string };
    expect(payload.subject).toBe('Hello Bcc: attacker');
    expect(payload.html).toContain('Hi &lt;b&gt;there&lt;/b&gt;');
    expect(request.signal).toBeInstanceOf(AbortSignal);

    expect(prisma.emailNotification.update).toHaveBeenCalledWith({
      where: { id: 'email-1' },
      data: expect.objectContaining({ status: 'SENT', providerId: 'resend-1' }),
    });
    const updateData = prisma.emailNotification.update.mock.calls[0][0].data as {
      sentAt?: Date;
    };
    expect(updateData.sentAt).toBeInstanceOf(Date);
  });

  it('records FAILED and signals failure when the provider rejects the request', async () => {
    process.env.RESEND_API_KEY = 're_test_key';
    const { service, prisma } = createHarness();
    jest.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 500,
      text: async () => 'provider exploded',
    } as unknown as Response);

    await expect(service.send(INPUT)).rejects.toBeInstanceOf(EmailDeliveryError);

    expect(prisma.emailNotification.update).toHaveBeenCalledWith({
      where: { id: 'email-1' },
      data: { status: 'FAILED', error: 'provider exploded' },
    });
  });

  it('records FAILED and signals failure when the network call throws', async () => {
    process.env.RESEND_API_KEY = 're_test_key';
    const { service, prisma } = createHarness();
    jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('socket hang up'));

    await expect(service.send(INPUT)).rejects.toThrow(/Email delivery failed/);

    expect(prisma.emailNotification.update).toHaveBeenCalledWith({
      where: { id: 'email-1' },
      data: { status: 'FAILED', error: 'socket hang up' },
    });
  });

  it('records FAILED and signals failure when the provider times out', async () => {
    process.env.RESEND_API_KEY = 're_test_key';
    const { service, prisma } = createHarness();
    const timeoutError = Object.assign(new Error('The operation was aborted due to timeout'), {
      name: 'TimeoutError',
    });
    jest.spyOn(globalThis, 'fetch').mockRejectedValue(timeoutError);

    await expect(service.send(INPUT)).rejects.toThrow(/timed out/);

    expect(prisma.emailNotification.update).toHaveBeenCalledWith({
      where: { id: 'email-1' },
      data: { status: 'FAILED', error: 'Email provider request timed out.' },
    });
  });

  it('does not contact the provider when the outbox record cannot be created', async () => {
    process.env.RESEND_API_KEY = 're_test_key';
    const { service, prisma } = createHarness();
    prisma.emailNotification.create.mockRejectedValue(new Error('database down'));
    const fetchSpy = jest.spyOn(globalThis, 'fetch');

    await expect(service.send(INPUT)).rejects.toThrow('database down');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('uses the mock outbox when no Resend key is configured', async () => {
    delete process.env.RESEND_API_KEY;
    const { service, prisma } = createHarness();
    const fetchSpy = jest.spyOn(globalThis, 'fetch');

    await service.send(INPUT);

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(prisma.emailNotification.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ status: 'QUEUED', provider: 'mock' }),
    });
    expect(prisma.emailNotification.update).toHaveBeenCalledWith({
      where: { id: 'email-1' },
      data: expect.objectContaining({ status: 'SENT' }),
    });
  });
});
