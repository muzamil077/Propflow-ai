import { daysAgo, dubaiDate, hoursAgo, minutesAgo } from './seed-utils';

export type MessageSeed = {
  role: 'USER' | 'ASSISTANT' | 'AGENT' | 'SYSTEM';
  content: string;
  at: Date;
  agentEmail?: string;
};

export type ToolCallSeed = {
  name: string;
  input: Record<string, unknown>;
  output: Record<string, unknown>;
  at: Date;
};

export type ConversationSeed = {
  key: string;
  leadKey: string;
  propertyRef?: string;
  mode: 'AI' | 'HUMAN' | 'CLOSED';
  assignedAgentEmail?: string;
  publicToken: string;
  summary: string;
  state: Record<string, unknown>;
  lastMessageAt: Date;
  quickReplies?: string[];
  listingRefs?: string[];
  viewingReference?: string;
  messages: MessageSeed[];
  toolCalls: ToolCallSeed[];
};

export const CONVERSATION_SEEDS: ConversationSeed[] = [
  {
    key: 'aisha',
    leadKey: 'aisha',
    propertyRef: 'PF-MR001',
    mode: 'AI',
    assignedAgentEmail: 'sarah@marinaandco.ae',
    publicToken: 'demo-chat-aisha',
    summary:
      'Aisha wants a 2BR in Dubai Marina under AED 2.6M, moving within 30 days, pre-approved with Emirates NBD. Viewing booked at Marina Heights.',
    state: {
      stage: 'BOOKED',
      intent: 'BUY',
      budgetMaxAed: 2_600_000,
      areas: ['Dubai Marina'],
      propertyType: 'APARTMENT',
      bedrooms: 2,
      timeline: 'IMMEDIATE',
      financing: 'MORTGAGE_PRE_APPROVED',
      firstName: 'Aisha',
      email: 'aisha.alnuaimi@example.com',
      phone: '+971 50 482 1190',
      consentEmail: true,
      messageCount: 10,
    },
    lastMessageAt: minutesAgo(143),
    quickReplies: ['Reschedule', 'Cancel viewing', 'Ask a question'],
    listingRefs: ['PF-MR001'],
    viewingReference: 'VW-MR001',
    messages: [
      {
        role: 'USER',
        content:
          "Hi, I'm looking for a 2-bedroom in Dubai Marina around AED 2.5M. Is the Marina Heights listing still available?",
        at: minutesAgo(182),
      },
      {
        role: 'ASSISTANT',
        content:
          "Hi! I'm the AI assistant for Marina & Co. I can help with Marina Heights in Dubai Marina (AED 2,450,000). Are you looking to buy or rent?",
        at: minutesAgo(180),
      },
      {
        role: 'USER',
        content: 'Buying. I need to move within the next month.',
        at: minutesAgo(175),
      },
      {
        role: 'ASSISTANT',
        content:
          "Thanks — that helps. What budget range should I work with, and is there a particular part of Dubai Marina you prefer?",
        at: minutesAgo(173),
      },
      {
        role: 'USER',
        content: 'Up to about AED 2.6M. I like the Marina Walk side.',
        at: minutesAgo(168),
      },
      {
        role: 'ASSISTANT',
        content:
          "Perfect. I found 2 properties that fit your search. May I have your name and the best email for the viewing confirmation?",
        at: minutesAgo(165),
      },
      {
        role: 'USER',
        content: 'Aisha Al Nuaimi. aisha.alnuaimi@example.com, +971 50 482 1190.',
        at: minutesAgo(160),
      },
      {
        role: 'ASSISTANT',
        content:
          "Thank you, Aisha. I've noted your details. Marina Heights is currently available at AED 2,450,000 — 2 bedrooms, 3 bathrooms and 1,320 sq ft. Would you like to view it this week?",
        at: minutesAgo(158),
      },
      {
        role: 'USER',
        content: 'Yes please. Thursday morning if possible.',
        at: minutesAgo(150),
      },
      {
        role: 'ASSISTANT',
        content:
          'Great — here are the next available viewing times with Sarah Thompson. Which works best for you?',
        at: minutesAgo(148),
      },
      {
        role: 'USER',
        content: 'Thursday at 10am works.',
        at: minutesAgo(145),
      },
      {
        role: 'ASSISTANT',
        content:
          "You're booked — Marina Heights — 2BR with full sea view on Thursday at 10:00 AM. Your reference is VW-MR001. I've emailed the confirmation, and Sarah Thompson will meet you there.",
        at: minutesAgo(143),
      },
    ],
    toolCalls: [
      {
        name: 'search_listings',
        input: { intent: 'BUY', budgetMaxAed: 2_600_000, areas: ['Dubai Marina'] },
        output: { total: 2, relaxed: false },
        at: minutesAgo(164),
      },
      {
        name: 'save_lead_details',
        input: { firstName: 'Aisha', email: 'aisha.alnuaimi@example.com', consentEmail: true },
        output: { saved: true },
        at: minutesAgo(159),
      },
      {
        name: 'calculate_lead_score',
        input: { viewingRequested: true },
        output: { score: 100, temperature: 'HOT' },
        at: minutesAgo(156),
      },
      {
        name: 'get_available_slots',
        input: { propertyId: 'PF-MR001', days: 10 },
        output: { slots: 3, agentName: 'Sarah Thompson' },
        at: minutesAgo(147),
      },
      {
        name: 'book_viewing',
        input: { propertyId: 'PF-MR001', startsAt: 'Thursday 10:00' },
        output: { reference: 'VW-MR001', agentName: 'Sarah Thompson' },
        at: minutesAgo(142),
      },
    ],
  },
  {
    key: 'james',
    leadKey: 'james',
    propertyRef: 'PF-MR004',
    mode: 'HUMAN',
    assignedAgentEmail: 'sarah@marinaandco.ae',
    publicToken: 'demo-chat-james',
    summary:
      'James is relocating from London and wants a 3BR sea-facing home on Bluewaters or in Dubai Marina, cash buyer. Sarah took over to discuss service charges and an offer.',
    state: { stage: 'HANDOVER', intent: 'BUY', budgetMaxAed: 7_500_000, consentEmail: true },
    lastMessageAt: hoursAgo(1),
    quickReplies: [],
    listingRefs: ['PF-MR004'],
    messages: [
      {
        role: 'USER',
        content:
          'I saw the Bluewaters 3BR listing. Is it still available, and what are the service charges?',
        at: hoursAgo(3),
      },
      {
        role: 'ASSISTANT',
        content:
          'Yes — Bluewaters — 3BR sea-facing residence is currently available at AED 6,900,000. The service charge statement is held by the building management; I can ask an agent to send the latest one. Would you like to speak to a person?',
        at: hoursAgo(3),
      },
      {
        role: 'USER',
        content: 'Yes, please. I am a cash buyer and would like to move quickly.',
        at: hoursAgo(2),
      },
      {
        role: 'SYSTEM',
        content: 'Conversation handed over to Sarah Thompson. AI paused.',
        at: hoursAgo(2),
      },
      {
        role: 'AGENT',
        content:
          "Hi James, I'm Sarah — I've got the full history. I'll send the service charge statement and the floor plan this afternoon. Are you free for a viewing on Friday?",
        at: minutesAgo(95),
        agentEmail: 'sarah@marinaandco.ae',
      },
      {
        role: 'USER',
        content: 'Friday works. Please send the documents first so I can review them.',
        at: hoursAgo(1),
      },
    ],
    toolCalls: [
      {
        name: 'get_listing_details',
        input: { reference: 'PF-MR004' },
        output: { available: true, price: 'AED 6,900,000' },
        at: hoursAgo(3),
      },
      {
        name: 'handover_to_agent',
        input: { reason: 'Asked for service charges and a human agent' },
        output: { agentName: 'Sarah Thompson', mode: 'HUMAN' },
        at: hoursAgo(2),
      },
    ],
  },
  {
    key: 'priya',
    leadKey: 'priya',
    propertyRef: 'PF-MR002',
    mode: 'AI',
    assignedAgentEmail: 'omar@marinaandco.ae',
    publicToken: 'demo-chat-priya',
    summary:
      'Priya is a first-time buyer with a mortgage approved by ADCB. Looking for a 1BR in JLT or Dubai Marina, up to AED 1.45M, moving within 30 days.',
    state: {
      stage: 'MATCH',
      intent: 'BUY',
      budgetMaxAed: 1_450_000,
      areas: ['Jumeirah Lakes Towers', 'Dubai Marina'],
      propertyType: 'APARTMENT',
      bedrooms: 1,
      timeline: 'IMMEDIATE',
      financing: 'MORTGAGE_APPROVED',
      firstName: 'Priya',
      email: 'priya.nair@example.com',
      consentEmail: true,
      messageCount: 6,
    },
    lastMessageAt: hoursAgo(6),
    quickReplies: ['Book a viewing', 'See similar listings', 'Talk to an agent'],
    listingRefs: ['PF-MR002'],
    messages: [
      {
        role: 'USER',
        content: 'Looking for a 1-bedroom in JLT. Budget is about 1.4M.',
        at: hoursAgo(7),
      },
      {
        role: 'ASSISTANT',
        content:
          'Happy to help. Are you buying or renting, and when would you like to move?',
        at: hoursAgo(7),
      },
      {
        role: 'USER',
        content: 'Buying. I have a mortgage approved with ADCB and want to move next month.',
        at: hoursAgo(6.5),
      },
      {
        role: 'ASSISTANT',
        content:
          "Great — I found a 1BR at Marina Gate for AED 1,380,000 that fits your budget. It's currently tenanted, with the tenancy details available on request. Would you like to book a viewing?",
        at: hoursAgo(6.2),
      },
      {
        role: 'USER',
        content: 'Yes, but I would like to compare it with another JLT option first.',
        at: hoursAgo(6.1),
      },
      {
        role: 'ASSISTANT',
        content:
          "Of course. I've shared your details with Omar Al Suwaidi, who can send a side-by-side comparison. Would you like me to book a viewing for Marina Gate in the meantime?",
        at: hoursAgo(6),
      },
    ],
    toolCalls: [
      {
        name: 'search_listings',
        input: { intent: 'BUY', budgetMaxAed: 1_450_000, areas: ['Jumeirah Lakes Towers'] },
        output: { total: 1, relaxed: true },
        at: hoursAgo(6.3),
      },
      {
        name: 'save_lead_details',
        input: { intent: 'BUY', budgetMaxAed: 1_450_000, timeline: 'IMMEDIATE' },
        output: { saved: true },
        at: hoursAgo(6.4),
      },
      {
        name: 'calculate_lead_score',
        input: { viewingRequested: false },
        output: { score: 87, temperature: 'HOT' },
        at: hoursAgo(6.1),
      },
    ],
  },
  {
    key: 'elena',
    leadKey: 'elena',
    propertyRef: 'PF-MR004',
    mode: 'AI',
    assignedAgentEmail: 'omar@marinaandco.ae',
    publicToken: 'demo-chat-elena',
    summary:
      'Elena is a cash buyer looking for a 3BR on Bluewaters up to AED 7.2M, ready to move immediately. Viewing slots offered.',
    state: {
      stage: 'OFFER_VIEWING',
      intent: 'BUY',
      budgetMaxAed: 7_200_000,
      areas: ['Bluewaters Island'],
      propertyType: 'APARTMENT',
      bedrooms: 3,
      timeline: 'IMMEDIATE',
      financing: 'CASH',
      firstName: 'Elena',
      email: 'elena.petrova@example.com',
      consentEmail: true,
      messageCount: 5,
    },
    lastMessageAt: hoursAgo(3),
    quickReplies: ['Thu 11:00', 'Fri 14:00', 'Sat 10:00'],
    listingRefs: ['PF-MR004'],
    messages: [
      {
        role: 'USER',
        content: 'Is the Bluewaters 3-bedroom still available? We can pay cash.',
        at: hoursAgo(4),
      },
      {
        role: 'ASSISTANT',
        content:
          'Yes — Bluewaters — 3BR sea-facing residence is currently available at AED 6,900,000. It has 3 bedrooms, 4 bathrooms and 2,150 sq ft. Are you looking to move soon?',
        at: hoursAgo(3.8),
      },
      {
        role: 'USER',
        content: 'Immediately. We are selling in London and want to be in before the school term.',
        at: hoursAgo(3.5),
      },
      {
        role: 'ASSISTANT',
        content:
          'Understood. I can arrange a viewing with Omar Al Suwaidi. Here are the next available times — which works best?',
        at: hoursAgo(3.2),
      },
      {
        role: 'ASSISTANT',
        content: 'Thu 11:00 · Fri 14:00 · Sat 10:00',
        at: hoursAgo(3),
      },
    ],
    toolCalls: [
      {
        name: 'get_listing_details',
        input: { reference: 'PF-MR004' },
        output: { available: true, price: 'AED 6,900,000' },
        at: hoursAgo(3.7),
      },
      {
        name: 'get_available_slots',
        input: { propertyId: 'PF-MR004', days: 10 },
        output: { slots: 3, agentName: 'Omar Al Suwaidi' },
        at: hoursAgo(3.1),
      },
    ],
  },
  {
    key: 'tom',
    leadKey: 'tom',
    propertyRef: 'PF-MR001',
    mode: 'AI',
    assignedAgentEmail: 'omar@marinaandco.ae',
    publicToken: 'demo-chat-tom',
    summary:
      'Tom is a cash buyer looking for a 2BR in Dubai Marina up to AED 2.8M. Viewing confirmed at Marina Heights.',
    state: {
      stage: 'BOOKED',
      intent: 'BUY',
      budgetMaxAed: 2_800_000,
      areas: ['Dubai Marina'],
      propertyType: 'APARTMENT',
      bedrooms: 2,
      timeline: 'IMMEDIATE',
      financing: 'CASH',
      firstName: 'Tom',
      email: 'tom.becker@example.com',
      consentEmail: true,
      messageCount: 8,
    },
    lastMessageAt: hoursAgo(4),
    quickReplies: ['Reschedule', 'Cancel viewing', 'Ask a question'],
    listingRefs: ['PF-MR001'],
    viewingReference: 'VW-MR002',
    messages: [
      {
        role: 'USER',
        content: 'Do you have any 2-bedroom apartments in Dubai Marina with a sea view?',
        at: hoursAgo(6),
      },
      {
        role: 'ASSISTANT',
        content:
          'Yes — Marina Heights has a 2BR with a full sea view at AED 2,450,000. It has 2 bedrooms, 3 bathrooms and 1,320 sq ft. Would you like to check availability or book a viewing?',
        at: hoursAgo(5.9),
      },
      {
        role: 'USER',
        content: 'What is the service charge, and is the building pet friendly?',
        at: hoursAgo(5.5),
      },
      {
        role: 'ASSISTANT',
        content:
          "The service charge statement is available from the building management, and I can ask the agent to send it. Pet policies vary by building — I've asked a team member to confirm Marina Heights' policy in writing.",
        at: hoursAgo(5.3),
      },
      {
        role: 'USER',
        content: 'Thanks. I am a cash buyer and would like to view this week.',
        at: hoursAgo(5),
      },
      {
        role: 'ASSISTANT',
        content:
          'Great — here are the next available viewing times with Omar Al Suwaidi. Which works best?',
        at: hoursAgo(4.8),
      },
      {
        role: 'USER',
        content: 'Tomorrow at 2pm.',
        at: hoursAgo(4.5),
      },
      {
        role: 'ASSISTANT',
        content:
          "You're booked — Marina Heights — 2BR with full sea view tomorrow at 2:00 PM. Your reference is VW-MR002. I've emailed the confirmation, and Omar Al Suwaidi will meet you there.",
        at: hoursAgo(4),
      },
    ],
    toolCalls: [
      {
        name: 'get_listing_details',
        input: { reference: 'PF-MR001' },
        output: { available: true, price: 'AED 2,450,000' },
        at: hoursAgo(5.8),
      },
      {
        name: 'create_support_ticket',
        input: { subject: 'Confirm pet policy at Marina Heights' },
        output: { ticketId: 'seed-ticket-pets', status: 'OPEN' },
        at: hoursAgo(5.2),
      },
      {
        name: 'get_available_slots',
        input: { propertyId: 'PF-MR001', days: 10 },
        output: { slots: 3, agentName: 'Omar Al Suwaidi' },
        at: hoursAgo(4.7),
      },
      {
        name: 'book_viewing',
        input: { propertyId: 'PF-MR001', startsAt: 'Tomorrow 14:00' },
        output: { reference: 'VW-MR002', agentName: 'Omar Al Suwaidi' },
        at: hoursAgo(3.9),
      },
    ],
  },
  {
    key: 'ravi',
    leadKey: 'ravi',
    propertyRef: 'PF-MR001',
    mode: 'HUMAN',
    assignedAgentEmail: 'sarah@marinaandco.ae',
    publicToken: 'demo-chat-ravi',
    summary:
      'Ravi is a cash buyer referred by a past client. Completed a viewing at Marina Heights and asked Sarah for floor plans and service charge history.',
    state: { stage: 'HANDOVER', intent: 'BUY', budgetMaxAed: 2_500_000, consentEmail: true },
    lastMessageAt: hoursAgo(2),
    quickReplies: [],
    listingRefs: ['PF-MR001'],
    messages: [
      {
        role: 'USER',
        content: 'The Hendersons recommended you. I would like to view the Marina Heights 2BR.',
        at: daysAgo(4, 3),
      },
      {
        role: 'ASSISTANT',
        content:
          'Happy to help, Ravi. Marina Heights is currently available at AED 2,450,000. I can book a viewing with Sarah Thompson — when are you free?',
        at: daysAgo(4, 2),
      },
      {
        role: 'USER',
        content: 'Wednesday at noon if possible.',
        at: daysAgo(4, 1),
      },
      {
        role: 'SYSTEM',
        content: 'Viewing VW-MR005 confirmed for Wednesday at 12:00 PM.',
        at: daysAgo(4),
      },
      {
        role: 'AGENT',
        content:
          'Hi Ravi, thanks for coming today. I have attached the floor plan and the last three years of service charges. Let me know if you would like to discuss next steps.',
        at: hoursAgo(2),
        agentEmail: 'sarah@marinaandco.ae',
      },
    ],
    toolCalls: [
      {
        name: 'book_viewing',
        input: { propertyId: 'PF-MR001', startsAt: 'Wednesday 12:00' },
        output: { reference: 'VW-MR005', agentName: 'Sarah Thompson' },
        at: daysAgo(4, 1),
      },
      {
        name: 'handover_to_agent',
        input: { reason: 'Lead completed viewing and asked for documents' },
        output: { agentName: 'Sarah Thompson', mode: 'HUMAN' },
        at: daysAgo(3, 20),
      },
    ],
  },
  {
    key: 'mohammed',
    leadKey: 'mohammed',
    propertyRef: 'PF-MR003',
    mode: 'AI',
    assignedAgentEmail: 'sarah@marinaandco.ae',
    publicToken: 'demo-chat-mohammed',
    summary:
      'Mohammed submitted a form asking about 2BR rentals in Dubai Marina or JLT, budget AED 120–160K. Consent not given for follow-ups.',
    state: {
      stage: 'QUALIFY',
      intent: 'RENT',
      budgetMaxAed: 160_000,
      areas: ['Dubai Marina', 'Jumeirah Lakes Towers'],
      propertyType: 'APARTMENT',
      bedrooms: 2,
      timeline: 'ONE_TO_THREE_MONTHS',
      consentEmail: false,
      messageCount: 3,
    },
    lastMessageAt: hoursAgo(5),
    quickReplies: ['Book a viewing', 'See matching listings', 'Talk to an agent'],
    listingRefs: ['PF-MR003'],
    messages: [
      {
        role: 'USER',
        content: 'Hi, I submitted a form about renting a 2-bedroom. Budget 120-160k.',
        at: hoursAgo(5.2),
      },
      {
        role: 'ASSISTANT',
        content:
          'Thanks Mohammed. I found a 2BR in JLT at AED 145,000 per year. It has 2 bedrooms, 2 bathrooms and 1,180 sq ft, with a lake view and metro access nearby. Would you like to book a viewing?',
        at: hoursAgo(5.1),
      },
      {
        role: 'ASSISTANT',
        content:
          'Would you like me to book a viewing, show more listings, or answer anything else?',
        at: hoursAgo(5),
      },
    ],
    toolCalls: [
      {
        name: 'search_listings',
        input: { intent: 'RENT', budgetMaxAed: 160_000, areas: ['Jumeirah Lakes Towers'] },
        output: { total: 1, relaxed: false },
        at: hoursAgo(5.15),
      },
    ],
  },
  {
    key: 'chloe',
    leadKey: 'chloe',
    mode: 'CLOSED',
    assignedAgentEmail: 'omar@marinaandco.ae',
    publicToken: 'demo-chat-chloe',
    summary: 'Chloe asked to stop all messages and was opted out.',
    state: { stage: 'OPTED_OUT', intent: 'RENT', consentEmail: false, messageCount: 3 },
    lastMessageAt: daysAgo(7, 3),
    quickReplies: [],
    messages: [
      {
        role: 'USER',
        content: 'Please stop emailing me about rentals.',
        at: daysAgo(7, 4),
      },
      {
        role: 'ASSISTANT',
        content:
          "You're opted out. I've stopped all follow-up messages and will not contact you again. If you change your mind, you can reply here and a team member will help.",
        at: daysAgo(7, 3.9),
      },
    ],
    toolCalls: [
      {
        name: 'opt_out_lead',
        input: { reason: 'Please stop emailing me about rentals.' },
        output: { optedOut: true },
        at: daysAgo(7, 3.9),
      },
    ],
  },
  {
    key: 'isabella',
    leadKey: 'isabella',
    propertyRef: 'PF-PG001',
    mode: 'AI',
    assignedAgentEmail: 'fatima@palmgate.ae',
    publicToken: 'demo-chat-isabella',
    summary:
      'Isabella is relocating from Milan and wants a 4BR beachfront villa on the Palm with a private pool. Viewing booked for Frond D.',
    state: {
      stage: 'BOOKED',
      intent: 'BUY',
      budgetMaxAed: 19_000_000,
      areas: ['Palm Jumeirah'],
      propertyType: 'VILLA',
      bedrooms: 4,
      timeline: 'IMMEDIATE',
      financing: 'CASH',
      firstName: 'Isabella',
      email: 'isabella.rossi@example.com',
      consentEmail: true,
      messageCount: 7,
    },
    lastMessageAt: hoursAgo(5),
    quickReplies: ['Reschedule', 'Cancel viewing', 'Ask a question'],
    listingRefs: ['PF-PG001'],
    viewingReference: 'VW-PG001',
    messages: [
      {
        role: 'USER',
        content: 'We are moving from Milan and would like a beachfront villa on the Palm.',
        at: hoursAgo(6.5),
      },
      {
        role: 'ASSISTANT',
        content:
          "Welcome! I'm the AI assistant for Palm Gate Properties. I can help with Palm Jumeirah — 4BR beachfront villa at AED 18,500,000. It has direct beach access and a private pool. Are you looking to buy or rent?",
        at: hoursAgo(6.4),
      },
      {
        role: 'USER',
        content: 'Buying. Budget up to 19M, cash.',
        at: hoursAgo(6.2),
      },
      {
        role: 'USER',
        content: 'Can we view it this week? We are in Dubai until Sunday.',
        at: hoursAgo(6),
      },
      {
        role: 'ASSISTANT',
        content:
          'Yes — here are the next available times with Fatima Al Marri. Which works best?',
        at: hoursAgo(5.8),
      },
      {
        role: 'USER',
        content: 'Thursday at noon.',
        at: hoursAgo(5.3),
      },
      {
        role: 'ASSISTANT',
        content:
          "You're booked — Palm Jumeirah — 4BR beachfront villa on Thursday at 12:00 PM. Your reference is VW-PG001. I've emailed the confirmation, and Fatima Al Marri will meet you at the property.",
        at: hoursAgo(5),
      },
    ],
    toolCalls: [
      {
        name: 'search_listings',
        input: { intent: 'BUY', budgetMaxAed: 19_000_000, areas: ['Palm Jumeirah'] },
        output: { total: 3, relaxed: false },
        at: hoursAgo(6.3),
      },
      {
        name: 'get_available_slots',
        input: { propertyId: 'PF-PG001', days: 10 },
        output: { slots: 3, agentName: 'Fatima Al Marri' },
        at: hoursAgo(5.9),
      },
      {
        name: 'book_viewing',
        input: { propertyId: 'PF-PG001', startsAt: 'Thursday 12:00' },
        output: { reference: 'VW-PG001', agentName: 'Fatima Al Marri' },
        at: hoursAgo(5.1),
      },
      {
        name: 'calculate_lead_score',
        input: { viewingRequested: true },
        output: { score: 100, temperature: 'HOT' },
        at: hoursAgo(5.05),
      },
    ],
  },
  {
    key: 'charlotte',
    leadKey: 'charlotte',
    propertyRef: 'PF-PG003',
    mode: 'HUMAN',
    assignedAgentEmail: 'fatima@palmgate.ae',
    publicToken: 'demo-chat-charlotte',
    summary:
      'Charlotte viewed the Palm Beach Residences 2BR and is discussing offer terms with Fatima. AI is paused.',
    state: { stage: 'HANDOVER', intent: 'BUY', budgetMaxAed: 6_000_000, consentEmail: true },
    lastMessageAt: daysAgo(2, 3),
    quickReplies: [],
    listingRefs: ['PF-PG003'],
    messages: [
      {
        role: 'USER',
        content: 'I would like to make an offer on the Palm Beach Residences 2BR.',
        at: daysAgo(3, 2),
      },
      {
        role: 'ASSISTANT',
        content:
          "I can't negotiate the price, promise a discount, or confirm terms — only a human agent can do that. I can connect you with Fatima Al Marri, who handled your viewing.",
        at: daysAgo(3, 1.9),
      },
      {
        role: 'SYSTEM',
        content: 'Conversation handed over to Fatima Al Marri. AI paused.',
        at: daysAgo(3, 1.8),
      },
      {
        role: 'AGENT',
        content:
          'Hi Charlotte, thank you for the offer. I have shared it with the owner and will come back to you with a written response. I will not confirm anything until we have it in writing.',
        at: daysAgo(2, 3),
        agentEmail: 'fatima@palmgate.ae',
      },
    ],
    toolCalls: [
      {
        name: 'handover_to_agent',
        input: { reason: 'Lead wants to make an offer' },
        output: { agentName: 'Fatima Al Marri', mode: 'HUMAN' },
        at: daysAgo(3, 1.9),
      },
    ],
  },
  {
    key: 'yusuf',
    leadKey: 'yusuf',
    propertyRef: 'PF-PG004',
    mode: 'AI',
    publicToken: 'demo-chat-yusuf',
    summary:
      'Yusuf submitted a form about the 5BR signature villa. Budget AED 28–33M, pre-approved. Not yet assigned.',
    state: {
      stage: 'QUALIFY',
      intent: 'BUY',
      budgetMaxAed: 33_000_000,
      areas: ['Palm Jumeirah'],
      propertyType: 'VILLA',
      bedrooms: 5,
      timeline: 'THREE_TO_SIX_MONTHS',
      consentEmail: false,
      messageCount: 2,
    },
    lastMessageAt: hoursAgo(8),
    quickReplies: ['Book a viewing', 'Talk to an agent'],
    listingRefs: ['PF-PG004'],
    messages: [
      {
        role: 'USER',
        content: 'I am interested in the 5-bedroom signature villa. Can you send more details?',
        at: hoursAgo(8.1),
      },
      {
        role: 'ASSISTANT',
        content:
          'Palm Jumeirah — 5BR signature villa is currently available at AED 32,000,000. It has a private beach, pool and landscaped garden, with 5 bedrooms, 6 bathrooms and 6,800 sq ft. Would you like to book a viewing or speak to an agent?',
        at: hoursAgo(8),
      },
    ],
    toolCalls: [
      {
        name: 'get_listing_details',
        input: { reference: 'PF-PG004' },
        output: { available: true, price: 'AED 32,000,000' },
        at: hoursAgo(8.05),
      },
    ],
  },
  {
    key: 'arjun',
    leadKey: 'arjun',
    propertyRef: 'PF-JV001',
    mode: 'AI',
    assignedAgentEmail: 'owner@jvchomes.ae',
    publicToken: 'demo-chat-arjun',
    summary:
      'Arjun is a first-time buyer with a mortgage approved, looking for a 2BR in JVC up to AED 1.1M. Waiting for the agency account to be approved.',
    state: {
      stage: 'QUALIFY',
      intent: 'BUY',
      budgetMaxAed: 1_100_000,
      areas: ['Jumeirah Village Circle'],
      propertyType: 'APARTMENT',
      bedrooms: 2,
      timeline: 'IMMEDIATE',
      financing: 'MORTGAGE_APPROVED',
      consentEmail: true,
      messageCount: 4,
    },
    lastMessageAt: daysAgo(1, 3),
    quickReplies: ['Book a viewing', 'Talk to an agent'],
    listingRefs: ['PF-JV001'],
    messages: [
      {
        role: 'USER',
        content: 'Is the JVC 2-bedroom still available? My budget is 1.1M.',
        at: daysAgo(2, 2),
      },
      {
        role: 'ASSISTANT',
        content:
          'Yes — JVC — 2BR with community view is currently available at AED 1,050,000. It has 2 bedrooms, 2 bathrooms and 1,100 sq ft. Are you buying with a mortgage?',
        at: daysAgo(2, 1.9),
      },
      {
        role: 'USER',
        content: 'Yes, approved with Mashreq. I want to move as soon as possible.',
        at: daysAgo(1, 3),
      },
      {
        role: 'ASSISTANT',
        content:
          'Thank you, Arjun. I have noted your details. An agent will confirm the viewing times as soon as the agency account is active.',
        at: daysAgo(1, 2.9),
      },
    ],
    toolCalls: [
      {
        name: 'get_listing_details',
        input: { reference: 'PF-JV001' },
        output: { available: true, price: 'AED 1,050,000' },
        at: daysAgo(2, 1.95),
      },
    ],
  },
  {
    key: 'daniel',
    leadKey: 'daniel',
    propertyRef: 'PF-MR005',
    mode: 'AI',
    assignedAgentEmail: 'sarah@marinaandco.ae',
    publicToken: 'demo-chat-daniel',
    summary:
      'Daniel is a cash buyer looking at Downtown 2BRs up to AED 3.4M, planning to move in 3–6 months. Enrolled in nurture follow-ups.',
    state: {
      stage: 'QUALIFY',
      intent: 'BUY',
      budgetMaxAed: 3_400_000,
      areas: ['Downtown Dubai'],
      propertyType: 'APARTMENT',
      bedrooms: 2,
      timeline: 'THREE_TO_SIX_MONTHS',
      financing: 'CASH',
      consentEmail: true,
      messageCount: 4,
    },
    lastMessageAt: daysAgo(2, 4),
    quickReplies: ['See matching listings', 'Talk to an agent'],
    listingRefs: ['PF-MR005'],
    messages: [
      {
        role: 'USER',
        content: 'I am interested in Downtown but will not be ready to buy for a few months.',
        at: daysAgo(3, 5),
      },
      {
        role: 'ASSISTANT',
        content:
          'That is completely fine. I can send occasional updates on Downtown 2BRs around AED 3–3.4M. Would you like that?',
        at: daysAgo(3, 4.9),
      },
      {
        role: 'USER',
        content: 'Yes, email is fine. I am a cash buyer.',
        at: daysAgo(3, 2),
      },
      {
        role: 'ASSISTANT',
        content:
          'Thank you, Daniel. I have added you to our follow-up list. You can opt out at any time, and we will stop as soon as you reply.',
        at: daysAgo(2, 4),
      },
    ],
    toolCalls: [
      {
        name: 'save_lead_details',
        input: { consentEmail: true, timeline: 'THREE_TO_SIX_MONTHS', financing: 'CASH' },
        output: { saved: true },
        at: daysAgo(3, 2.1),
      },
      {
        name: 'schedule_follow_up',
        input: { reason: 'Nurture until buyer is ready' },
        output: { status: 'ACTIVE', messages: 4 },
        at: daysAgo(3, 2),
      },
    ],
  },
  {
    key: 'nina',
    leadKey: 'nina',
    propertyRef: 'PF-PG002',
    mode: 'AI',
    assignedAgentEmail: 'hessa@palmgate.ae',
    publicToken: 'demo-chat-nina',
    summary:
      'Nina plans to rent a 3BR Palm villa later next year. Enrolled in occasional follow-ups.',
    state: {
      stage: 'QUALIFY',
      intent: 'RENT',
      budgetMaxAed: 400_000,
      areas: ['Palm Jumeirah'],
      propertyType: 'VILLA',
      bedrooms: 3,
      timeline: 'SIX_PLUS_MONTHS',
      financing: 'UNDECIDED',
      consentEmail: true,
      messageCount: 3,
    },
    lastMessageAt: daysAgo(1, 2),
    quickReplies: ['See matching listings', 'Talk to an agent'],
    listingRefs: ['PF-PG002'],
    messages: [
      {
        role: 'USER',
        content: 'We are planning a move next year. Is the 3BR garden villa a good fit?',
        at: daysAgo(2, 3),
      },
      {
        role: 'ASSISTANT',
        content:
          'Palm Jumeirah — 3BR garden villa is available for AED 420,000 per year. It has a private garden, community pool and beach access. Since your move is later, would you like occasional updates instead of a viewing now?',
        at: daysAgo(2, 2.9),
      },
      {
        role: 'USER',
        content: 'Yes, occasional updates are perfect. Email is fine.',
        at: daysAgo(1, 2),
      },
    ],
    toolCalls: [
      {
        name: 'schedule_follow_up',
        input: { reason: 'Long-term renter, occasional updates' },
        output: { status: 'ACTIVE', messages: 4 },
        at: daysAgo(1, 1.9),
      },
    ],
  },
];

export type ViewingSeed = {
  leadKey: string;
  propertyRef: string;
  agentEmail: string;
  createdByEmail?: string;
  reference: string;
  manageToken: string;
  startsAt: Date;
  status: 'SCHEDULED' | 'CONFIRMED' | 'COMPLETED' | 'NO_SHOW' | 'CANCELLED' | 'RESCHEDULED';
  notes?: string;
};

export const VIEWING_SEEDS: ViewingSeed[] = [
  {
    leadKey: 'aisha',
    propertyRef: 'PF-MR001',
    agentEmail: 'sarah@marinaandco.ae',
    createdByEmail: 'sarah@marinaandco.ae',
    reference: 'VW-MR001',
    manageToken: 'demo-view-aisha',
    startsAt: dubaiDate(2, '10:00'),
    status: 'SCHEDULED',
    notes: 'Buyer pre-approved with Emirates NBD. Wants a high floor and full sea view.',
  },
  {
    leadKey: 'tom',
    propertyRef: 'PF-MR001',
    agentEmail: 'omar@marinaandco.ae',
    createdByEmail: 'omar@marinaandco.ae',
    reference: 'VW-MR002',
    manageToken: 'demo-view-tom',
    startsAt: dubaiDate(1, '14:00'),
    status: 'CONFIRMED',
    notes: 'Cash buyer. Asked for service charge statement and pet policy.',
  },
  {
    leadKey: 'khalid',
    propertyRef: 'PF-MR006',
    agentEmail: 'omar@marinaandco.ae',
    createdByEmail: 'omar@marinaandco.ae',
    reference: 'VW-MR003',
    manageToken: 'demo-view-khalid',
    startsAt: dubaiDate(3, '11:00'),
    status: 'SCHEDULED',
    notes: 'Penthouse viewing. Cash buyer, called the office directly.',
  },
  {
    leadKey: 'hannah',
    propertyRef: 'PF-MR005',
    agentEmail: 'sarah@marinaandco.ae',
    createdByEmail: 'sarah@marinaandco.ae',
    reference: 'VW-MR004',
    manageToken: 'demo-view-hannah',
    startsAt: dubaiDate(-4, '10:00'),
    status: 'COMPLETED',
    notes: 'First viewing completed. Wants a second viewing this week.',
  },
  {
    leadKey: 'ravi',
    propertyRef: 'PF-MR001',
    agentEmail: 'sarah@marinaandco.ae',
    createdByEmail: 'sarah@marinaandco.ae',
    reference: 'VW-MR005',
    manageToken: 'demo-view-ravi',
    startsAt: dubaiDate(-3, '12:00'),
    status: 'COMPLETED',
    notes: 'Completed. Sarah sent floor plans and service charge history.',
  },
  {
    leadKey: 'lucas',
    propertyRef: 'PF-MR007',
    agentEmail: 'omar@marinaandco.ae',
    createdByEmail: 'omar@marinaandco.ae',
    reference: 'VW-MR006',
    manageToken: 'demo-view-lucas',
    startsAt: dubaiDate(-6, '16:00'),
    status: 'NO_SHOW',
    notes: 'No-show. Two follow-ups sent, no reply.',
  },
  {
    leadKey: 'grace',
    propertyRef: 'PF-MR008',
    agentEmail: 'omar@marinaandco.ae',
    createdByEmail: 'omar@marinaandco.ae',
    reference: 'VW-MR007',
    manageToken: 'demo-view-grace',
    startsAt: dubaiDate(-10, '11:00'),
    status: 'COMPLETED',
    notes: 'Viewed the JLT 1BR. Paused her search while travelling.',
  },
  {
    leadKey: 'isabella',
    propertyRef: 'PF-PG001',
    agentEmail: 'fatima@palmgate.ae',
    createdByEmail: 'fatima@palmgate.ae',
    reference: 'VW-PG001',
    manageToken: 'demo-view-isabella',
    startsAt: dubaiDate(2, '12:00'),
    status: 'SCHEDULED',
    notes: 'Relocating from Milan. Cash buyer, in Dubai until Sunday.',
  },
  {
    leadKey: 'charlotte',
    propertyRef: 'PF-PG003',
    agentEmail: 'fatima@palmgate.ae',
    createdByEmail: 'fatima@palmgate.ae',
    reference: 'VW-PG002',
    manageToken: 'demo-view-charlotte',
    startsAt: dubaiDate(-2, '15:00'),
    status: 'COMPLETED',
    notes: 'Completed. Offer discussion handed to Fatima.',
  },
  {
    leadKey: 'ahmed',
    propertyRef: 'PF-PG002',
    agentEmail: 'hessa@palmgate.ae',
    createdByEmail: 'hessa@palmgate.ae',
    reference: 'VW-PG003',
    manageToken: 'demo-view-ahmed',
    startsAt: dubaiDate(4, '09:30'),
    status: 'SCHEDULED',
    notes: 'Family of four. Wants to see the garden and community beach.',
  },
];

export type FollowUpSeed = {
  leadKey: string;
  status: 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'STOPPED';
  startedDaysAgo: number;
  stopReason?: string;
  stoppedDaysAgo?: number;
  messages: Array<{
    day: number;
    status: 'PENDING' | 'SENT' | 'CANCELLED';
    scheduledFor: Date;
    sentAt?: Date;
  }>;
};

export const FOLLOW_UP_SEEDS: FollowUpSeed[] = [
  {
    leadKey: 'daniel',
    status: 'ACTIVE',
    startedDaysAgo: 3,
    messages: [
      { day: 1, status: 'SENT', scheduledFor: daysAgo(2, 0), sentAt: daysAgo(2, 1) },
      { day: 3, status: 'PENDING', scheduledFor: dubaiDate(1, '10:00') },
      { day: 7, status: 'PENDING', scheduledFor: dubaiDate(5, '10:00') },
      { day: 14, status: 'PENDING', scheduledFor: dubaiDate(12, '10:00') },
    ],
  },
  {
    leadKey: 'grace',
    status: 'PAUSED',
    startedDaysAgo: 10,
    messages: [
      { day: 1, status: 'SENT', scheduledFor: daysAgo(9, 0), sentAt: daysAgo(9, 1) },
      { day: 3, status: 'SENT', scheduledFor: daysAgo(7, 0), sentAt: daysAgo(7, 1) },
      { day: 7, status: 'PENDING', scheduledFor: dubaiDate(3, '10:00') },
      { day: 14, status: 'PENDING', scheduledFor: dubaiDate(10, '10:00') },
    ],
  },
  {
    leadKey: 'nina',
    status: 'ACTIVE',
    startedDaysAgo: 2,
    messages: [
      { day: 1, status: 'SENT', scheduledFor: daysAgo(1, 0), sentAt: daysAgo(1, 1) },
      { day: 3, status: 'PENDING', scheduledFor: dubaiDate(1, '10:00') },
      { day: 7, status: 'PENDING', scheduledFor: dubaiDate(5, '10:00') },
      { day: 14, status: 'PENDING', scheduledFor: dubaiDate(12, '10:00') },
    ],
  },
  {
    leadKey: 'chloe',
    status: 'STOPPED',
    startedDaysAgo: 8,
    stoppedDaysAgo: 7,
    stopReason: 'Lead opted out',
    messages: [
      { day: 1, status: 'CANCELLED', scheduledFor: daysAgo(7, 0) },
      { day: 3, status: 'CANCELLED', scheduledFor: daysAgo(5, 0) },
    ],
  },
];
