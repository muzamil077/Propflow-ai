import { randomBytes } from 'node:crypto';
import { PrismaClient, type Prisma } from '@prisma/client';
import { DEFAULT_FOLLOW_UP_STEPS, formatAed, renderTemplate } from '@propflow/shared';
import { LEAD_SEEDS, type LeadSeed } from './seed-leads';
import { PROPERTY_SEEDS } from './seed-properties';
import {
  CONVERSATION_SEEDS,
  FOLLOW_UP_SEEDS,
  VIEWING_SEEDS,
} from './seed-engagement';
import {
  AUDIT_SEEDS,
  EMAIL_SEEDS,
  KNOWLEDGE_SEEDS,
  NOTIFICATION_SEEDS,
  TICKET_SEEDS,
} from './seed-content';
import {
  daysAgo,
  fils,
  hashPassword,
  hoursAgo,
  leadReference,
  resetDatabase,
} from './seed-utils';

const prisma = new PrismaClient();

/** Generated per run unless SEED_DEMO_PASSWORD is set. Never a shared demo password. */
const demoPassword =
  process.env.SEED_DEMO_PASSWORD?.trim() || randomBytes(9).toString('base64url');

type AgencyKey = 'marina' | 'palm' | 'jvc';

const AGENCIES: Array<{
  key: AgencyKey;
  name: string;
  slug: string;
  status: 'PENDING' | 'APPROVED';
  plan: 'TRIAL' | 'STARTER' | 'PROFESSIONAL' | 'ENTERPRISE';
  description: string;
  phone: string;
  email: string;
  website: string;
  address: string;
  areasServed: string[];
  brandColor: string;
  approvedDaysAgo?: number;
  trialDaysLeft?: number;
}> = [
  {
    key: 'marina',
    name: 'Marina & Co.',
    slug: 'marina-and-co',
    status: 'APPROVED',
    plan: 'PROFESSIONAL',
    description:
      'A boutique Dubai agency focused on waterfront homes in Dubai Marina, JLT and Bluewaters. We combine local expertise with an AI assistant that answers questions, qualifies buyers and books viewings around the clock.',
    phone: '+971 4 555 0182',
    email: 'hello@marinaandco.ae',
    website: 'https://marinaandco.ae',
    address: 'Marina Plaza, Dubai Marina',
    areasServed: ['Dubai Marina', 'Jumeirah Lakes Towers', 'Bluewaters Island', 'Downtown Dubai'],
    brandColor: '#0E9F6E',
    approvedDaysAgo: 420,
  },
  {
    key: 'palm',
    name: 'Palm Gate Properties',
    slug: 'palm-gate-properties',
    status: 'APPROVED',
    plan: 'PROFESSIONAL',
    description:
      'Specialists in Palm Jumeirah villas and beachfront residences. Palm Gate pairs a discreet, relationship-led service with AI follow-up that never sleeps.',
    phone: '+971 4 555 0240',
    email: 'hello@palmgate.ae',
    website: 'https://palmgate.ae',
    address: 'Golden Mile 7, Palm Jumeirah',
    areasServed: ['Palm Jumeirah', 'Jumeirah Bay', 'Al Sufouh', 'Dubai Marina'],
    brandColor: '#0B6E69',
    approvedDaysAgo: 360,
  },
  {
    key: 'jvc',
    name: 'JVC Homes',
    slug: 'jvc-homes',
    status: 'PENDING',
    plan: 'TRIAL',
    description:
      'A new community agency for Jumeirah Village Circle, focused on first-time buyers and family homes. Awaiting platform approval.',
    phone: '+971 4 555 0311',
    email: 'hello@jvchomes.ae',
    website: 'https://jvchomes.ae',
    address: 'Circle Mall, Jumeirah Village Circle',
    areasServed: ['Jumeirah Village Circle', 'Jumeirah Village Triangle', 'Dubai Sports City'],
    brandColor: '#B45309',
    trialDaysLeft: 12,
  },
];

const USERS: Array<{
  email: string;
  name: string;
  agency?: AgencyKey;
  role?: 'AGENCY_OWNER' | 'MANAGER' | 'AGENT';
  title?: string;
  phone?: string;
  isPlatformAdmin?: boolean;
  languages?: string[];
  specialties?: string[];
  bio?: string;
  verifiedAgent?: boolean;
  avgResponseMinutes?: number;
}> = [
  {
    email: 'admin@propflow.ai',
    name: 'Layla Hassan',
    phone: '+971 50 100 2000',
    isPlatformAdmin: true,
  },
  {
    email: 'owner@marinaandco.ae',
    name: 'Rashid Al Mansoori',
    agency: 'marina',
    role: 'AGENCY_OWNER',
    title: 'Founder & Managing Director',
    phone: '+971 50 100 2001',
    languages: ['English', 'Arabic'],
    specialties: ['Waterfront homes', 'Penthouses', 'Investment'],
    bio: 'Rashid founded Marina & Co. after fifteen years selling waterfront homes across Dubai. He leads the agency’s developer relationships and the most complex waterfront transactions.',
    verifiedAgent: true,
    avgResponseMinutes: 18,
  },
  {
    email: 'manager@marinaandco.ae',
    name: 'Nadia Rahman',
    agency: 'marina',
    role: 'MANAGER',
    title: 'Sales Manager',
    phone: '+971 50 100 2002',
    languages: ['English', 'Bengali', 'Hindi'],
    specialties: ['Dubai Marina', 'JLT', 'First-time buyers'],
    bio: 'Nadia runs the Marina & Co. sales desk, coaching the team on qualification and keeping every buyer journey moving. She has lived in Dubai Marina for nine years.',
    verifiedAgent: true,
    avgResponseMinutes: 12,
  },
  {
    email: 'sarah@marinaandco.ae',
    name: 'Sarah Thompson',
    agency: 'marina',
    role: 'AGENT',
    title: 'Senior Property Consultant',
    phone: '+971 50 100 2003',
    languages: ['English', 'Urdu', 'Hindi'],
    specialties: ['Dubai Marina', 'Bluewaters', 'Sea-view apartments'],
    bio: 'Sarah is a waterfront specialist who has completed more than 140 Marina and Bluewaters transactions. She works closely with relocating buyers and speaks Urdu and Hindi.',
    verifiedAgent: true,
    avgResponseMinutes: 8,
  },
  {
    email: 'omar@marinaandco.ae',
    name: 'Omar Al Suwaidi',
    agency: 'marina',
    role: 'AGENT',
    title: 'Property Consultant',
    phone: '+971 50 100 2004',
    languages: ['English', 'Arabic'],
    specialties: ['JLT', 'Downtown Dubai', 'Rentals'],
    bio: 'Omar helps families and young professionals find practical homes in JLT and Downtown. He is known for straight answers on building rules and service charges.',
    verifiedAgent: true,
    avgResponseMinutes: 14,
  },
  {
    email: 'owner@palmgate.ae',
    name: 'Omar Al Farsi',
    agency: 'palm',
    role: 'AGENCY_OWNER',
    title: 'Managing Director',
    phone: '+971 50 100 2005',
    languages: ['English', 'Arabic'],
    specialties: ['Palm Jumeirah villas', 'Ultra-prime', 'Developers'],
    bio: 'Omar founded Palm Gate after a decade managing prime Palm Jumeirah sales. He advises villa owners and international buyers on discreet, off-market opportunities.',
    verifiedAgent: true,
    avgResponseMinutes: 21,
  },
  {
    email: 'manager@palmgate.ae',
    name: 'Mariam Al Qasimi',
    agency: 'palm',
    role: 'MANAGER',
    title: 'Sales Manager',
    phone: '+971 50 100 2006',
    languages: ['English', 'Arabic', 'French'],
    specialties: ['Palm Jumeirah', 'Family villas', 'Relocation'],
    bio: 'Mariam leads the Palm Gate sales team and handles many of the agency’s relocating families. She works in English, Arabic and French.',
    verifiedAgent: true,
    avgResponseMinutes: 10,
  },
  {
    email: 'fatima@palmgate.ae',
    name: 'Fatima Al Marri',
    agency: 'palm',
    role: 'AGENT',
    title: 'Senior Property Consultant',
    phone: '+971 50 100 2007',
    languages: ['English', 'Arabic'],
    specialties: ['Palm Jumeirah', 'Beachfront villas'],
    bio: 'Fatima has spent eight years selling Palm Jumeirah villas and knows the fronds street by street. She handles private beach access, plot checks and owner introductions.',
    verifiedAgent: true,
    avgResponseMinutes: 7,
  },
  {
    email: 'hessa@palmgate.ae',
    name: 'Hessa Al Marri',
    agency: 'palm',
    role: 'AGENT',
    title: 'Property Consultant',
    phone: '+971 50 100 2008',
    languages: ['English', 'Arabic'],
    specialties: ['Palm Jumeirah rentals', 'Garden villas'],
    bio: 'Hessa looks after Palm Gate’s rental clients and family villas. She is the first point of contact for many tenants moving to the Palm.',
    verifiedAgent: true,
    avgResponseMinutes: 16,
  },
  {
    email: 'owner@jvchomes.ae',
    name: 'Rohit Malhotra',
    agency: 'jvc',
    role: 'AGENCY_OWNER',
    title: 'Founder',
    phone: '+971 50 100 2009',
  },
];

function scoreFor(lead: LeadSeed): number {
  const sum = lead.scoreReasons.reduce((total, reason) => total + reason.points, 0);
  return Math.max(0, Math.min(100, sum));
}

function temperatureFor(score: number): 'HOT' | 'WARM' | 'COLD' {
  if (score >= 70) return 'HOT';
  if (score >= 45) return 'WARM';
  return 'COLD';
}

const AGENT_AVATARS: Record<string, string> = {
  'admin@propflow.ai': '/images/agents/layla.jpg',
  'owner@marinaandco.ae': '/images/agents/rashid.jpg',
  'manager@marinaandco.ae': '/images/agents/nadia.jpg',
  'sarah@marinaandco.ae': '/images/agents/sarah.jpg',
  'omar@marinaandco.ae': '/images/agents/omar-s.jpg',
  'owner@palmgate.ae': '/images/agents/omar-f.jpg',
  'manager@palmgate.ae': '/images/agents/mariam.jpg',
  'fatima@palmgate.ae': '/images/agents/fatima.jpg',
  'hessa@palmgate.ae': '/images/agents/hessa.jpg',
  'owner@jvchomes.ae': '/images/agents/rohit.jpg',
};

function initialsAvatar(name: string): string {
  const initials = name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(initials)}&background=0B1B26&color=F4EFE6&size=128&bold=true`;
}

async function main() {
  if (!process.argv.includes('--demo')) {
    console.log(
      [
        'Demo seeding is opt-in. Nothing was changed.',
        '',
        'This seed resets the target database and creates fictional agencies,',
        'listings, leads and demo users. Run it only against a local database:',
        '',
        '  npm run db:seed:demo',
        '',
        'Never run it against production or your Neon database.',
      ].join('\n'),
    );
    return;
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed demo data with NODE_ENV=production.');
  }

  console.log('Resetting database…');
  await resetDatabase(prisma);

  console.log('Creating users…');
  const passwordHash = await hashPassword(demoPassword);
  const users = new Map<string, { id: string; name: string }>();
  for (const definition of USERS) {
    const created = await prisma.user.create({
      data: {
        email: definition.email,
        name: definition.name,
        phone: definition.phone,
        passwordHash,
        isPlatformAdmin: definition.isPlatformAdmin ?? false,
        avatarUrl: AGENT_AVATARS[definition.email] ?? initialsAvatar(definition.name),
        languages: definition.languages ?? [],
        specialties: definition.specialties ?? [],
        bio: definition.bio,
        verifiedAgent: definition.verifiedAgent ?? false,
        avgResponseMinutes: definition.avgResponseMinutes,
        lastLoginAt: hoursAgo(2),
      },
      select: { id: true, name: true },
    });
    users.set(definition.email, created);
  }
  const userId = (email: string) => {
    const user = users.get(email);
    if (!user) throw new Error(`Seed user not found: ${email}`);
    return user.id;
  };

  console.log('Creating agencies and teams…');
  const agencies = new Map<
    AgencyKey,
    { id: string; name: string; slug: string; settingsId: string | null }
  >();

  for (const definition of AGENCIES) {
    const created = await prisma.agency.create({
      data: {
        name: definition.name,
        slug: definition.slug,
        status: definition.status,
        plan: definition.plan,
        description: definition.description,
        phone: definition.phone,
        email: definition.email,
        website: definition.website,
        address: definition.address,
        city: 'Dubai',
        areasServed: definition.areasServed,
        brandColor: definition.brandColor,
        approvedAt:
          definition.approvedDaysAgo !== undefined
            ? daysAgo(definition.approvedDaysAgo)
            : null,
        trialEndsAt:
          definition.trialDaysLeft !== undefined
            ? new Date(Date.now() + definition.trialDaysLeft * 24 * 60 * 60 * 1000)
            : null,
        settings: {
          create: {
            quietHoursEnabled: true,
            quietHoursStart: '21:00',
            quietHoursEnd: '08:00',
            viewingDurationMinutes: 45,
            bufferMinutes: 15,
            maxFollowUps: 4,
            followUpDays: [1, 3, 7, 14],
            autoAssign: true,
            hotLeadThreshold: 70,
            consentText:
              'I agree to receive follow-up messages from this agency about my property search. I can opt out at any time.',
          },
        },
      },
      include: { settings: true },
    });
    agencies.set(definition.key, {
      id: created.id,
      name: created.name,
      slug: created.slug,
      settingsId: created.settings?.id ?? null,
    });
  }

  const agencyId = (key: AgencyKey) => {
    const agency = agencies.get(key);
    if (!agency) throw new Error(`Seed agency not found: ${key}`);
    return agency.id;
  };

  for (const definition of USERS) {
    if (!definition.agency || !definition.role) continue;
    await prisma.agencyMember.create({
      data: {
        agencyId: agencyId(definition.agency),
        userId: userId(definition.email),
        role: definition.role,
        title: definition.title,
      },
    });
  }

  console.log('Creating agent availability…');
  const agentEmails = USERS.filter((user) => user.agency && user.role).map(
    (user) => user.email,
  );
  for (const email of agentEmails) {
    const user = USERS.find((candidate) => candidate.email === email)!;
    for (let day = 1; day <= 6; day += 1) {
      await prisma.agentAvailability.create({
        data: {
          agencyId: agencyId(user.agency!),
          agentId: userId(email),
          dayOfWeek: day,
          startTime: '09:00',
          endTime: '18:00',
        },
      });
    }
  }

  console.log('Creating properties…');
  const properties = new Map<
    string,
    { id: string; title: string; community: string; priceMinor: bigint; status: string }
  >();

  // A deliberate mix of verification ages so the demo can show all three states:
  // recently confirmed, due for re-confirmation, and hidden after the grace period.
  const confirmationDays: Record<string, number> = {
    'PF-MR002': 50,
    'PF-MR005': 40,
    'PF-MR008': 17,
    'PF-PG003': 12,
  };
  const furnishedRefs = new Set(['PF-MR008', 'PF-NP002']);

  for (const [index, seed] of PROPERTY_SEEDS.entries()) {
    const created = await prisma.property.create({
      data: {
        agencyId: agencyId(seed.agency),
        reference: seed.reference,
        title: seed.title,
        description: seed.description,
        purpose: seed.purpose,
        type: seed.type,
        status: seed.status,
        priceMinor: fils(seed.priceAed),
        currency: 'AED',
        bedrooms: seed.bedrooms,
        bathrooms: seed.bathrooms,
        sizeSqft: seed.sizeSqft,
        community: seed.community,
        address: seed.address,
        city: 'Dubai',
        latitude: seed.latitude,
        longitude: seed.longitude,
        featured: seed.featured,
        featuredUntil: seed.featured
          ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
          : null,
        lastConfirmedAt: daysAgo(
          seed.lastConfirmedDaysAgo ?? confirmationDays[seed.reference] ?? 1 + (index % 5),
        ),
        furnished: seed.furnished ?? furnishedRefs.has(seed.reference),
        isNewProject: seed.isNewProject ?? false,
        developerName: seed.developerName,
        handoverAt:
          seed.handoverDays !== undefined
            ? new Date(Date.now() + seed.handoverDays * 24 * 60 * 60 * 1000)
            : null,
        listedAt: daysAgo(24 + index * 3),
        images: {
          create: seed.images.map((url, imageIndex) => ({
            url,
            alt: `${seed.title} — photo ${imageIndex + 1}`,
            sortOrder: imageIndex,
          })),
        },
        features: {
          create: seed.features.map((label) => ({ label })),
        },
        statusHistory: {
          create: {
            fromStatus: 'DRAFT',
            toStatus: seed.status,
            changedById: userId('manager@marinaandco.ae'),
            note: 'Imported from the agency listing sheet.',
            createdAt: daysAgo(24 + index * 3),
          },
        },
      },
    });
    properties.set(seed.reference, {
      id: created.id,
      title: created.title,
      community: created.community,
      priceMinor: created.priceMinor,
      status: created.status,
    });
  }

  console.log('Creating leads…');
  const leads = new Map<string, { id: string; reference: string; firstName: string }>();
  const leadRows = new Map<string, LeadSeed>();

  for (const [index, seed] of LEAD_SEEDS.entries()) {
    const score = scoreFor(seed);
    const temperature = temperatureFor(score);
    const assignedUser = seed.assignedTo ? users.get(seed.assignedTo) : undefined;
    const agency = agencies.get(seed.agency)!;
    const property = seed.propertyRef ? properties.get(seed.propertyRef) : undefined;
    const managerId =
      seed.agency === 'marina'
        ? userId('manager@marinaandco.ae')
        : seed.agency === 'palm'
          ? userId('manager@palmgate.ae')
          : userId('owner@jvchomes.ae');

    const statusHistory: Prisma.LeadStatusHistoryUncheckedCreateWithoutLeadInput[] = [
      {
        toStatus: 'NEW',
        reason: 'Lead created',
        createdAt: seed.createdAt,
      },
    ];
    if (seed.status !== 'NEW') {
      statusHistory.push({
        fromStatus: 'NEW',
        toStatus: seed.status,
        changedById: assignedUser?.id ?? managerId,
        reason: 'Seeded pipeline history',
        createdAt: seed.lastActivityAt,
      });
    }

    const created = await prisma.lead.create({
      data: {
        agencyId: agency.id,
        reference: seed.reference || leadReference('MR', index + 1),
        firstName: seed.firstName,
        lastName: seed.lastName,
        email: seed.email,
        phone: seed.phone,
        source: seed.source,
        status: seed.status,
        temperature,
        score,
        scoreReasons: seed.scoreReasons as unknown as Prisma.InputJsonValue,
        intent: seed.intent,
        primaryPropertyId: property?.id ?? null,
        assignedToId: assignedUser?.id ?? null,
        assignedAt: assignedUser ? seed.createdAt : null,
        lastActivityAt: seed.lastActivityAt,
        lastInboundAt: seed.lastInboundAt ?? null,
        consentEmail: seed.consentEmail,
        consentAt: seed.consentEmail ? seed.createdAt : null,
        consentSource: seed.consentSource ?? null,
        unsubscribeToken: seed.unsubscribeToken,
        createdAt: seed.createdAt,
        preferences: seed.preferences
          ? {
              create: {
                intent: seed.intent,
                budgetMinMinor:
                  seed.preferences.budgetMinAed !== undefined
                    ? fils(seed.preferences.budgetMinAed)
                    : null,
                budgetMaxMinor:
                  seed.preferences.budgetMaxAed !== undefined
                    ? fils(seed.preferences.budgetMaxAed)
                    : null,
                areas: seed.preferences.areas,
                propertyType: seed.preferences.propertyType,
                bedrooms: seed.preferences.bedrooms,
                timeline: seed.preferences.timeline,
                financing: seed.preferences.financing,
                notes: seed.preferences.notes,
              },
            }
          : undefined,
        statusHistory: { create: statusHistory },
        scores: {
          create: {
            score,
            temperature,
            reasons: seed.scoreReasons as unknown as Prisma.InputJsonValue,
            source: 'RULES',
            createdAt: seed.lastActivityAt,
          },
        },
        consentRecords:
          seed.consentEmail || seed.optOut
            ? {
                create: {
                  channel: 'EMAIL',
                  granted: seed.consentEmail,
                  source: seed.consentSource ?? 'EMAIL_LINK',
                  createdAt: seed.createdAt,
                },
              }
            : undefined,
        propertyLinks: property ? { create: { propertyId: property.id } } : undefined,
        assignments: assignedUser
          ? {
              create: {
                agentId: assignedUser.id,
                assignedById: managerId,
                reason: 'Assigned during onboarding',
                createdAt: seed.createdAt,
                isActive: !['WON', 'LOST', 'OPTED_OUT'].includes(seed.status),
                endedAt: ['WON', 'LOST', 'OPTED_OUT'].includes(seed.status)
                  ? seed.lastActivityAt
                  : null,
              },
            }
          : undefined,
        optOut: seed.optOut
          ? {
              create: {
                token: `optout-${seed.key}-demo`,
                email: seed.email,
                reason: 'Asked to stop all messages',
                source: 'EMAIL_LINK',
                createdAt: seed.lastActivityAt,
              },
            }
          : undefined,
      },
    });

    if (seed.note) {
      await prisma.leadNote.create({
        data: {
          leadId: created.id,
          authorId: assignedUser?.id ?? managerId,
          body: seed.note,
          createdAt: seed.lastActivityAt,
        },
      });
    }

    leads.set(seed.key, {
      id: created.id,
      reference: created.reference,
      firstName: created.firstName,
    });
    leadRows.set(seed.key, seed);
  }

  console.log('Creating conversations and tool calls…');
  const conversations = new Map<string, { id: string }>();
  let usageCounter = 0;

  for (const seed of CONVERSATION_SEEDS) {
    const lead = leads.get(seed.leadKey);
    if (!lead) throw new Error(`Conversation lead not found: ${seed.leadKey}`);
    const leadSeed = leadRows.get(seed.leadKey)!;
    const property = seed.propertyRef ? properties.get(seed.propertyRef) : undefined;
    const assignedAgent = seed.assignedAgentEmail
      ? users.get(seed.assignedAgentEmail)
      : undefined;
    const firstMessage = seed.messages[0];

    const conversation = await prisma.aiConversation.create({
      data: {
        agencyId: agencyId(leadSeed.agency),
        leadId: lead.id,
        propertyId: property?.id ?? null,
        assignedAgentId: assignedAgent?.id ?? null,
        publicToken: seed.publicToken,
        mode: seed.mode,
        summary: seed.summary,
        state: {
          ...seed.state,
          quickReplies: seed.quickReplies ?? [],
          listingRefs: seed.listingRefs ?? [],
          viewingReference: seed.viewingReference ?? null,
        } as Prisma.InputJsonValue,
        lastMessageAt: seed.lastMessageAt,
        createdAt: firstMessage?.at ?? seed.lastMessageAt,
      },
    });
    conversations.set(seed.key, { id: conversation.id });

    for (const message of seed.messages) {
      await prisma.aiMessage.create({
        data: {
          conversationId: conversation.id,
          role: message.role,
          content: message.content,
          agentId: message.agentEmail ? userId(message.agentEmail) : null,
          createdAt: message.at,
        },
      });
    }

    for (const call of seed.toolCalls) {
      await prisma.aiToolCall.create({
        data: {
          conversationId: conversation.id,
          toolName: call.name,
          input: call.input as Prisma.InputJsonValue,
          output: call.output as Prisma.InputJsonValue,
          status: 'SUCCESS',
          durationMs: 120 + (call.name.length % 7) * 43,
          createdAt: call.at,
        },
      });
    }

    usageCounter += 1;
    await prisma.aiUsageEvent.create({
      data: {
        agencyId: agencyId(leadSeed.agency),
        conversationId: conversation.id,
        provider: 'mock',
        model: 'mock-propflow-v1',
        inputTokens: 820 + usageCounter * 37,
        outputTokens: 260 + usageCounter * 19,
        costUsd: 0.0024,
        createdAt: seed.lastMessageAt,
      },
    });
  }

  console.log('Creating viewings…');
  const viewings = new Map<string, { id: string }>();

  for (const seed of VIEWING_SEEDS) {
    const lead = leads.get(seed.leadKey);
    const property = properties.get(seed.propertyRef);
    if (!lead || !property) throw new Error(`Viewing seed missing lead/property: ${seed.reference}`);
    const leadSeed = leadRows.get(seed.leadKey)!;
    const startsAt = seed.startsAt;
    const endsAt = new Date(startsAt.getTime() + 45 * 60 * 1000);
    const created = await prisma.viewing.create({
      data: {
        agencyId: agencyId(leadSeed.agency),
        reference: seed.reference,
        leadId: lead.id,
        propertyId: property.id,
        agentId: userId(seed.agentEmail),
        createdById: userId(seed.createdByEmail ?? seed.agentEmail),
        manageToken: seed.manageToken,
        startsAt,
        endsAt,
        status: seed.status,
        notes: seed.notes,
        createdAt: daysAgo(6, 3),
      },
    });
    viewings.set(seed.reference, { id: created.id });

    if (seed.status === 'SCHEDULED' || seed.status === 'CONFIRMED') {
      const h24 = new Date(startsAt.getTime() - 24 * 60 * 60 * 1000);
      const h2 = new Date(startsAt.getTime() - 2 * 60 * 60 * 1000);
      for (const [type, scheduledFor] of [
        ['H24', h24],
        ['H2', h2],
      ] as const) {
        const sent = scheduledFor.getTime() < Date.now();
        await prisma.viewingReminder.create({
          data: {
            viewingId: created.id,
            type,
            scheduledFor,
            status: sent ? 'SENT' : 'PENDING',
            sentAt: sent ? scheduledFor : null,
          },
        });
      }
    }
  }

  console.log('Creating follow-up steps and sequences…');
  const followUpSteps = new Map<string, Map<number, string>>();

  for (const definition of AGENCIES) {
    const map = new Map<number, string>();
    for (const [index, step] of DEFAULT_FOLLOW_UP_STEPS.entries()) {
      const created = await prisma.followUpStep.create({
        data: {
          agencyId: agencyId(definition.key),
          day: step.day,
          name: step.name,
          subject: step.subject,
          body: step.body,
          channel: 'EMAIL',
          isActive: true,
          sortOrder: index,
        },
      });
      map.set(step.day, created.id);
    }
    followUpSteps.set(definition.key, map);
  }

  for (const seed of FOLLOW_UP_SEEDS) {
    const lead = leads.get(seed.leadKey);
    const leadSeed = leadRows.get(seed.leadKey);
    if (!lead || !leadSeed) throw new Error(`Follow-up lead not found: ${seed.leadKey}`);
    const property = leadSeed.propertyRef ? properties.get(leadSeed.propertyRef) : undefined;
    const agency = agencies.get(leadSeed.agency)!;
    const startedAt = daysAgo(seed.startedDaysAgo);
    const data = {
      firstName: leadSeed.firstName,
      lastName: leadSeed.lastName ?? '',
      agencyName: agency.name,
      propertyTitle: property?.title ?? 'your saved search',
      community: property?.community ?? 'Dubai',
      price: property ? formatAed(property.priceMinor) : '',
    };

    const sequence = await prisma.followUpSequence.create({
      data: {
        agencyId: agency.id,
        leadId: lead.id,
        status: seed.status,
        startedAt,
        stoppedAt:
          seed.stoppedDaysAgo !== undefined ? daysAgo(seed.stoppedDaysAgo) : null,
        stopReason: seed.stopReason ?? null,
      },
    });

    for (const message of seed.messages) {
      const template = DEFAULT_FOLLOW_UP_STEPS.find((step) => step.day === message.day);
      await prisma.followUpMessage.create({
        data: {
          sequenceId: sequence.id,
          stepId: followUpSteps.get(leadSeed.agency)?.get(message.day) ?? null,
          day: message.day,
          scheduledFor: message.scheduledFor,
          sentAt: message.sentAt ?? null,
          status: message.status,
          subject: renderTemplate(template?.subject ?? 'An update on your search', data),
          body: renderTemplate(template?.body ?? 'Hi {{firstName}}, just checking in.', data),
          channel: 'EMAIL',
          createdAt: startedAt,
        },
      });
    }

    const next = seed.messages
      .filter((message) => message.status === 'PENDING')
      .sort((a, b) => a.scheduledFor.getTime() - b.scheduledFor.getTime())[0];
    await prisma.lead.update({
      where: { id: lead.id },
      data: { nextFollowUpAt: next?.scheduledFor ?? null },
    });
  }

  console.log('Creating knowledge base…');
  for (const seed of KNOWLEDGE_SEEDS) {
    const agency = agencies.get(seed.agency)!;
    const managerId =
      seed.agency === 'marina'
        ? userId('manager@marinaandco.ae')
        : seed.agency === 'palm'
          ? userId('manager@palmgate.ae')
          : userId('owner@jvchomes.ae');
    const source = await prisma.knowledgeSource.create({
      data: {
        agencyId: agency.id,
        title: seed.title,
        type: seed.type,
        description: seed.description,
        status: seed.status,
        createdById: managerId,
        createdAt: daysAgo(40),
      },
    });
    const document = await prisma.knowledgeDocument.create({
      data: {
        sourceId: source.id,
        title: seed.title,
        content: seed.content,
        status: seed.status,
        approvedById: seed.status === 'APPROVED' ? managerId : null,
        approvedAt: seed.status === 'APPROVED' ? daysAgo(20) : null,
        createdAt: daysAgo(40),
      },
    });
    const chunks = seed.content
      .split(/\n\n+/)
      .map((chunk) => chunk.trim())
      .filter(Boolean);
    for (const chunk of chunks) {
      await prisma.knowledgeChunk.create({
        data: {
          documentId: document.id,
          content: chunk,
          tokens: Math.round(chunk.length / 4),
        },
      });
    }
  }

  console.log('Creating notifications, emails, audit log and tickets…');
  for (const seed of NOTIFICATION_SEEDS) {
    const lead = seed.leadKey ? leads.get(seed.leadKey) : undefined;
    await prisma.notification.create({
      data: {
        agencyId: agencyId(seed.agency),
        userId: seed.userEmail ? userId(seed.userEmail) : null,
        leadId: lead?.id ?? null,
        type: seed.type,
        title: seed.title,
        body: seed.body,
        isRead: seed.isRead ?? false,
        readAt: seed.isRead ? hoursAgo(seed.hoursAgo - 0.5) : null,
        createdAt: hoursAgo(seed.hoursAgo),
      },
    });
  }

  for (const seed of EMAIL_SEEDS) {
    const lead = leads.get(seed.leadKey);
    const viewing = seed.viewingRef ? viewings.get(seed.viewingRef) : undefined;
    const sent = ['SENT', 'DELIVERED', 'OPENED'].includes(seed.status);
    await prisma.emailNotification.create({
      data: {
        agencyId: agencyId(seed.agency),
        leadId: lead?.id ?? null,
        viewingId: viewing?.id ?? null,
        toEmail: seed.toEmail,
        subject: seed.subject,
        body: seed.body,
        status: seed.status,
        provider: 'mock',
        providerId: `mock-email-${seed.leadKey}-${seed.hoursAgo}`,
        error: seed.status === 'FAILED' ? 'Mock provider: mailbox unavailable.' : null,
        sentAt: sent ? hoursAgo(Math.max(0, seed.hoursAgo - 0.1)) : null,
        createdAt: hoursAgo(seed.hoursAgo),
      },
    });
  }

  for (const seed of AUDIT_SEEDS) {
    let entityId: string | null = seed.entityId ?? null;
    if (seed.entity === 'Agency' && seed.entityId) {
      entityId = agencies.get(seed.entityId as AgencyKey)?.id ?? seed.entityId;
    } else if (seed.entity === 'Lead' && seed.entityId) {
      entityId = leads.get(seed.entityId)?.id ?? seed.entityId;
    } else if (seed.entity === 'Viewing' && seed.entityId) {
      entityId = viewings.get(seed.entityId)?.id ?? seed.entityId;
    } else if (seed.entity === 'Property' && seed.entityId) {
      entityId = properties.get(seed.entityId)?.id ?? seed.entityId;
    } else if (seed.entity === 'AgencySettings' && seed.agency) {
      entityId = agencies.get(seed.agency)?.settingsId ?? null;
    }

    await prisma.auditLog.create({
      data: {
        agencyId: seed.agency ? agencyId(seed.agency) : null,
        actorId: seed.actorEmail ? userId(seed.actorEmail) : null,
        action: seed.action,
        entity: seed.entity,
        entityId,
        after: seed.after as Prisma.InputJsonValue | undefined,
        ip: '94.200.12.44',
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) PropFlow Demo',
        createdAt: hoursAgo(seed.hoursAgo),
      },
    });
  }

  for (const seed of TICKET_SEEDS) {
    const lead = leads.get(seed.leadKey);
    const conversation = seed.conversationKey ? conversations.get(seed.conversationKey) : undefined;
    await prisma.supportTicket.create({
      data: {
        agencyId: agencyId(seed.agency),
        leadId: lead?.id ?? null,
        conversationId: conversation?.id ?? null,
        subject: seed.subject,
        description: seed.description,
        status: seed.status,
        priority: seed.priority,
        createdAt: hoursAgo(seed.hoursAgo),
      },
    });
  }

  console.log('Creating owner listing requests…');
  await prisma.ownerRequest.createMany({
    data: [
      {
        reference: 'OR-MR001',
        name: 'Mariam Al Suwaidi',
        email: 'mariam.alsuwaidi@example.com',
        phone: '+971 50 417 2280',
        kind: 'SELL',
        propertyType: 'APARTMENT',
        community: 'Dubai Marina',
        bedrooms: 2,
        expectedPriceMinor: fils(2_600_000),
        notes:
          'Owner is relocating in March and wants a realistic valuation before listing. Prefers a weekday morning appointment.',
        status: 'NEW',
        agencyId: agencyId('marina'),
        assignedToId: userId('sarah@marinaandco.ae'),
        createdAt: hoursAgo(7),
      },
      {
        reference: 'OR-MR002',
        name: 'Daniel Chen',
        email: 'daniel.chen@example.com',
        phone: '+971 55 610 9942',
        kind: 'RENT',
        propertyType: 'APARTMENT',
        community: 'Jumeirah Lakes Towers',
        bedrooms: 1,
        expectedPriceMinor: fils(92_000),
        notes:
          'Moving to Singapore for two years and would like the agency to manage the rental. Furniture can stay.',
        status: 'CONTACTED',
        agencyId: agencyId('marina'),
        assignedToId: userId('omar@marinaandco.ae'),
        createdAt: daysAgo(2, 4),
      },
      {
        reference: 'OR-PG001',
        name: 'Lina Haddad',
        email: 'lina.haddad@example.com',
        phone: '+971 52 308 7714',
        kind: 'SELL',
        propertyType: 'VILLA',
        community: 'Palm Jumeirah',
        bedrooms: 4,
        expectedPriceMinor: fils(17_800_000),
        notes:
          'Beachfront villa on a quiet frond. Would like a discreet valuation and an introduction to serious buyers only.',
        status: 'QUALIFIED',
        agencyId: agencyId('palm'),
        assignedToId: userId('fatima@palmgate.ae'),
        createdAt: daysAgo(4, 2),
      },
    ],
  });

  await prisma.savedSearch.create({
    data: {
      token: 'saved-marina-2br-demo',
      email: 'buyer.demo@example.com',
      name: 'Dubai Marina 2-bed under AED 2.6M',
      purpose: 'SALE',
      filters: {
        purpose: 'SALE',
        community: 'Dubai Marina',
        bedrooms: 2,
        maxPrice: 2_600_000,
        verified: true,
      },
      alertsEnabled: true,
      createdAt: daysAgo(3),
      lastAlertAt: daysAgo(1),
    },
  });

  console.log('Creating a pending team invitation…');
  await prisma.invitation.create({
    data: {
      agencyId: agencyId('marina'),
      email: 'leila@marinaandco.ae',
      role: 'AGENT',
      token: 'demo-invite-leila',
      status: 'PENDING',
      invitedById: userId('owner@marinaandco.ae'),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      createdAt: daysAgo(2),
    },
  });

  await prisma.systemSetting.create({
    data: {
      key: 'demo',
      value: {
        seededAt: new Date().toISOString(),
        agencies: AGENCIES.map((agency) => agency.slug),
      } as Prisma.InputJsonValue,
    },
  });

  const counts = {
    agencies: await prisma.agency.count(),
    users: await prisma.user.count(),
    properties: await prisma.property.count(),
    leads: await prisma.lead.count(),
    conversations: await prisma.aiConversation.count(),
    messages: await prisma.aiMessage.count(),
    viewings: await prisma.viewing.count(),
    followUps: await prisma.followUpSequence.count(),
    knowledge: await prisma.knowledgeDocument.count(),
    ownerRequests: await prisma.ownerRequest.count(),
    savedSearches: await prisma.savedSearch.count(),
  };

  console.log('\nPropFlow AI demo data is ready.');
  console.table(counts);
  console.log(`\nDemo account password: ${demoPassword}`);
  console.log('  admin@propflow.ai        Platform admin');
  console.log('  owner@marinaandco.ae     Marina & Co. owner');
  console.log('  manager@marinaandco.ae   Marina & Co. manager');
  console.log('  sarah@marinaandco.ae     Marina & Co. agent');
  console.log('  owner@palmgate.ae        Palm Gate owner');
  console.log('  owner@jvchomes.ae        JVC Homes owner (pending approval)');
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
