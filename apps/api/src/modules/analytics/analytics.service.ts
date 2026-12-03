import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { addDays } from '../../common/utils/time';
import type { AuthUser } from '../../common/auth/auth-user.interface';
import type { LeadStatus } from '@propflow/shared';

const OPEN_STATUSES: LeadStatus[] = [
  'NEW',
  'QUALIFYING',
  'QUALIFIED',
  'VIEWING_OFFERED',
  'VIEWING_BOOKED',
  'HANDED_OVER',
  'NURTURING',
  'NEGOTIATING',
];

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async overview(agencyId: string, user: AuthUser) {
    const now = new Date();
    const weekAgo = addDays(now, -7);
    const twoWeeksAgo = addDays(now, -14);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const agentFilter = user.role === 'AGENT' ? { assignedToId: user.sub } : {};

    const [
      totalLeads,
      openLeads,
      newThisWeek,
      newLastWeek,
      hotLeads,
      wonLeads,
      lostLeads,
      optedOut,
      availableProperties,
      totalProperties,
      upcomingViewings,
      viewingsThisMonth,
      completedViewings,
      noShowViewings,
      aiConversations,
      humanConversations,
      activeFollowUps,
      unreadNotifications,
      recentLeads,
      recentViewings,
    ] = await Promise.all([
      this.prisma.lead.count({ where: { agencyId, ...agentFilter } }),
      this.prisma.lead.count({
        where: { agencyId, status: { in: OPEN_STATUSES }, ...agentFilter },
      }),
      this.prisma.lead.count({
        where: { agencyId, createdAt: { gte: weekAgo }, ...agentFilter },
      }),
      this.prisma.lead.count({
        where: {
          agencyId,
          createdAt: { gte: twoWeeksAgo, lt: weekAgo },
          ...agentFilter,
        },
      }),
      this.prisma.lead.count({
        where: { agencyId, temperature: 'HOT', status: { in: OPEN_STATUSES }, ...agentFilter },
      }),
      this.prisma.lead.count({ where: { agencyId, status: 'WON', ...agentFilter } }),
      this.prisma.lead.count({ where: { agencyId, status: 'LOST', ...agentFilter } }),
      this.prisma.lead.count({ where: { agencyId, status: 'OPTED_OUT', ...agentFilter } }),
      this.prisma.property.count({ where: { agencyId, status: 'AVAILABLE' } }),
      this.prisma.property.count({ where: { agencyId } }),
      this.prisma.viewing.count({
        where: {
          agencyId,
          startsAt: { gte: now },
          status: { in: ['SCHEDULED', 'CONFIRMED'] },
          ...(user.role === 'AGENT' ? { agentId: user.sub } : {}),
        },
      }),
      this.prisma.viewing.count({
        where: {
          agencyId,
          startsAt: { gte: monthStart },
          ...(user.role === 'AGENT' ? { agentId: user.sub } : {}),
        },
      }),
      this.prisma.viewing.count({
        where: {
          agencyId,
          status: 'COMPLETED',
          ...(user.role === 'AGENT' ? { agentId: user.sub } : {}),
        },
      }),
      this.prisma.viewing.count({
        where: {
          agencyId,
          status: 'NO_SHOW',
          ...(user.role === 'AGENT' ? { agentId: user.sub } : {}),
        },
      }),
      this.prisma.aiConversation.count({
        where: {
          agencyId,
          ...(user.role === 'AGENT' ? { lead: { assignedToId: user.sub } } : {}),
        },
      }),
      this.prisma.aiConversation.count({
        where: {
          agencyId,
          mode: 'HUMAN',
          ...(user.role === 'AGENT' ? { lead: { assignedToId: user.sub } } : {}),
        },
      }),
      this.prisma.followUpSequence.count({ where: { agencyId, status: 'ACTIVE' } }),
      this.prisma.notification.count({
        where: { agencyId, userId: user.sub, isRead: false },
      }),
      this.prisma.lead.findMany({
        where: { agencyId, ...agentFilter },
        orderBy: { createdAt: 'desc' },
        take: 6,
        select: {
          id: true,
          reference: true,
          firstName: true,
          lastName: true,
          score: true,
          temperature: true,
          status: true,
          createdAt: true,
          primaryProperty: { select: { title: true, community: true } },
        },
      }),
      this.prisma.viewing.findMany({
        where: {
          agencyId,
          startsAt: { gte: now },
          status: { in: ['SCHEDULED', 'CONFIRMED'] },
          ...(user.role === 'AGENT' ? { agentId: user.sub } : {}),
        },
        orderBy: { startsAt: 'asc' },
        take: 5,
        include: {
          lead: { select: { id: true, firstName: true, lastName: true } },
          property: { select: { id: true, title: true, community: true } },
          agent: { select: { id: true, name: true } },
        },
      }),
    ]);

    const totalViewings = completedViewings + noShowViewings;
    return {
      kpis: {
        totalLeads,
        openLeads,
        newThisWeek,
        newLastWeek,
        hotLeads,
        wonLeads,
        lostLeads,
        optedOut,
        availableProperties,
        totalProperties,
        upcomingViewings,
        viewingsThisMonth,
        completedViewings,
        noShowViewings,
        aiConversations,
        humanConversations,
        activeFollowUps,
        unreadNotifications,
      },
      rates: {
        conversion: totalLeads > 0 ? Math.round((wonLeads / totalLeads) * 1000) / 10 : 0,
        handover: aiConversations > 0 ? Math.round((humanConversations / aiConversations) * 1000) / 10 : 0,
        showRate: totalViewings > 0 ? Math.round((completedViewings / totalViewings) * 1000) / 10 : 0,
        weekOverWeek:
          newLastWeek > 0
            ? Math.round(((newThisWeek - newLastWeek) / newLastWeek) * 1000) / 10
            : newThisWeek > 0
              ? 100
              : 0,
      },
      recentLeads,
      upcomingViewings: recentViewings,
    };
  }

  async funnel(agencyId: string) {
    const groups = await this.prisma.lead.groupBy({
      by: ['status'],
      where: { agencyId },
      _count: { _all: true },
    });
    const counts = new Map(groups.map((group) => [group.status, group._count._all]));
    const stages = [
      { key: 'NEW', label: 'New' },
      { key: 'QUALIFYING', label: 'Qualifying' },
      { key: 'QUALIFIED', label: 'Qualified' },
      { key: 'VIEWING_BOOKED', label: 'Viewing booked' },
      { key: 'NEGOTIATING', label: 'Negotiating' },
      { key: 'WON', label: 'Won' },
    ];
    return stages.map((stage) => ({
      ...stage,
      count: counts.get(stage.key as LeadStatus) ?? 0,
    }));
  }

  async sources(agencyId: string) {
    const groups = await this.prisma.lead.groupBy({
      by: ['source'],
      where: { agencyId },
      _count: { _all: true },
      orderBy: { _count: { source: 'desc' } },
    });
    return groups.map((group) => ({ source: group.source, count: group._count._all }));
  }

  async agents(agencyId: string) {
    const members = await this.prisma.agencyMember.findMany({
      where: { agencyId, isActive: true, role: { in: ['AGENT', 'MANAGER', 'AGENCY_OWNER'] } },
      include: { user: { select: { id: true, name: true, email: true, avatarUrl: true } } },
    });
    const now = new Date();
    const rows = await Promise.all(
      members.map(async (member) => {
        const [assigned, hot, viewings, completed, won, leads] = await Promise.all([
          this.prisma.lead.count({
            where: { agencyId, assignedToId: member.userId, status: { in: OPEN_STATUSES } },
          }),
          this.prisma.lead.count({
            where: {
              agencyId,
              assignedToId: member.userId,
              temperature: 'HOT',
              status: { in: OPEN_STATUSES },
            },
          }),
          this.prisma.viewing.count({
            where: {
              agencyId,
              agentId: member.userId,
              startsAt: { gte: now },
              status: { in: ['SCHEDULED', 'CONFIRMED'] },
            },
          }),
          this.prisma.viewing.count({
            where: { agencyId, agentId: member.userId, status: 'COMPLETED' },
          }),
          this.prisma.lead.count({ where: { agencyId, assignedToId: member.userId, status: 'WON' } }),
          this.prisma.lead.findMany({
            where: { agencyId, assignedToId: member.userId },
            select: { lastInboundAt: true, assignedAt: true, createdAt: true },
            take: 50,
            orderBy: { createdAt: 'desc' },
          }),
        ]);
        const responded = leads.filter((lead) => lead.lastInboundAt && lead.assignedAt);
        const avgResponseMinutes =
          responded.length > 0
            ? Math.round(
                responded.reduce((total, lead) => {
                  const delta =
                    (lead.lastInboundAt!.getTime() - (lead.assignedAt ?? lead.createdAt).getTime()) /
                    60000;
                  return total + Math.max(0, delta);
                }, 0) / responded.length,
              )
            : null;
        return {
          id: member.user.id,
          name: member.user.name,
          email: member.user.email,
          avatarUrl: member.user.avatarUrl,
          role: member.role,
          title: member.title,
          assignedLeads: assigned,
          hotLeads: hot,
          upcomingViewings: viewings,
          completedViewings: completed,
          wonLeads: won,
          avgResponseMinutes,
        };
      }),
    );
    return rows.sort((a, b) => b.assignedLeads - a.assignedLeads);
  }

  async ai(agencyId: string) {
    const now = new Date();
    const thirtyDaysAgo = addDays(now, -30);
    const [conversations, messages, toolCalls, usage, topTools, handovers] = await Promise.all([
      this.prisma.aiConversation.count({ where: { agencyId } }),
      this.prisma.aiMessage.count({ where: { conversation: { agencyId } } }),
      this.prisma.aiToolCall.count({ where: { conversation: { agencyId } } }),
      this.prisma.aiUsageEvent.aggregate({
        where: { agencyId, createdAt: { gte: thirtyDaysAgo } },
        _sum: { inputTokens: true, outputTokens: true, costUsd: true },
      }),
      this.prisma.aiToolCall.groupBy({
        by: ['toolName'],
        where: { conversation: { agencyId } },
        _count: { _all: true },
        orderBy: { _count: { toolName: 'desc' } },
        take: 8,
      }),
      this.prisma.aiConversation.count({ where: { agencyId, mode: 'HUMAN' } }),
    ]);

    const recent = await this.prisma.aiConversation.findMany({
      where: { agencyId },
      orderBy: { lastMessageAt: 'desc' },
      take: 8,
      include: {
        lead: { select: { id: true, firstName: true, lastName: true, score: true, temperature: true } },
        assignedAgent: { select: { id: true, name: true } },
        _count: { select: { messages: true, toolCalls: true } },
      },
    });

    return {
      conversations,
      messages,
      toolCalls,
      handovers,
      tokens: {
        input: usage._sum.inputTokens ?? 0,
        output: usage._sum.outputTokens ?? 0,
        costUsd: Number(usage._sum.costUsd ?? 0),
      },
      topTools: topTools.map((tool) => ({ name: tool.toolName, count: tool._count._all })),
      recent,
    };
  }

  async trend(agencyId: string) {
    const days: Array<{ date: string; leads: number; viewings: number }> = [];
    const now = new Date();
    for (let offset = 13; offset >= 0; offset -= 1) {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
      const end = addDays(start, 1);
      const [leads, viewings] = await Promise.all([
        this.prisma.lead.count({ where: { agencyId, createdAt: { gte: start, lt: end } } }),
        this.prisma.viewing.count({ where: { agencyId, startsAt: { gte: start, lt: end } } }),
      ]);
      days.push({
        date: `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`,
        leads,
        viewings,
      });
    }
    return days;
  }
}
