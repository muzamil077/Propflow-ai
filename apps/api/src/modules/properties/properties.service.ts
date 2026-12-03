import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { reference } from '../../common/utils/reference';
import {
  daysSinceConfirmed,
  verificationState,
  visibilityCutoff,
} from '../../common/utils/verification';
import {
  CreatePropertyDto,
  PropertyQueryDto,
  UpdatePropertyDto,
} from './properties.dto';
import type { PropertyPurpose, PropertyStatus, PropertyType } from '@propflow/shared';
import { parse } from 'csv-parse/sync';

export interface CsvRow {
  row: number;
  valid: boolean;
  errors: string[];
  data: {
    title: string;
    description: string;
    purpose: PropertyPurpose;
    type: PropertyType;
    status: PropertyStatus;
    priceAed: number;
    bedrooms: number;
    bathrooms: number;
    sizeSqft: number;
    community: string;
    address?: string;
    city: string;
    features: string[];
    images: string[];
    externalRef?: string;
  };
}

@Injectable()
export class PropertiesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private priceToMinor(priceAed: number): bigint {
    return BigInt(Math.round(priceAed * 100));
  }

  async list(agencyId: string, query: PropertyQueryDto) {
    const page = query.page ?? 1;
    const pageSize = Math.min(query.pageSize ?? 20, 100);
    const where: Record<string, unknown> = { agencyId };
    if (query.status) where.status = query.status;
    if (query.purpose) where.purpose = query.purpose;
    if (query.type) where.type = query.type;
    if (query.community) where.community = { equals: query.community, mode: 'insensitive' };
    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { community: { contains: query.search, mode: 'insensitive' } },
        { address: { contains: query.search, mode: 'insensitive' } },
        { reference: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.property.findMany({
        where,
        orderBy: [{ featured: 'desc' }, { updatedAt: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          images: { orderBy: { sortOrder: 'asc' } },
          features: true,
          _count: { select: { viewings: true, primaryLeads: true } },
        },
      }),
      this.prisma.property.count({ where }),
    ]);

    return { items, total, page, pageSize };
  }

  async get(agencyId: string, id: string) {
    const property = await this.prisma.property.findFirst({
      where: { id, agencyId },
      include: {
        images: { orderBy: { sortOrder: 'asc' } },
        features: true,
        statusHistory: { orderBy: { createdAt: 'desc' }, take: 20 },
        viewings: {
          orderBy: { startsAt: 'desc' },
          take: 10,
          include: { lead: { select: { id: true, firstName: true, lastName: true } } },
        },
      },
    });
    if (!property) throw new NotFoundException('Property not found.');
    return property;
  }

  async create(agencyId: string, userId: string, dto: CreatePropertyDto) {
    const status = dto.status ?? 'AVAILABLE';
    const property = await this.prisma.property.create({
      data: {
        agencyId,
        reference: reference('PF'),
        title: dto.title,
        description: dto.description,
        purpose: dto.purpose,
        type: dto.type,
        status,
        priceMinor: this.priceToMinor(dto.priceAed),
        bedrooms: dto.bedrooms ?? 0,
        bathrooms: dto.bathrooms ?? 0,
        sizeSqft: dto.sizeSqft ?? 0,
        community: dto.community,
        address: dto.address,
        city: dto.city ?? 'Dubai',
        latitude: dto.latitude,
        longitude: dto.longitude,
        featured: dto.featured ?? false,
        featuredUntil: dto.featured
          ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
          : null,
        furnished: dto.furnished ?? false,
        isNewProject: dto.isNewProject ?? false,
        developerName: dto.developerName,
        handoverAt: dto.handoverAt ? new Date(dto.handoverAt) : null,
        lastConfirmedAt: new Date(),
        externalRef: dto.externalRef,
        listedAt: status === 'AVAILABLE' ? new Date() : null,
        images: {
          create: (dto.images ?? []).filter(Boolean).map((url, index) => ({
            url,
            sortOrder: index,
          })),
        },
        features: {
          create: (dto.features ?? []).filter(Boolean).map((label) => ({ label })),
        },
        statusHistory: {
          create: { toStatus: status, changedById: userId, note: 'Property created' },
        },
      },
      include: { images: true, features: true },
    });

    await this.audit.log({
      agencyId,
      actorId: userId,
      action: 'property.created',
      entity: 'Property',
      entityId: property.id,
      after: { title: property.title, status: property.status },
    });
    return property;
  }

  async update(agencyId: string, userId: string, id: string, dto: UpdatePropertyDto) {
    const existing = await this.prisma.property.findFirst({ where: { id, agencyId } });
    if (!existing) throw new NotFoundException('Property not found.');

    const property = await this.prisma.$transaction(async (tx) => {
      if (dto.images) {
        await tx.propertyImage.deleteMany({ where: { propertyId: id } });
      }
      if (dto.features) {
        await tx.propertyFeature.deleteMany({ where: { propertyId: id } });
      }

      return tx.property.update({
        where: { id },
        data: {
          title: dto.title,
          description: dto.description,
          purpose: dto.purpose,
          type: dto.type,
          status: dto.status,
          priceMinor: dto.priceAed !== undefined ? this.priceToMinor(dto.priceAed) : undefined,
          bedrooms: dto.bedrooms,
          bathrooms: dto.bathrooms,
          sizeSqft: dto.sizeSqft,
          community: dto.community,
          address: dto.address,
          city: dto.city,
          latitude: dto.latitude,
          longitude: dto.longitude,
          featured: dto.featured,
          featuredUntil:
            dto.featured === undefined
              ? undefined
              : dto.featured
                ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
                : null,
          furnished: dto.furnished,
          isNewProject: dto.isNewProject,
          developerName: dto.developerName,
          handoverAt: dto.handoverAt ? new Date(dto.handoverAt) : undefined,
          externalRef: dto.externalRef,
          images: dto.images
            ? {
                create: dto.images.filter(Boolean).map((url, index) => ({
                  url,
                  sortOrder: index,
                })),
              }
            : undefined,
          features: dto.features
            ? { create: dto.features.filter(Boolean).map((label) => ({ label })) }
            : undefined,
        },
        include: { images: true, features: true },
      });
    });

    if (dto.status && dto.status !== existing.status) {
      await this.prisma.propertyStatusHistory.create({
        data: {
          propertyId: id,
          fromStatus: existing.status,
          toStatus: dto.status,
          changedById: userId,
          note: 'Status updated',
        },
      });
    }

    await this.audit.log({
      agencyId,
      actorId: userId,
      action: 'property.updated',
      entity: 'Property',
      entityId: id,
      before: { title: existing.title, status: existing.status },
      after: { title: property.title, status: property.status },
    });
    return property;
  }

  async updateStatus(
    agencyId: string,
    userId: string,
    id: string,
    status: PropertyStatus,
    note?: string,
  ) {
    const existing = await this.prisma.property.findFirst({ where: { id, agencyId } });
    if (!existing) throw new NotFoundException('Property not found.');
    if (existing.status === status) return existing;

    const property = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.property.update({
        where: { id },
        data: {
          status,
          listedAt: status === 'AVAILABLE' && !existing.listedAt ? new Date() : existing.listedAt,
        },
        include: { images: true, features: true },
      });
      await tx.propertyStatusHistory.create({
        data: {
          propertyId: id,
          fromStatus: existing.status,
          toStatus: status,
          changedById: userId,
          note,
        },
      });
      return updated;
    });

    await this.audit.log({
      agencyId,
      actorId: userId,
      action: 'property.status_changed',
      entity: 'Property',
      entityId: id,
      before: { status: existing.status },
      after: { status },
    });
    return property;
  }

  async confirmAvailability(agencyId: string, userId: string, id: string) {
    const existing = await this.prisma.property.findFirst({ where: { id, agencyId } });
    if (!existing) throw new NotFoundException('Property not found.');
    if (!['AVAILABLE', 'RESERVED'].includes(existing.status)) {
      throw new BadRequestException(
        'Only an available or reserved listing can be confirmed. Update the status first.',
      );
    }

    const property = await this.prisma.property.update({
      where: { id },
      data: { lastConfirmedAt: new Date() },
      include: { images: true, features: true },
    });

    await this.prisma.propertyStatusHistory.create({
      data: {
        propertyId: id,
        fromStatus: existing.status,
        toStatus: existing.status,
        changedById: userId,
        note: 'Availability confirmed by the agency',
      },
    });
    await this.audit.log({
      agencyId,
      actorId: userId,
      action: 'property.availability_confirmed',
      entity: 'Property',
      entityId: id,
      after: { lastConfirmedAt: property.lastConfirmedAt, status: property.status },
    });

    return { ...property, verification: 'VERIFIED', daysSinceConfirmed: 0 };
  }

  async setFeatured(agencyId: string, userId: string, id: string, featured: boolean, days = 30) {
    const [existing, agency] = await Promise.all([
      this.prisma.property.findFirst({ where: { id, agencyId } }),
      this.prisma.agency.findUnique({ where: { id: agencyId }, select: { plan: true } }),
    ]);
    if (!existing) throw new NotFoundException('Property not found.');
    if (featured && !['PROFESSIONAL', 'ENTERPRISE'].includes(agency?.plan ?? '')) {
      throw new BadRequestException(
        'Featured placement is included on the Professional and Enterprise plans. Upgrade the agency plan to continue.',
      );
    }
    if (!['AVAILABLE', 'RESERVED'].includes(existing.status)) {
      throw new BadRequestException('Only a live listing can be featured.');
    }

    const property = await this.prisma.property.update({
      where: { id },
      data: {
        featured,
        featuredUntil: featured
          ? new Date(Date.now() + Math.min(Math.max(days, 1), 90) * 24 * 60 * 60 * 1000)
          : null,
      },
      include: { images: true, features: true },
    });
    await this.audit.log({
      agencyId,
      actorId: userId,
      action: featured ? 'property.featured' : 'property.unfeatured',
      entity: 'Property',
      entityId: id,
      before: { featured: existing.featured, featuredUntil: existing.featuredUntil },
      after: { featured: property.featured, featuredUntil: property.featuredUntil },
    });
    return property;
  }

  async publicListings(
    agencySlug: string,
    query: PropertyQueryDto & { minPrice?: number; maxPrice?: number; bedrooms?: number },
  ) {
    const agency = await this.prisma.agency.findFirst({
      where: { slug: agencySlug, status: 'APPROVED' },
    });
    if (!agency) throw new NotFoundException('Agency not found.');

    const page = query.page ?? 1;
    const pageSize = Math.min(query.pageSize ?? 12, 48);
    const where: Record<string, unknown> = {
      agencyId: agency.id,
      status: { in: ['AVAILABLE', 'RESERVED'] },
      lastConfirmedAt: { gte: visibilityCutoff() },
    };
    if (query.purpose) where.purpose = query.purpose;
    if (query.type) where.type = query.type;
    if (query.community) where.community = { equals: query.community, mode: 'insensitive' };
    if (query.bedrooms !== undefined) where.bedrooms = { gte: query.bedrooms };
    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      where.priceMinor = {
        ...(query.minPrice !== undefined ? { gte: BigInt(Math.round(query.minPrice * 100)) } : {}),
        ...(query.maxPrice !== undefined ? { lte: BigInt(Math.round(query.maxPrice * 100)) } : {}),
      };
    }
    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { community: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.property.findMany({
        where,
        orderBy: [
          { featured: 'desc' },
          { lastConfirmedAt: 'desc' },
          { listedAt: 'desc' },
          { createdAt: 'desc' },
        ],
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
    ]);

    return {
      items: items.map((item) => {
        const days = daysSinceConfirmed(item.lastConfirmedAt);
        const verification = verificationState(item.lastConfirmedAt);
        return {
          ...item,
          verified: verification === 'VERIFIED' && item.status === 'AVAILABLE',
          verification,
          daysSinceConfirmed: days,
        };
      }),
      total,
      page,
      pageSize,
      agency,
    };
  }

  async publicListing(id: string) {
    const property = await this.prisma.property.findFirst({
      where: {
        id,
        status: { in: ['AVAILABLE', 'RESERVED'] },
        lastConfirmedAt: { gte: visibilityCutoff() },
      },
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
            status: true,
            city: true,
            address: true,
            members: {
              where: { isActive: true, role: 'AGENT', user: { isActive: true } },
              take: 1,
              orderBy: [{ user: { verifiedAgent: 'desc' } }, { createdAt: 'asc' }],
              select: {
                title: true,
                user: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                    phone: true,
                    avatarUrl: true,
                    verifiedAgent: true,
                    languages: true,
                    specialties: true,
                    avgResponseMinutes: true,
                  },
                },
              },
            },
          },
        },
      },
    });
    if (!property || property.agency.status !== 'APPROVED') {
      throw new NotFoundException('Property not found.');
    }

    const similar = await this.prisma.property.findMany({
      where: {
        id: { not: property.id },
        agencyId: property.agencyId,
        status: { in: ['AVAILABLE', 'RESERVED'] },
        lastConfirmedAt: { gte: visibilityCutoff() },
        OR: [
          { community: property.community },
          { purpose: property.purpose },
          { type: property.type },
        ],
      },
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

    const agentMember = property.agency.members[0];
    const { members, ...agency } = property.agency;
    const days = daysSinceConfirmed(property.lastConfirmedAt);
    const verification = verificationState(property.lastConfirmedAt);

    return {
      ...property,
      agency,
      agent: agentMember
        ? { ...agentMember.user, title: agentMember.title }
        : null,
      similar: similar.map((item) => ({
        ...item,
        verified:
          item.status === 'AVAILABLE' &&
          verificationState(item.lastConfirmedAt) === 'VERIFIED',
      })),
      verified: property.status === 'AVAILABLE' && verification === 'VERIFIED',
      verification,
      daysSinceConfirmed: days,
    };
  }

  async communities(agencyId: string) {
    const rows = await this.prisma.property.findMany({
      where: { agencyId },
      select: { community: true },
      distinct: ['community'],
      orderBy: { community: 'asc' },
    });
    return rows.map((row) => row.community);
  }

  async importPreview(buffer: Buffer): Promise<{ rows: CsvRow[]; summary: Record<string, number> }> {
    const records = this.parseCsv(buffer);
    const rows = records.map((record, index) => this.validateCsvRow(record, index + 2));
    const valid = rows.filter((row) => row.valid).length;
    return {
      rows,
      summary: { total: rows.length, valid, invalid: rows.length - valid },
    };
  }

  async importCommit(agencyId: string, userId: string, buffer: Buffer) {
    const { rows } = await this.importPreview(buffer);
    const validRows = rows.filter((row) => row.valid);
    if (validRows.length === 0) {
      throw new BadRequestException('No valid rows found in this CSV.');
    }

    let created = 0;
    let skipped = 0;
    const errors: Array<{ row: number; error: string }> = [];

    for (const row of validRows) {
      try {
        const duplicate = row.data.externalRef
          ? await this.prisma.property.findFirst({
              where: { agencyId, externalRef: row.data.externalRef },
            })
          : await this.prisma.property.findFirst({
              where: { agencyId, title: row.data.title, community: row.data.community },
            });
        if (duplicate) {
          skipped += 1;
          continue;
        }

        await this.prisma.property.create({
          data: {
            agencyId,
            reference: reference('PF'),
            title: row.data.title,
            description: row.data.description,
            purpose: row.data.purpose,
            type: row.data.type,
            status: row.data.status,
            priceMinor: this.priceToMinor(row.data.priceAed),
            bedrooms: row.data.bedrooms,
            bathrooms: row.data.bathrooms,
            sizeSqft: row.data.sizeSqft,
            community: row.data.community,
            address: row.data.address,
            city: row.data.city,
            externalRef: row.data.externalRef,
            listedAt: row.data.status === 'AVAILABLE' ? new Date() : null,
            lastConfirmedAt:
              row.data.status === 'AVAILABLE' || row.data.status === 'RESERVED'
                ? new Date()
                : null,
            images: {
              create: row.data.images.map((url, index) => ({ url, sortOrder: index })),
            },
            features: {
              create: row.data.features.map((label) => ({ label })),
            },
            statusHistory: {
              create: { toStatus: row.data.status, changedById: userId, note: 'CSV import' },
            },
          },
        });
        created += 1;
      } catch (error) {
        errors.push({ row: row.row, error: error instanceof Error ? error.message : 'Import failed' });
      }
    }

    await this.audit.log({
      agencyId,
      actorId: userId,
      action: 'property.imported',
      entity: 'Property',
      after: { created, skipped, errors: errors.length },
    });

    return { created, skipped, errors };
  }

  private parseCsv(buffer: Buffer): Record<string, string>[] {
    try {
      const content = buffer.toString('utf8').replace(/^\uFEFF/, '');
      return parse(content, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
        relax_column_count: true,
      }) as Record<string, string>[];
    } catch {
      throw new BadRequestException('Could not read this CSV file. Check the column headers.');
    }
  }

  private validateCsvRow(record: Record<string, string>, row: number): CsvRow {
    const errors: string[] = [];
    const title = (record.title ?? record.Title ?? '').trim();
    const description = (record.description ?? record.Description ?? '').trim();
    const purposeRaw = (record.purpose ?? record.Purpose ?? '').trim().toUpperCase();
    const typeRaw = (record.type ?? record.Type ?? '').trim().toUpperCase();
    const statusRaw = (record.status ?? record.Status ?? 'AVAILABLE').trim().toUpperCase();
    const priceRaw = (record.price ?? record.Price ?? '').replace(/[^0-9.]/g, '');
    const community = (record.community ?? record.Community ?? '').trim();
    const bedrooms = Number(record.bedrooms ?? record.Bedrooms ?? 0);
    const bathrooms = Number(record.bathrooms ?? record.Bathrooms ?? 0);
    const sizeSqft = Number(record.sizeSqft ?? record.SizeSqft ?? record.size ?? 0);
    const city = (record.city ?? record.City ?? 'Dubai').trim();
    const address = (record.address ?? record.Address ?? '').trim() || undefined;
    const externalRef = (record.externalRef ?? record.ExternalRef ?? '').trim() || undefined;
    const features = (record.features ?? record.Features ?? '')
      .split(/[;|]/)
      .map((value) => value.trim())
      .filter(Boolean);
    const images = (record.images ?? record.Images ?? '')
      .split(/[;|]/)
      .map((value) => value.trim())
      .filter(Boolean);

    if (!title) errors.push('Title is required.');
    if (!description) errors.push('Description is required.');
    if (!['SALE', 'RENT'].includes(purposeRaw)) errors.push('Purpose must be SALE or RENT.');
    if (!['APARTMENT', 'VILLA', 'TOWNHOUSE', 'PENTHOUSE', 'STUDIO', 'OFFICE', 'LAND'].includes(typeRaw)) {
      errors.push('Type is not recognised.');
    }
    if (!priceRaw || Number(priceRaw) <= 0) errors.push('Price must be a positive number in AED.');
    if (!community) errors.push('Community is required.');
    if (!Number.isFinite(bedrooms) || bedrooms < 0) errors.push('Bedrooms must be a number.');
    if (!Number.isFinite(bathrooms) || bathrooms < 0) errors.push('Bathrooms must be a number.');
    if (!Number.isFinite(sizeSqft) || sizeSqft < 0) errors.push('Size must be a number.');
    const validStatuses = ['DRAFT', 'AVAILABLE', 'RESERVED', 'SOLD', 'RENTED', 'ARCHIVED'];
    if (!validStatuses.includes(statusRaw)) errors.push('Status is not recognised.');

    return {
      row,
      valid: errors.length === 0,
      errors,
      data: {
        title,
        description,
        purpose: purposeRaw as PropertyPurpose,
        type: typeRaw as PropertyType,
        status: statusRaw as PropertyStatus,
        priceAed: Number(priceRaw) || 0,
        bedrooms: Number.isFinite(bedrooms) ? Math.round(bedrooms) : 0,
        bathrooms: Number.isFinite(bathrooms) ? Math.round(bathrooms) : 0,
        sizeSqft: Number.isFinite(sizeSqft) ? Math.round(sizeSqft) : 0,
        community,
        address,
        city,
        features,
        images,
        externalRef,
      },
    };
  }
}
