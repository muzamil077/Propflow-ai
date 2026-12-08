import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../common/prisma/prisma.service';
import {
  daysSinceConfirmed,
  verificationState,
  visibilityCutoff,
} from '../../common/utils/verification';
import type { AddFavoriteDto, UpdateBuyerProfileDto } from './buyer.dto';

const favoriteInclude = {
  property: {
    include: {
      images: { take: 1, orderBy: { sortOrder: 'asc' } },
      agency: { select: { id: true, name: true, slug: true, brandColor: true, status: true } },
    },
  },
} satisfies Prisma.FavoriteInclude;

const enquiryInclude = {
  agency: { select: { id: true, name: true, slug: true, brandColor: true } },
  primaryProperty: {
    select: {
      id: true,
      title: true,
      community: true,
      priceMinor: true,
      purpose: true,
      images: { take: 1, orderBy: { sortOrder: 'asc' } },
    },
  },
  conversations: {
    take: 1,
    orderBy: { lastMessageAt: 'desc' },
    select: {
      id: true,
      mode: true,
      lastMessageAt: true,
      messages: {
        take: 1,
        orderBy: { createdAt: 'desc' },
        select: { role: true, content: true, createdAt: true },
      },
    },
  },
} satisfies Prisma.LeadInclude;

type EnquiryRow = Prisma.LeadGetPayload<{ include: typeof enquiryInclude }>;

@Injectable()
export class BuyerService {
  constructor(private readonly prisma: PrismaService) {}

  async overview(userId: string) {
    const now = new Date();
    const [profile, favoriteCount, enquiryCount, savedSearchCount, viewingCount, nextViewing, recentEnquiries] =
      await Promise.all([
        this.prisma.user.findFirst({
          where: { id: userId, isBuyer: true, isActive: true },
          select: { id: true, name: true, email: true, phone: true, createdAt: true },
        }),
        this.prisma.favorite.count({ where: { userId } }),
        this.prisma.lead.count({ where: { buyerId: userId } }),
        this.prisma.savedSearch.count({ where: { buyerId: userId } }),
        this.prisma.viewing.count({ where: { lead: { buyerId: userId } } }),
        this.prisma.viewing.findFirst({
          where: {
            lead: { buyerId: userId },
            startsAt: { gte: now },
            status: { in: ['SCHEDULED', 'CONFIRMED', 'RESCHEDULED'] },
          },
          orderBy: { startsAt: 'asc' },
          include: {
            property: {
              select: {
                id: true,
                title: true,
                community: true,
                images: { take: 1, orderBy: { sortOrder: 'asc' } },
              },
            },
            agency: { select: { id: true, name: true, slug: true, brandColor: true } },
            agent: { select: { id: true, name: true } },
          },
        }),
        this.prisma.lead.findMany({
          where: { buyerId: userId },
          orderBy: { lastActivityAt: 'desc' },
          take: 3,
          include: enquiryInclude,
        }),
      ]);

    if (!profile) throw new NotFoundException('Buyer account not found.');

    return {
      profile,
      counts: {
        favorites: favoriteCount,
        enquiries: enquiryCount,
        savedSearches: savedSearchCount,
        viewings: viewingCount,
      },
      nextViewing: nextViewing
        ? {
            id: nextViewing.id,
            reference: nextViewing.reference,
            startsAt: nextViewing.startsAt,
            endsAt: nextViewing.endsAt,
            status: nextViewing.status,
            manageToken: nextViewing.manageToken,
            property: nextViewing.property
              ? {
                  id: nextViewing.property.id,
                  title: nextViewing.property.title,
                  community: nextViewing.property.community,
                  image: nextViewing.property.images[0]?.url ?? null,
                }
              : null,
            agency: nextViewing.agency,
            agent: nextViewing.agent,
          }
        : null,
      recentEnquiries: recentEnquiries.map((row) => this.mapEnquiry(row)),
    };
  }

  async favorites(userId: string) {
    const rows = await this.prisma.favorite.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: favoriteInclude,
    });
    const cutoff = visibilityCutoff();

    return {
      items: rows.map((row) => {
        const property = row.property;
        const available =
          property.agency.status === 'APPROVED' &&
          (property.status === 'AVAILABLE' || property.status === 'RESERVED') &&
          Boolean(property.lastConfirmedAt && property.lastConfirmedAt >= cutoff);

        return {
          id: row.id,
          propertyId: row.propertyId,
          createdAt: row.createdAt,
          available,
          property: {
            id: property.id,
            title: property.title,
            community: property.community,
            purpose: property.purpose,
            type: property.type,
            status: property.status,
            priceMinor: property.priceMinor.toString(),
            currency: property.currency,
            bedrooms: property.bedrooms,
            bathrooms: property.bathrooms,
            sizeSqft: property.sizeSqft,
            lastConfirmedAt: property.lastConfirmedAt,
            daysSinceConfirmed: daysSinceConfirmed(property.lastConfirmedAt),
            verification: verificationState(property.lastConfirmedAt),
            images: property.images,
            agency: {
              id: property.agency.id,
              name: property.agency.name,
              slug: property.agency.slug,
              brandColor: property.agency.brandColor,
            },
          },
        };
      }),
    };
  }

  async favoriteIds(userId: string) {
    const rows = await this.prisma.favorite.findMany({
      where: { userId },
      select: { propertyId: true },
    });
    return { ids: rows.map((row) => row.propertyId) };
  }

  async addFavorite(userId: string, dto: AddFavoriteDto) {
    const property = await this.prisma.property.findFirst({
      where: {
        id: dto.propertyId,
        status: { in: ['AVAILABLE', 'RESERVED'] },
        lastConfirmedAt: { gte: visibilityCutoff() },
        agency: { status: 'APPROVED' },
      },
      select: { id: true },
    });
    if (!property) throw new NotFoundException('This home is no longer available.');

    await this.prisma.favorite.upsert({
      where: { userId_propertyId: { userId, propertyId: property.id } },
      update: {},
      create: { userId, propertyId: property.id },
    });

    return { ok: true, favorited: true };
  }

  async removeFavorite(userId: string, propertyId: string) {
    await this.prisma.favorite.deleteMany({ where: { userId, propertyId } });
    return { ok: true, favorited: false };
  }

  async enquiries(userId: string) {
    const rows = await this.prisma.lead.findMany({
      where: { buyerId: userId },
      orderBy: { lastActivityAt: 'desc' },
      include: enquiryInclude,
    });
    return { items: rows.map((row) => this.mapEnquiry(row)) };
  }

  async enquiry(userId: string, id: string) {
    const lead = await this.prisma.lead.findFirst({
      where: { id, buyerId: userId },
      include: {
        agency: { select: { id: true, name: true, slug: true, brandColor: true, phone: true, email: true } },
        primaryProperty: {
          include: { images: { take: 1, orderBy: { sortOrder: 'asc' } } },
        },
        propertyLinks: {
          include: {
            property: {
              include: { images: { take: 1, orderBy: { sortOrder: 'asc' } } },
            },
          },
        },
        conversations: {
          orderBy: { createdAt: 'asc' },
          include: {
            assignedAgent: { select: { id: true, name: true } },
            messages: {
              orderBy: { createdAt: 'asc' },
              include: { agent: { select: { name: true } } },
            },
          },
        },
        viewings: {
          orderBy: { startsAt: 'asc' },
          include: {
            property: {
              select: {
                id: true,
                title: true,
                community: true,
                images: { take: 1, orderBy: { sortOrder: 'asc' } },
              },
            },
            agent: { select: { id: true, name: true } },
          },
        },
      },
    });
    if (!lead) throw new NotFoundException('Enquiry not found.');

    const properties = new Map<
      string,
      { id: string; title: string; community: string; priceMinor: string; images: Array<{ url: string; alt: string | null }> }
    >();
    if (lead.primaryProperty) {
      properties.set(lead.primaryProperty.id, {
        id: lead.primaryProperty.id,
        title: lead.primaryProperty.title,
        community: lead.primaryProperty.community,
        priceMinor: lead.primaryProperty.priceMinor.toString(),
        images: lead.primaryProperty.images.map((image) => ({ url: image.url, alt: image.alt })),
      });
    }
    for (const link of lead.propertyLinks) {
      if (properties.has(link.property.id)) continue;
      properties.set(link.property.id, {
        id: link.property.id,
        title: link.property.title,
        community: link.property.community,
        priceMinor: link.property.priceMinor.toString(),
        images: link.property.images.map((image) => ({ url: image.url, alt: image.alt })),
      });
    }

    return {
      id: lead.id,
      reference: lead.reference,
      status: lead.status,
      temperature: lead.temperature,
      intent: lead.intent,
      firstName: lead.firstName,
      lastName: lead.lastName,
      email: lead.email,
      phone: lead.phone,
      createdAt: lead.createdAt,
      lastActivityAt: lead.lastActivityAt,
      agency: lead.agency,
      properties: Array.from(properties.values()),
      conversations: lead.conversations.map((conversation) => ({
        id: conversation.id,
        mode: conversation.mode,
        lastMessageAt: conversation.lastMessageAt,
        assignedAgent: conversation.assignedAgent,
        messages: conversation.messages.map((message) => ({
          id: message.id,
          role: message.role,
          content: message.content,
          createdAt: message.createdAt,
          agentName: message.agent?.name ?? null,
        })),
      })),
      viewings: lead.viewings.map((viewing) => ({
        id: viewing.id,
        reference: viewing.reference,
        startsAt: viewing.startsAt,
        endsAt: viewing.endsAt,
        status: viewing.status,
        manageToken: viewing.manageToken,
        property: viewing.property
          ? {
              id: viewing.property.id,
              title: viewing.property.title,
              community: viewing.property.community,
              image: viewing.property.images[0]?.url ?? null,
            }
          : null,
        agent: viewing.agent,
      })),
    };
  }

  async viewings(userId: string) {
    const rows = await this.prisma.viewing.findMany({
      where: { lead: { buyerId: userId } },
      orderBy: { startsAt: 'desc' },
      include: {
        property: {
          select: {
            id: true,
            title: true,
            community: true,
            images: { take: 1, orderBy: { sortOrder: 'asc' } },
          },
        },
        agency: { select: { id: true, name: true, slug: true, brandColor: true, phone: true } },
        agent: { select: { id: true, name: true } },
        lead: { select: { reference: true } },
      },
    });

    return {
      items: rows.map((row) => ({
        id: row.id,
        reference: row.reference,
        startsAt: row.startsAt,
        endsAt: row.endsAt,
        status: row.status,
        manageToken: row.manageToken,
        notes: row.notes,
        property: row.property
          ? {
              id: row.property.id,
              title: row.property.title,
              community: row.property.community,
              image: row.property.images[0]?.url ?? null,
            }
          : null,
        agency: row.agency,
        agent: row.agent,
        leadReference: row.lead.reference,
      })),
    };
  }

  async savedSearches(userId: string) {
    const rows = await this.prisma.savedSearch.findMany({
      where: { buyerId: userId },
      orderBy: { createdAt: 'desc' },
    });
    return {
      items: rows.map((row) => ({
        id: row.id,
        token: row.token,
        name: row.name,
        email: row.email,
        purpose: row.purpose,
        filters: row.filters,
        alertsEnabled: row.alertsEnabled,
        createdAt: row.createdAt,
        lastAlertAt: row.lastAlertAt,
      })),
    };
  }

  async setSavedSearchAlerts(userId: string, id: string, alertsEnabled: boolean) {
    const saved = await this.prisma.savedSearch.findFirst({ where: { id, buyerId: userId } });
    if (!saved) throw new NotFoundException('Saved search not found.');
    const updated = await this.prisma.savedSearch.update({
      where: { id: saved.id },
      data: { alertsEnabled },
    });
    return { ok: true, alertsEnabled: updated.alertsEnabled };
  }

  async removeSavedSearch(userId: string, id: string) {
    const saved = await this.prisma.savedSearch.findFirst({ where: { id, buyerId: userId } });
    if (!saved) throw new NotFoundException('Saved search not found.');
    await this.prisma.savedSearch.delete({ where: { id: saved.id } });
    return { ok: true };
  }

  async updateProfile(userId: string, dto: UpdateBuyerProfileDto) {
    const buyer = await this.prisma.user.findFirst({ where: { id: userId, isBuyer: true } });
    if (!buyer) throw new NotFoundException('Buyer account not found.');

    const updated = await this.prisma.user.update({
      where: { id: buyer.id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone.trim() || null } : {}),
      },
      select: { id: true, name: true, email: true, phone: true },
    });
    return { ok: true, profile: updated };
  }

  private mapEnquiry(row: EnquiryRow) {
    const conversation = row.conversations[0];
    const lastMessage = conversation?.messages[0];

    return {
      id: row.id,
      reference: row.reference,
      status: row.status,
      temperature: row.temperature,
      intent: row.intent,
      createdAt: row.createdAt,
      lastActivityAt: row.lastActivityAt,
      agency: row.agency,
      property: row.primaryProperty
        ? {
            id: row.primaryProperty.id,
            title: row.primaryProperty.title,
            community: row.primaryProperty.community,
            priceMinor: row.primaryProperty.priceMinor.toString(),
            purpose: row.primaryProperty.purpose,
            image: row.primaryProperty.images[0]?.url ?? null,
          }
        : null,
      conversation: conversation
        ? {
            id: conversation.id,
            mode: conversation.mode,
            lastMessageAt: conversation.lastMessageAt,
            lastMessage: lastMessage
              ? { role: lastMessage.role, content: lastMessage.content, createdAt: lastMessage.createdAt }
              : null,
          }
        : null,
    };
  }
}
