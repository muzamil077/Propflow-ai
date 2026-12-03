import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { CreateKnowledgeDto, UpdateKnowledgeDto } from './knowledge.dto';
import type { KnowledgeStatus } from '@propflow/shared';

@Injectable()
export class KnowledgeService {
  constructor(private readonly prisma: PrismaService) {}

  async list(agencyId: string) {
    return this.prisma.knowledgeSource.findMany({
      where: { agencyId },
      orderBy: { updatedAt: 'desc' },
      include: {
        documents: {
          orderBy: { updatedAt: 'desc' },
          include: { _count: { select: { chunks: true } } },
        },
      },
    });
  }

  async create(agencyId: string, userId: string, dto: CreateKnowledgeDto) {
    const status = dto.status ?? 'DRAFT';
    const source = await this.prisma.knowledgeSource.create({
      data: {
        agencyId,
        title: dto.title,
        type: dto.type,
        description: dto.description,
        status,
        createdById: userId,
        documents: {
          create: {
            title: dto.title,
            content: dto.content,
            status,
            approvedById: status === 'APPROVED' ? userId : null,
            approvedAt: status === 'APPROVED' ? new Date() : null,
          },
        },
      },
      include: { documents: true },
    });

    if (source.documents[0]) {
      await this.reindex(source.documents[0].id);
    }
    return this.getSource(agencyId, source.id);
  }

  async getSource(agencyId: string, id: string) {
    const source = await this.prisma.knowledgeSource.findFirst({
      where: { id, agencyId },
      include: {
        documents: {
          orderBy: { updatedAt: 'desc' },
          include: { _count: { select: { chunks: true } } },
        },
      },
    });
    if (!source) throw new NotFoundException('Knowledge source not found.');
    return source;
  }

  async updateDocument(agencyId: string, documentId: string, dto: UpdateKnowledgeDto, userId: string) {
    const document = await this.prisma.knowledgeDocument.findFirst({
      where: { id: documentId, source: { agencyId } },
    });
    if (!document) throw new NotFoundException('Knowledge document not found.');

    const nextStatus = (dto.status ?? document.status) as KnowledgeStatus;
    const updated = await this.prisma.knowledgeDocument.update({
      where: { id: documentId },
      data: {
        title: dto.title ?? undefined,
        content: dto.content ?? undefined,
        status: nextStatus,
        approvedById: nextStatus === 'APPROVED' ? userId : document.approvedById,
        approvedAt: nextStatus === 'APPROVED' ? document.approvedAt ?? new Date() : null,
      },
    });

    if (dto.content || dto.title) {
      await this.reindex(documentId);
    }
    return updated;
  }

  async setStatus(agencyId: string, documentId: string, status: KnowledgeStatus, userId: string) {
    const document = await this.prisma.knowledgeDocument.findFirst({
      where: { id: documentId, source: { agencyId } },
    });
    if (!document) throw new NotFoundException('Knowledge document not found.');
    const updated = await this.prisma.knowledgeDocument.update({
      where: { id: documentId },
      data: {
        status,
        approvedById: status === 'APPROVED' ? userId : null,
        approvedAt: status === 'APPROVED' ? new Date() : null,
      },
    });
    await this.prisma.knowledgeSource.update({
      where: { id: document.sourceId },
      data: { status },
    });
    return updated;
  }

  async reindex(documentId: string) {
    const document = await this.prisma.knowledgeDocument.findUnique({ where: { id: documentId } });
    if (!document) return { chunks: 0 };

    await this.prisma.knowledgeChunk.deleteMany({ where: { documentId } });
    const chunks = splitIntoChunks(document.content);
    if (chunks.length > 0) {
      await this.prisma.knowledgeChunk.createMany({
        data: chunks.map((content) => ({
          documentId,
          content,
          tokens: Math.ceil(content.length / 4),
        })),
      });
    }
    return { chunks: chunks.length };
  }

  async search(agencyId: string, query: string, limit = 3) {
    const words = query
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((word) => word.length > 2)
      .slice(0, 6);

    if (words.length === 0) return [];

    const chunks = await this.prisma.knowledgeChunk.findMany({
      where: {
        document: {
          status: 'APPROVED',
          source: { agencyId, status: 'APPROVED' },
        },
        AND: words.map((word) => ({ content: { contains: word, mode: 'insensitive' as const } })),
      },
      take: limit,
      include: {
        document: {
          include: { source: { select: { title: true, type: true } } },
        },
      },
    });

    return chunks.map((chunk) => ({
      id: chunk.id,
      content: chunk.content,
      title: chunk.document.title,
      sourceType: chunk.document.source.type,
      sourceTitle: chunk.document.source.title,
    }));
  }

  async stats(agencyId: string) {
    const [sources, documents, approved, chunks] = await Promise.all([
      this.prisma.knowledgeSource.count({ where: { agencyId } }),
      this.prisma.knowledgeDocument.count({ where: { source: { agencyId } } }),
      this.prisma.knowledgeDocument.count({ where: { source: { agencyId }, status: 'APPROVED' } }),
      this.prisma.knowledgeChunk.count({ where: { document: { source: { agencyId } } } }),
    ]);
    return { sources, documents, approved, chunks };
  }
}

function splitIntoChunks(content: string, size = 800, overlap = 120): string[] {
  const normalized = content.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];
  if (normalized.length <= size) return [normalized];

  const paragraphs = normalized.split(/\n{2,}/).map((part) => part.trim()).filter(Boolean);
  const chunks: string[] = [];
  let current = '';

  const push = () => {
    if (current.trim()) chunks.push(current.trim());
    current = current.slice(Math.max(0, current.length - overlap));
  };

  for (const paragraph of paragraphs) {
    if ((current + '\n\n' + paragraph).length > size && current.length > 0) {
      push();
    }
    if (paragraph.length > size) {
      for (let i = 0; i < paragraph.length; i += size - overlap) {
        const slice = paragraph.slice(i, i + size);
        if (slice.trim()) chunks.push(slice.trim());
      }
      current = '';
    } else {
      current = current ? `${current}\n\n${paragraph}` : paragraph;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}
