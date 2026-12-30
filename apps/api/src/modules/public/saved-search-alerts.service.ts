import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Prisma, type SavedSearch } from '@prisma/client';
import { formatAed, PROPERTY_TYPES, type PropertyType } from '@propflow/shared';
import { JobLockService } from '../../common/jobs/job-lock.service';
import { PrismaService } from '../../common/prisma/prisma.service';
import { visibilityCutoff, verifiedCutoff } from '../../common/utils/verification';
import { EmailService } from '../email/email.service';

interface AlertRunResult {
  searches: number;
  alertsSent: number;
  listingsMatched: number;
}

const EMPTY_RESULT: AlertRunResult = { searches: 0, alertsSent: 0, listingsMatched: 0 };
const ALERT_JOB_LOCK_KEY = 'job:saved-search-alerts';
// Covers 200 searches even if every provider call hits its 10s timeout.
const ALERT_JOB_LOCK_TTL_MS = 45 * 60_000;

@Injectable()
export class SavedSearchAlertsService {
  private readonly logger = new Logger(SavedSearchAlertsService.name);
  private running = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly email: EmailService,
    private readonly jobLocks: JobLockService,
  ) {}

  @Cron(CronExpression.EVERY_5_MINUTES)
  async runDue() {
    try {
      const result = await this.run();
      if (result.searches > 0 || result.alertsSent > 0) {
        this.logger.log(
          `Saved-search alerts: ${result.searches} searches, ${result.alertsSent} alerts, ${result.listingsMatched} matches`,
        );
      }
    } catch (error) {
      this.logger.error(
        `Saved-search alert cron failed: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  /**
   * Email one digest per saved search for listings published since the last
   * alert. The same public visibility rules as the marketplace are enforced so
   * alerts can never mention hidden, stale or unapproved-agency listings.
   */
  async run(): Promise<AlertRunResult> {
    if (this.running) return EMPTY_RESULT;
    this.running = true;
    try {
      const outcome = await this.jobLocks.runExclusive(
        ALERT_JOB_LOCK_KEY,
        ALERT_JOB_LOCK_TTL_MS,
        () => this.runUnlocked(),
      );
      return outcome.acquired && outcome.result ? outcome.result : EMPTY_RESULT;
    } finally {
      this.running = false;
    }
  }

  private async runUnlocked(): Promise<AlertRunResult> {
    let alertsSent = 0;
    let listingsMatched = 0;
    let searches = 0;

    const savedSearches = await this.prisma.savedSearch.findMany({
      where: { alertsEnabled: true },
      orderBy: { createdAt: 'asc' },
      take: 200,
    });
    searches = savedSearches.length;

    for (const saved of savedSearches) {
      try {
        const matched = await this.processSearch(saved);
        listingsMatched += matched;
        if (matched > 0) alertsSent += 1;
      } catch (error) {
        this.logger.warn(
          `Saved-search alert for ${saved.email} failed: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }

    return { searches, alertsSent, listingsMatched };
  }

  private async processSearch(saved: SavedSearch): Promise<number> {
    const since = saved.lastAlertAt ?? saved.createdAt;
    const where = this.buildWhere(saved, since);

    const [matches, total] = await Promise.all([
      this.prisma.property.findMany({
        where,
        orderBy: [{ listedAt: 'desc' }, { createdAt: 'desc' }],
        take: 6,
        include: {
          agency: { select: { name: true } },
          images: { orderBy: { sortOrder: 'asc' }, take: 1 },
        },
      }),
      this.prisma.property.count({ where }),
    ]);

    if (matches.length === 0) return 0;

    const webUrl = process.env.WEB_URL ?? 'http://localhost:3001';
    const purposeLabel = saved.purpose === 'RENT' ? 'rental' : saved.purpose === 'SALE' ? 'home' : 'property';
    const name = saved.name ? ` “${saved.name}”` : '';
    const subject = `${total} new ${purposeLabel}${total === 1 ? '' : 's'} match${total === 1 ? 'es' : ''} your saved search${name}`;
    const lines = matches.map((property) => {
      const details = [
        property.bedrooms === 0 ? 'Studio' : `${property.bedrooms}-bed`,
        property.community,
        property.agency.name,
      ]
        .filter(Boolean)
        .join(' · ');
      return `• ${formatAed(property.priceMinor)} — ${property.title}\n  ${details}\n  ${webUrl}/properties/${property.id}`;
    });

    const body = [
      `Hi ${saved.name?.trim() || 'there'},`,
      '',
      `${total} new listing${total === 1 ? '' : 's'} match${total === 1 ? 'es' : ''} your saved search${name} on PropFlow AI:`,
      '',
      ...lines,
      '',
      `Manage this search or turn off alerts: ${webUrl}/saved-searches/${saved.token}`,
      '',
      'You received this because you saved a search on PropFlow AI. Every listing shown is published by an approved agency and recently confirmed.',
      '',
      '— PropFlow AI',
    ].join('\n');

    await this.email.send({
      agencyId: matches[0].agencyId,
      to: saved.email,
      subject,
      body,
    });

    await this.prisma.savedSearch.update({
      where: { id: saved.id },
      data: { lastAlertAt: new Date() },
    });

    return total;
  }

  private buildWhere(saved: SavedSearch, since: Date): Prisma.PropertyWhereInput {
    const filters = (saved.filters ?? {}) as Record<string, unknown>;
    const text = (key: string) =>
      typeof filters[key] === 'string' ? (filters[key] as string).trim() : '';
    const number = (key: string) => {
      const raw = filters[key];
      if (raw === undefined || raw === null || raw === '') return undefined;
      const parsed = Number(raw);
      return Number.isFinite(parsed) ? parsed : undefined;
    };

    const where: Prisma.PropertyWhereInput = {
      status: { in: ['AVAILABLE', 'RESERVED'] },
      lastConfirmedAt: { gte: visibilityCutoff() },
      agency: { status: 'APPROVED' },
      listedAt: { gt: since },
    };

    if (saved.purpose) where.purpose = saved.purpose;

    const community = text('community');
    if (community) where.community = { contains: community, mode: 'insensitive' };

    const type = text('type');
    if ((PROPERTY_TYPES as readonly string[]).includes(type)) {
      where.type = type as PropertyType;
    }

    const bedrooms = number('bedrooms');
    if (bedrooms !== undefined) where.bedrooms = { gte: bedrooms };

    const bathrooms = number('bathrooms');
    if (bathrooms !== undefined) where.bathrooms = { gte: bathrooms };

    const minSize = number('minSize');
    if (minSize !== undefined) where.sizeSqft = { gte: minSize };

    if (text('furnished') === 'true') where.furnished = true;

    const minPrice = number('minPrice');
    const maxPrice = number('maxPrice');
    if (minPrice !== undefined || maxPrice !== undefined) {
      where.priceMinor = {
        ...(minPrice !== undefined ? { gte: BigInt(Math.round(minPrice * 100)) } : {}),
        ...(maxPrice !== undefined ? { lte: BigInt(Math.round(maxPrice * 100)) } : {}),
      };
    }

    const conditions: Prisma.PropertyWhereInput[] = [];
    if (text('verified') === 'true') {
      conditions.push({ lastConfirmedAt: { gte: verifiedCutoff() } });
    }

    const search = text('search');
    if (search) {
      conditions.push({
        OR: [
          { title: { contains: search, mode: 'insensitive' } },
          { community: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
          { address: { contains: search, mode: 'insensitive' } },
          { developerName: { contains: search, mode: 'insensitive' } },
          { reference: { contains: search, mode: 'insensitive' } },
        ],
      });
    }

    if (conditions.length > 0) where.AND = conditions;
    return where;
  }
}
