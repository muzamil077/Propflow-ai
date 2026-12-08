import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, type PropertyStatus } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import {
  confirmationDueAt,
  daysSinceConfirmed,
  verificationState,
  verifiedCutoff,
  visibilityCutoff,
} from '../../common/utils/verification';
import { PropertiesService } from '../properties/properties.service';
import { SchedulingService } from '../scheduling/scheduling.service';
import { NotificationsService } from '../notifications/notifications.service';
import { AuditService } from '../audit/audit.service';
import { reference, token } from '../../common/utils/reference';
import {
  InquiryDto,
  OwnerRequestDto,
  PublicAgentQueryDto,
  PublicPropertyQueryDto,
  PublicSearchQueryDto,
  SavedSearchDto,
} from './public.dto';

@Injectable()
export class PublicService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly properties: PropertiesService,
    private readonly scheduling: SchedulingService,
    private readonly notifications: NotificationsService,
    private readonly audit: AuditService,
  ) {}

  async agencies() {
    const visibility = this.publicVisibilityWhere();
    const agencies = await this.prisma.agency.findMany({
      where: { status: 'APPROVED' },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        logoUrl: true,
        brandColor: true,
        city: true,
        areasServed: true,
        phone: true,
        email: true,
        _count: {
          select: {
            properties: { where: visibility },
            members: { where: { isActive: true } },
          },
        },
      },
    });
    return agencies.map((agency) => ({
      ...agency,
      propertyCount: agency._count.properties,
      teamSize: agency._count.members,
    }));
  }

  async agency(slug: string) {
    const visibility = this.publicVisibilityWhere();
    const agency = await this.prisma.agency.findFirst({
      where: { slug, status: 'APPROVED' },
      include: {
        settings: { select: { consentText: true, viewingDurationMinutes: true } },
        properties: {
          where: visibility,
          orderBy: [{ featured: 'desc' }, { lastConfirmedAt: 'desc' }, { listedAt: 'desc' }],
          take: 6,
          include: {
            images: { orderBy: { sortOrder: 'asc' } },
            features: true,
          },
        },
        members: {
          where: { isActive: true, role: { in: ['AGENCY_OWNER', 'MANAGER', 'AGENT'] } },
          include: {
            user: { select: { id: true, name: true, avatarUrl: true } },
          },
          take: 8,
        },
        _count: {
          select: { properties: { where: visibility }, leads: true, members: true },
        },
      },
    });
    if (!agency) throw new NotFoundException('Agency not found.');

    return {
      id: agency.id,
      name: agency.name,
      slug: agency.slug,
      description: agency.description,
      logoUrl: agency.logoUrl,
      brandColor: agency.brandColor,
      city: agency.city,
      areasServed: agency.areasServed,
      phone: agency.phone,
      email: agency.email,
      website: agency.website,
      address: agency.address,
      timezone: agency.timezone,
      consentText: agency.settings?.consentText,
      viewingDurationMinutes: agency.settings?.viewingDurationMinutes,
      counts: {
        properties: agency._count.properties,
        team: agency._count.members,
      },
      featured: agency.properties,
      team: agency.members.map((member) => ({
        id: member.user.id,
        name: member.user.name,
        avatarUrl: member.user.avatarUrl,
        title: member.title,
        role: member.role,
      })),
    };
  }

  async marketplace() {
    const visibility = this.publicVisibilityWhere();
    const now = new Date();
    const featuredOrder: Prisma.PropertyOrderByWithRelationInput[] = [
      { featured: 'desc' },
      { featuredUntil: 'desc' },
      { lastConfirmedAt: 'desc' },
      { listedAt: 'desc' },
    ];
    const listingInclude = {
      images: { orderBy: { sortOrder: 'asc' as const } },
      features: true,
      agency: {
        select: {
          id: true,
          name: true,
          slug: true,
          brandColor: true,
          phone: true,
          email: true,
          city: true,
        },
      },
    } satisfies Prisma.PropertyInclude;

    const [
      featuredSale,
      featuredRent,
      projects,
      agents,
      areaRows,
      liveListings,
      verifiedAgents,
      approvedAgencies,
    ] = await Promise.all([
      this.prisma.property.findMany({
        where: {
          ...visibility,
          purpose: 'SALE',
          OR: [{ featured: true }, { featuredUntil: { gt: now } }],
        },
        include: listingInclude,
        orderBy: featuredOrder,
        take: 4,
      }),
      this.prisma.property.findMany({
        where: {
          ...visibility,
          purpose: 'RENT',
          OR: [{ featured: true }, { featuredUntil: { gt: now } }],
        },
        include: listingInclude,
        orderBy: featuredOrder,
        take: 4,
      }),
      this.prisma.property.findMany({
        where: { ...visibility, isNewProject: true },
        include: listingInclude,
        orderBy: [{ lastConfirmedAt: 'desc' }, { featured: 'desc' }, { handoverAt: 'asc' }],
        take: 3,
      }),
      this.agents({}),
      this.prisma.property.groupBy({
        by: ['community'],
        where: visibility,
        _count: { community: true },
        orderBy: { _count: { community: 'desc' } },
        take: 8,
      }),
      this.prisma.property.count({ where: visibility }),
      this.prisma.agencyMember.count({
        where: {
          isActive: true,
          role: 'AGENT',
          user: { isActive: true, verifiedAgent: true },
          agency: { status: 'APPROVED' },
        },
      }),
      this.prisma.agency.count({ where: { status: 'APPROVED' } }),
    ]);

    const popularAreas = areaRows.map((row) => ({
      name: row.community,
      count: row._count.community,
    }));

    return {
      featuredSale: featuredSale.map((property) => this.decorateProperty(property)),
      featuredRent: featuredRent.map((property) => this.decorateProperty(property)),
      projects: projects.map((property) => this.decorateProperty(property)),
      agents: agents.slice(0, 4),
      popularAreas,
      stats: {
        liveListings,
        verifiedAgents,
        approvedAgencies,
      },
    };
  }

  async search(query: PublicSearchQueryDto) {
    const page = query.page ?? 1;
    const pageSize = Math.min(query.pageSize ?? 12, 48);
    const where: Prisma.PropertyWhereInput = {
      ...this.publicVisibilityWhere(),
    };
    const and: Prisma.PropertyWhereInput[] = [];

    if (query.purpose) where.purpose = query.purpose;
    if (query.type) where.type = query.type;
    if (query.community) {
      where.community = { contains: query.community, mode: 'insensitive' };
    }
    if (query.bedrooms !== undefined) where.bedrooms = { gte: query.bedrooms };
    if (query.bathrooms !== undefined) where.bathrooms = { gte: query.bathrooms };
    if (query.minSize !== undefined) where.sizeSqft = { gte: query.minSize };
    if (query.furnished !== undefined) where.furnished = query.furnished;
    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      where.priceMinor = {
        ...(query.minPrice !== undefined
          ? { gte: BigInt(Math.round(query.minPrice * 100)) }
          : {}),
        ...(query.maxPrice !== undefined
          ? { lte: BigInt(Math.round(query.maxPrice * 100)) }
          : {}),
      };
    }
    if (query.verified) {
      and.push({ lastConfirmedAt: { gte: verifiedCutoff() } });
    }
    if (query.search) {
      and.push({
        OR: [
          { title: { contains: query.search, mode: 'insensitive' } },
          { community: { contains: query.search, mode: 'insensitive' } },
          { description: { contains: query.search, mode: 'insensitive' } },
          { address: { contains: query.search, mode: 'insensitive' } },
          { developerName: { contains: query.search, mode: 'insensitive' } },
          { reference: { contains: query.search, mode: 'insensitive' } },
        ],
      });
    }
    if (query.agency) {
      const agency = await this.prisma.agency.findFirst({
        where: { slug: query.agency, status: 'APPROVED' },
        select: { id: true },
      });
      if (!agency) return { items: [], total: 0, page, pageSize, facets: { communities: [] } };
      where.agencyId = agency.id;
    }
    if (and.length > 0) where.AND = and;

    const orderBy: Prisma.PropertyOrderByWithRelationInput[] =
      query.sort === 'price_asc'
        ? [{ priceMinor: 'asc' }, { lastConfirmedAt: 'desc' }]
        : query.sort === 'price_desc'
          ? [{ priceMinor: 'desc' }, { lastConfirmedAt: 'desc' }]
          : query.sort === 'newest'
            ? [{ listedAt: 'desc' }, { createdAt: 'desc' }]
            : query.sort === 'verified'
              ? [{ lastConfirmedAt: 'desc' }, { featured: 'desc' }]
              : [
                  { featured: 'desc' },
                  { featuredUntil: 'desc' },
                  { lastConfirmedAt: 'desc' },
                  { listedAt: 'desc' },
                ];

    const [items, total, communityRows] = await Promise.all([
      this.prisma.property.findMany({
        where,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          images: { orderBy: { sortOrder: 'asc' } },
          features: true,
          agency: {
            select: {
              id: true,
              name: true,
              slug: true,
              brandColor: true,
              phone: true,
              email: true,
              city: true,
            },
          },
        },
      }),
      this.prisma.property.count({ where }),
      this.prisma.property.groupBy({
        by: ['community'],
        where: this.publicVisibilityWhere(),
        _count: { community: true },
        orderBy: { _count: { community: 'desc' } },
        take: 12,
      }),
    ]);

    return {
      items: items.map((property) => this.decorateProperty(property)),
      total,
      page,
      pageSize,
      facets: {
        communities: communityRows.map((row) => ({
          name: row.community,
          count: row._count.community,
        })),
      },
    };
  }

  async agents(query: PublicAgentQueryDto) {
    const memberships = await this.prisma.agencyMember.findMany({
      where: {
        role: 'AGENT',
        isActive: true,
        user: { isActive: true },
        agency: { status: 'APPROVED' },
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            avatarUrl: true,
            languages: true,
            specialties: true,
            bio: true,
            verifiedAgent: true,
            avgResponseMinutes: true,
            _count: { select: { viewings: true } },
          },
        },
        agency: {
          select: {
            id: true,
            name: true,
            slug: true,
            brandColor: true,
            city: true,
            areasServed: true,
            _count: {
              select: {
                properties: {
                  where: {
                    status: { in: ['AVAILABLE', 'RESERVED'] },
                    lastConfirmedAt: { gte: visibilityCutoff() },
                  },
                },
              },
            },
          },
        },
      },
    });

    const search = query.search?.toLowerCase().trim();
    const language = query.language?.toLowerCase().trim();
    const area = query.area?.toLowerCase().trim();

    return memberships
      .filter((membership) => {
        const haystack = [
          membership.user.name,
          membership.user.bio ?? '',
          ...membership.user.specialties,
          membership.agency.name,
          ...membership.agency.areasServed,
        ]
          .join(' ')
          .toLowerCase();
        if (search && !haystack.includes(search)) return false;
        if (language && !membership.user.languages.some((item) => item.toLowerCase() === language)) {
          return false;
        }
        if (
          area &&
          !membership.agency.areasServed.some((item) => item.toLowerCase().includes(area))
        ) {
          return false;
        }
        if (query.agency && membership.agency.slug !== query.agency) return false;
        return true;
      })
      .sort((a, b) => {
        if (a.user.verifiedAgent !== b.user.verifiedAgent) return a.user.verifiedAgent ? -1 : 1;
        return (a.user.avgResponseMinutes ?? 999) - (b.user.avgResponseMinutes ?? 999);
      })
      .map((membership) => ({
        id: membership.user.id,
        name: membership.user.name,
        title: membership.title,
        email: membership.user.email,
        phone: membership.user.phone,
        avatarUrl: membership.user.avatarUrl,
        languages: membership.user.languages,
        specialties: membership.user.specialties,
        bio: membership.user.bio,
        verified: membership.user.verifiedAgent,
        avgResponseMinutes: membership.user.avgResponseMinutes,
        stats: {
          viewings: membership.user._count.viewings,
        },
        agency: {
          id: membership.agency.id,
          name: membership.agency.name,
          slug: membership.agency.slug,
          brandColor: membership.agency.brandColor,
          city: membership.agency.city,
          areasServed: membership.agency.areasServed,
          propertyCount: membership.agency._count.properties,
        },
      }));
  }

  async agent(id: string) {
    const membership = await this.prisma.agencyMember.findFirst({
      where: {
        userId: id,
        role: 'AGENT',
        isActive: true,
        user: { isActive: true },
        agency: { status: 'APPROVED' },
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            avatarUrl: true,
            languages: true,
            specialties: true,
            bio: true,
            verifiedAgent: true,
            avgResponseMinutes: true,
            _count: { select: { viewings: true } },
          },
        },
        agency: {
          select: {
            id: true,
            name: true,
            slug: true,
            brandColor: true,
            city: true,
            areasServed: true,
            phone: true,
            email: true,
            address: true,
          },
        },
      },
    });
    if (!membership) throw new NotFoundException('Agent not found.');

    const featured = await this.prisma.property.findMany({
      where: { ...this.publicVisibilityWhere(), agencyId: membership.agency.id },
      orderBy: [{ featured: 'desc' }, { lastConfirmedAt: 'desc' }],
      take: 4,
      include: {
        images: { orderBy: { sortOrder: 'asc' } },
        features: true,
        agency: {
          select: {
            id: true,
            name: true,
            slug: true,
            brandColor: true,
            phone: true,
            email: true,
            city: true,
          },
        },
      },
    });

    return {
      id: membership.user.id,
      name: membership.user.name,
      title: membership.title,
      email: membership.user.email,
      phone: membership.user.phone,
      avatarUrl: membership.user.avatarUrl,
      languages: membership.user.languages,
      specialties: membership.user.specialties,
      bio: membership.user.bio,
      verified: membership.user.verifiedAgent,
      avgResponseMinutes: membership.user.avgResponseMinutes,
      stats: {
        viewings: membership.user._count.viewings,
      },
      agency: membership.agency,
      listings: featured.map((property) => this.decorateProperty(property)),
    };
  }

  async projects() {
    const items = await this.prisma.property.findMany({
      where: { ...this.publicVisibilityWhere(), isNewProject: true },
      orderBy: [{ featured: 'desc' }, { handoverAt: 'asc' }, { lastConfirmedAt: 'desc' }],
      include: {
        images: { orderBy: { sortOrder: 'asc' } },
        features: true,
        agency: {
          select: {
            id: true,
            name: true,
            slug: true,
            brandColor: true,
            phone: true,
            email: true,
            city: true,
          },
        },
      },
    });

    const developers = new Map<
      string,
      { name: string; count: number; fromPriceMinor: string; earliestHandover: string | null }
    >();
    for (const item of items) {
      const developer = item.developerName ?? 'Developer';
      const current = developers.get(developer);
      if (!current) {
        developers.set(developer, {
          name: developer,
          count: 1,
          fromPriceMinor: item.priceMinor.toString(),
          earliestHandover: item.handoverAt?.toISOString() ?? null,
        });
      } else {
        current.count += 1;
        if (item.priceMinor < BigInt(current.fromPriceMinor)) {
          current.fromPriceMinor = item.priceMinor.toString();
        }
        if (
          item.handoverAt &&
          (!current.earliestHandover ||
            item.handoverAt.toISOString() < current.earliestHandover)
        ) {
          current.earliestHandover = item.handoverAt.toISOString();
        }
      }
    }

    return {
      items: items.map((property) => this.decorateProperty(property)),
      total: items.length,
      developers: Array.from(developers.values()),
    };
  }

  async createOwnerRequest(dto: OwnerRequestDto) {
    if (!dto.consentContact) {
      throw new BadRequestException(
        'Please agree to be contacted about your property before submitting.',
      );
    }

    let agency = dto.agencySlug
      ? await this.prisma.agency.findFirst({
          where: { slug: dto.agencySlug, status: 'APPROVED' },
        })
      : await this.prisma.agency.findFirst({
          where: {
            status: 'APPROVED',
            OR: [
              { areasServed: { has: dto.community } },
              { city: { equals: dto.community, mode: 'insensitive' } },
            ],
          },
          orderBy: { createdAt: 'asc' },
        });

    if (!agency && !dto.agencySlug) {
      agency = await this.prisma.agency.findFirst({
        where: { status: 'APPROVED' },
        orderBy: { createdAt: 'asc' },
      });
    }
    if (!agency) throw new NotFoundException('No approved agency is available for this request.');

    const agent = await this.prisma.agencyMember.findFirst({
      where: { agencyId: agency.id, role: 'AGENT', isActive: true, user: { isActive: true } },
      include: { user: { select: { id: true, name: true, verifiedAgent: true } } },
      orderBy: [{ user: { verifiedAgent: 'desc' } }, { createdAt: 'asc' }],
    });

    const request = await this.prisma.ownerRequest.create({
      data: {
        reference: reference('OR'),
        name: dto.name.trim(),
        email: dto.email.toLowerCase().trim(),
        phone: dto.phone?.trim() || null,
        kind: dto.kind,
        propertyType: dto.propertyType,
        community: dto.community.trim(),
        bedrooms: dto.bedrooms,
        expectedPriceMinor:
          dto.expectedPriceAed !== undefined
            ? BigInt(Math.round(dto.expectedPriceAed * 100))
            : null,
        notes: dto.notes?.trim() || null,
        status: 'ROUTED',
        agencyId: agency.id,
        assignedToId: agent?.user.id ?? null,
      },
      include: {
        agency: { select: { id: true, name: true, slug: true, phone: true, email: true } },
        assignedTo: { select: { id: true, name: true } },
      },
    });

    await this.notifications.createForManagers(agency.id, {
      type: 'NEW_LEAD',
      title: `New owner ${dto.kind === 'SELL' ? 'valuation' : 'rental'} request`,
      body: `${request.name} submitted a ${dto.community} ${dto.kind === 'SELL' ? 'sale' : 'rental'} request. Reference ${request.reference}.`,
      metadata: { ownerRequestId: request.id, reference: request.reference },
    });
    if (request.assignedToId) {
      await this.notifications.create({
        agencyId: agency.id,
        userId: request.assignedToId,
        type: 'NEW_LEAD',
        title: 'New owner request assigned to you',
        body: `${request.name} · ${request.community} · ${request.reference}`,
        metadata: { ownerRequestId: request.id },
      });
    }

    await this.audit.log({
      agencyId: agency.id,
      action: 'owner_request.created',
      entity: 'OwnerRequest',
      entityId: request.id,
      after: { reference: request.reference, community: request.community, status: request.status },
    });

    return {
      ok: true,
      reference: request.reference,
      status: request.status,
      agency: request.agency,
      assignedTo: request.assignedTo,
      message:
        'Thanks — your request has been sent to an approved agency. Nothing is published publicly until a verified agent reviews the property and you approve the listing.',
    };
  }

  async createSavedSearch(dto: SavedSearchDto, buyerId?: string) {
    const buyer = buyerId
      ? await this.prisma.user.findFirst({
          where: { id: buyerId, isBuyer: true, isActive: true },
          select: { id: true, email: true },
        })
      : null;

    const saved = await this.prisma.savedSearch.create({
      data: {
        token: token(24),
        email: (buyer?.email ?? dto.email).toLowerCase().trim(),
        name: dto.name?.trim() || null,
        purpose: dto.purpose,
        filters: dto.filters as Prisma.InputJsonValue,
        alertsEnabled: dto.alertsEnabled ?? true,
        buyerId: buyer?.id ?? null,
      },
    });

    return {
      ok: true,
      token: saved.token,
      email: saved.email,
      alertsEnabled: saved.alertsEnabled,
      message:
        'Search saved. We will email you when a new verified property matches — you can unsubscribe from any alert.',
    };
  }

  async savedSearch(tokenValue: string) {
    const saved = await this.prisma.savedSearch.findUnique({ where: { token: tokenValue } });
    if (!saved) throw new NotFoundException('Saved search not found.');
    return {
      id: saved.id,
      email: saved.email,
      name: saved.name,
      purpose: saved.purpose,
      filters: saved.filters,
      alertsEnabled: saved.alertsEnabled,
      createdAt: saved.createdAt,
      lastAlertAt: saved.lastAlertAt,
    };
  }

  async setSavedSearchAlerts(tokenValue: string, alertsEnabled: boolean) {
    const saved = await this.prisma.savedSearch.findUnique({ where: { token: tokenValue } });
    if (!saved) throw new NotFoundException('Saved search not found.');
    const updated = await this.prisma.savedSearch.update({
      where: { id: saved.id },
      data: { alertsEnabled },
    });
    return { ok: true, alertsEnabled: updated.alertsEnabled };
  }

  private publicVisibilityWhere(): Prisma.PropertyWhereInput {
    return {
      status: { in: ['AVAILABLE', 'RESERVED'] },
      lastConfirmedAt: { gte: visibilityCutoff() },
      // Only approved agencies may appear on the public marketplace.
      agency: { status: 'APPROVED' },
    };
  }

  private decorateProperty<
    T extends { lastConfirmedAt: Date | null; status: PropertyStatus | string; priceMinor: bigint },
  >(property: T) {
    const days = daysSinceConfirmed(property.lastConfirmedAt);
    const verification = verificationState(property.lastConfirmedAt);
    const dueAt = confirmationDueAt(property.lastConfirmedAt);

    return {
      ...property,
      priceMinor: property.priceMinor.toString(),
      verified: verification === 'VERIFIED' && property.status === 'AVAILABLE',
      verification,
      daysSinceConfirmed: days,
      confirmationDueAt: dueAt ? dueAt.toISOString() : null,
    };
  }

  async listings(slug: string, query: PublicPropertyQueryDto) {
    return this.properties.publicListings(slug, query);
  }

  async listing(id: string) {
    return this.properties.publicListing(id);
  }

  async createInquiry(slug: string, dto: InquiryDto, buyerId?: string) {
    const agency = await this.prisma.agency.findFirst({
      where: { slug, status: 'APPROVED' },
      include: { settings: true },
    });
    if (!agency) throw new NotFoundException('Agency not found.');

    const buyer = buyerId
      ? await this.prisma.user.findFirst({
          where: { id: buyerId, isBuyer: true, isActive: true },
          select: { id: true, email: true },
        })
      : null;
    if (!dto.email && !dto.phone && !buyer?.email) {
      throw new BadRequestException('Please add an email or phone number so the team can reach you.');
    }

    let property = null;
    if (dto.propertyId) {
      property = await this.prisma.property.findFirst({
        where: { id: dto.propertyId, agencyId: agency.id },
        select: { id: true, title: true, purpose: true, community: true },
      });
      if (!property) throw new NotFoundException('Property not found.');
    }

    const email = dto.email?.toLowerCase().trim();
    const phone = dto.phone?.trim();

    const existing = await this.prisma.lead.findFirst({
      where: {
        agencyId: agency.id,
        OR: [...(email ? [{ email }] : []), ...(phone ? [{ phone }] : [])],
      },
      orderBy: { createdAt: 'desc' },
    });

    const agentId = agency.settings?.autoAssign
      ? await this.scheduling.pickAgent(agency.id).catch(() => null)
      : null;

    const lead = await this.prisma.$transaction(async (tx) => {
      if (existing) {
        const updated = await tx.lead.update({
          where: { id: existing.id },
          data: {
            firstName: dto.firstName.trim(),
            lastName: dto.lastName?.trim() || existing.lastName,
            email: email ?? existing.email ?? buyer?.email ?? null,
            phone: phone ?? existing.phone,
            ...(buyer && !existing.buyerId ? { buyerId: buyer.id } : {}),
            lastActivityAt: new Date(),
            lastInboundAt: new Date(),
            status: existing.status === 'NEW' ? 'QUALIFYING' : existing.status,
            consentEmail: dto.consentEmail ?? existing.consentEmail,
            consentAt: dto.consentEmail ? new Date() : existing.consentAt,
            consentSource: dto.consentEmail ? 'WEBSITE_FORM' : existing.consentSource,
            unsubscribeToken: existing.unsubscribeToken ?? token(24),
            ...(property && !existing.primaryPropertyId ? { primaryPropertyId: property.id } : {}),
          },
        });
        if (property) {
          await tx.leadProperty.upsert({
            where: { leadId_propertyId: { leadId: existing.id, propertyId: property.id } },
            update: {},
            create: { leadId: existing.id, propertyId: property.id },
          });
        }
        return updated;
      }

      const created = await tx.lead.create({
        data: {
          agencyId: agency.id,
          reference: reference('LD'),
          firstName: dto.firstName.trim(),
          lastName: dto.lastName?.trim() || null,
          email: email ?? buyer?.email ?? null,
          phone: phone ?? null,
          buyerId: buyer?.id ?? null,
          source: 'WEBSITE_FORM',
          status: 'QUALIFYING',
          intent: property ? (property.purpose === 'RENT' ? 'RENT' : 'BUY') : 'UNKNOWN',
          primaryPropertyId: property?.id,
          assignedToId: agentId,
          assignedAt: agentId ? new Date() : null,
          consentEmail: dto.consentEmail ?? false,
          consentAt: dto.consentEmail ? new Date() : null,
          consentSource: dto.consentEmail ? 'WEBSITE_FORM' : null,
          unsubscribeToken: token(24),
          lastActivityAt: new Date(),
          lastInboundAt: new Date(),
          ...(property
            ? { propertyLinks: { create: { propertyId: property.id } } }
            : {}),
          ...(dto.consentEmail
            ? {
                consentRecords: {
                  create: {
                    channel: 'EMAIL',
                    granted: true,
                    source: 'WEBSITE_FORM',
                  },
                },
              }
            : {}),
        },
      });
      return created;
    });

    await this.notifications.createForManagers(agency.id, {
      leadId: lead.id,
      type: 'NEW_LEAD',
      title: property ? `New inquiry: ${property.title}` : 'New website inquiry',
      body: `${lead.firstName} ${lead.lastName ?? ''} submitted an inquiry${
        dto.message ? `: "${dto.message.slice(0, 140)}"` : '.'
      }`,
      metadata: { source: 'WEBSITE_FORM' },
    });

    if (agentId) {
      await this.notifications.create({
        agencyId: agency.id,
        userId: agentId,
        leadId: lead.id,
        type: 'NEW_LEAD',
        title: 'New lead assigned to you',
        body: `${lead.firstName} ${lead.lastName ?? ''} submitted a website inquiry.`,
      });
    }

    await this.audit.log({
      agencyId: agency.id,
      action: 'lead.created_from_form',
      entity: 'Lead',
      entityId: lead.id,
      after: { propertyId: property?.id ?? null, source: 'WEBSITE_FORM', buyerId: buyer?.id ?? null },
    });

    return {
      ok: true,
      leadId: lead.id,
      reference: lead.reference,
      message: 'Thanks — your inquiry has been sent. An agent will be in touch shortly.',
    };
  }

  async getViewing(manageToken: string) {
    return this.scheduling.getByToken(manageToken);
  }

  async cancelViewing(manageToken: string) {
    return this.scheduling.cancelByToken(manageToken);
  }

  async rescheduleViewing(manageToken: string, startsAt: string) {
    return this.scheduling.rescheduleByToken(manageToken, startsAt);
  }

  async getUnsubscribe(unsubscribeToken: string) {
    const lead = await this.prisma.lead.findUnique({
      where: { unsubscribeToken },
      include: {
        agency: { select: { name: true, slug: true, brandColor: true, logoUrl: true } },
        optOut: true,
      },
    });
    if (!lead) throw new NotFoundException('This unsubscribe link is not valid.');
    return {
      name: lead.firstName,
      email: lead.email,
      agency: lead.agency,
      alreadyOptedOut: Boolean(lead.optOut),
      status: lead.status,
    };
  }

  async unsubscribe(unsubscribeToken: string, reason?: string) {
    const lead = await this.prisma.lead.findUnique({
      where: { unsubscribeToken },
      include: { agency: true },
    });
    if (!lead) throw new NotFoundException('This unsubscribe link is not valid.');

    await this.prisma.$transaction(async (tx) => {
      await tx.optOut.upsert({
        where: { leadId: lead.id },
        update: { reason: reason ?? 'Unsubscribed from email link' },
        create: {
          leadId: lead.id,
          token: token(24),
          email: lead.email,
          reason: reason ?? 'Unsubscribed from email link',
          source: 'EMAIL_LINK',
        },
      });
      await tx.lead.update({
        where: { id: lead.id },
        data: {
          status: 'OPTED_OUT',
          consentEmail: false,
          consentWhatsapp: false,
          nextFollowUpAt: null,
          lastActivityAt: new Date(),
        },
      });
      await tx.consentRecord.create({
        data: { leadId: lead.id, channel: 'EMAIL', granted: false, source: 'EMAIL_LINK' },
      });
      const sequence = await tx.followUpSequence.findUnique({ where: { leadId: lead.id } });
      if (sequence) {
        await tx.followUpSequence.update({
          where: { id: sequence.id },
          data: { status: 'STOPPED', stoppedAt: new Date(), stopReason: 'Lead unsubscribed' },
        });
        await tx.followUpMessage.updateMany({
          where: { sequenceId: sequence.id, status: 'PENDING' },
          data: { status: 'CANCELLED' },
        });
      }
    });

    await this.audit.log({
      agencyId: lead.agencyId,
      action: 'lead.unsubscribed',
      entity: 'Lead',
      entityId: lead.id,
      after: { source: 'EMAIL_LINK', reason: reason ?? null },
    });

    return {
      ok: true,
      agency: { name: lead.agency.name, slug: lead.agency.slug },
      message: `You've been removed from ${lead.agency.name}'s emails. You will not receive further follow-ups.`,
    };
  }
}
