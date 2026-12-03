export type KnowledgeSeed = {
  agency: 'marina' | 'palm' | 'jvc';
  title: string;
  type: 'GUIDE' | 'FAQ' | 'AREA_GUIDE' | 'POLICY' | 'PROCESS';
  description: string;
  status: 'DRAFT' | 'APPROVED' | 'ARCHIVED';
  content: string;
};

export const KNOWLEDGE_SEEDS: KnowledgeSeed[] = [
  {
    agency: 'marina',
    title: 'The Dubai buying process',
    type: 'GUIDE',
    description: 'A plain-language overview of how a resale purchase works in Dubai.',
    status: 'APPROVED',
    content: `The Dubai buying process usually follows a clear sequence. After you agree the commercial terms with the seller, the agent prepares a written offer or Memorandum of Understanding (MOU). The buyer normally pays a deposit into a regulated escrow account while the seller obtains the building NOC.

The transfer is registered with the Dubai Land Department (DLD). The buyer and seller (or their representatives) attend the transfer appointment, pay the applicable DLD fees, and the title deed is issued in the buyer's name. A good agent will give you a written checklist and a fee breakdown before you commit.

The AI assistant can explain the general steps and help you book viewings. It cannot negotiate the price, confirm a deal, or give legal or tax advice. A human agent and a qualified professional must handle those parts.`,
  },
  {
    agency: 'marina',
    title: 'Agency commission and DLD fees',
    type: 'FAQ',
    description: 'How fees are agreed and why you should always ask for a written breakdown.',
    status: 'APPROVED',
    content: `Agency commission is agreed in writing before you make an offer. The amount can vary by agency, property and deal structure, so ask for a written fee breakdown rather than relying on a verbal estimate.

The Dubai Land Department (DLD) sets the property transfer fee and any administration charges. These are separate from the agency commission. Your agent should confirm the current DLD amounts with you at the time of transfer, because the applicable fees can change.

The AI assistant will never quote a final fee, promise a discount, or collect a payment. It can share general information and connect you with an agent who will confirm everything in writing.`,
  },
  {
    agency: 'marina',
    title: 'Mortgages and pre-approval',
    type: 'FAQ',
    description: 'General information about mortgages, pre-approval and who can advise you.',
    status: 'APPROVED',
    content: `Most banks in the UAE offer mortgages to residents and non-residents, subject to their own criteria. A pre-approval is an indication of how much a bank may lend; it is not a final mortgage offer. A formal approval usually follows a property valuation and a full document review.

Typical documents include passport and visa copies, Emirates ID, proof of income, bank statements and a salary certificate. Requirements differ by bank and by your profile. A licensed mortgage broker or the bank can tell you exactly what applies to you.

Marina & Co. can introduce you to a licensed mortgage partner, but we do not give mortgage advice. The AI assistant cannot advise on affordability, interest rates or approval chances. It will offer to connect you with a qualified person.`,
  },
  {
    agency: 'marina',
    title: 'Renting in Dubai',
    type: 'GUIDE',
    description: 'The rental journey from viewing to moving in.',
    status: 'APPROVED',
    content: `Renting in Dubai normally starts with a viewing and an offer. Once the landlord accepts, you sign a tenancy contract and pay the agreed security deposit and rent cheques. The tenancy is then registered with Ejari, and you set up DEWA and any building access permits.

Security deposits and payment terms are agreed in the tenancy contract. A common starting point is a 5% deposit for an unfurnished home and 10% for a furnished home, but the contract always takes priority. Always confirm the deposit, cheque schedule, maintenance responsibilities and notice period in writing.

The AI assistant can help you shortlist homes and book viewings. It cannot sign a contract, collect a deposit or confirm a rental deal. A human agent will guide you through the paperwork.`,
  },
  {
    agency: 'marina',
    title: 'Dubai Marina area guide',
    type: 'AREA_GUIDE',
    description: 'What living in Dubai Marina is really like.',
    status: 'APPROVED',
    content: `Dubai Marina is a waterfront district built around a 3.5 km canal, with high-rise apartments, a walkable promenade and direct beach access at Marina Beach. The Dubai Metro and tram connect the community to the rest of the city, and the Marina Walk has cafés, restaurants and supermarkets at street level.

The area suits buyers and renters who want a lively, walkable lifestyle close to the water. Towers on the Marina Walk side tend to be busier at weekends, while the JLT side is quieter and often better value. Sea-view units carry a premium, and high floors are popular.

Schools, clinics and everyday services are nearby, and JBR and Bluewaters are within a short drive. Traffic around the Marina can be heavy at peak times. A viewing is the best way to judge noise, light and the exact view from a unit.`,
  },
  {
    agency: 'marina',
    title: 'Viewings, privacy and opt-out',
    type: 'POLICY',
    description: 'How we handle viewings, messages, quiet hours and your data.',
    status: 'APPROVED',
    content: `Viewings are usually scheduled for 45 minutes, with a short buffer between appointments. Please bring a photo ID and arrive a few minutes early. Your agent will confirm the meeting point and may ask for a phone number so they can reach you on the day.

We only send follow-up messages if you have given consent. Messages are paused during quiet hours, which are normally 21:00 to 08:00 Dubai time. Every follow-up email includes an unsubscribe link, and replying to a message also stops the sequence.

You can ask us to stop all messages, correct your details, or delete your personal data at any time. Use the unsubscribe link, reply to the AI assistant, or contact the agency directly. Opting out does not affect an existing viewing or tenancy.`,
  },
  {
    agency: 'marina',
    title: 'Service charges and building rules',
    type: 'FAQ',
    description: 'Where service charges come from and what to check before you buy.',
    status: 'DRAFT',
    content: `Service charges are set by the building's owners association and cover shared facilities, maintenance, insurance and management. The amount depends on the building, the unit size and the services provided.

Before you buy, ask for the latest service charge statement, the budget for the current year, and any known special assessments. Also check the building's rules on pets, short-term rentals, parking and move-in permits. These rules are set by the building management and can change.

This draft is awaiting approval from the agency manager. The AI assistant will not use it until it is approved.`,
  },
  {
    agency: 'palm',
    title: 'Palm Jumeirah area guide',
    type: 'AREA_GUIDE',
    description: 'Beachfront living on the Palm, from fronds to the trunk.',
    status: 'APPROVED',
    content: `Palm Jumeirah is a man-made island shaped like a palm tree, with villas on the fronds, apartments and hotels on the trunk, and a crescent of beachfront resorts. Many villas have private beach access and pools, while apartment buildings offer shared beaches, pools and gyms.

The island suits buyers and renters looking for resort-style living, larger villas and open water views. The trade-off is distance: getting on and off the Palm can take longer at peak times, and everyday errands usually mean driving to the trunk or the mainland.

Schools and hospitals are a short drive away in Al Sufouh and Dubai Marina. Nightlife and restaurants are concentrated around the hotels. Check the exact beach access, plot size and building rules before you commit.`,
  },
  {
    agency: 'palm',
    title: 'Buying a Palm Jumeirah villa',
    type: 'GUIDE',
    description: 'What to check when buying a villa on the Palm.',
    status: 'APPROVED',
    content: `Buying a villa on the Palm Jumeirah involves the same core process as any Dubai resale: written offer, deposit into escrow, seller NOC, DLD transfer and title deed. Villas add a few extra checks.

Ask for the plot survey, the building completion certificate, the latest service charge statement and any owner association rules. Check the beach access rights, the pool and garden maintenance arrangements, and whether any extensions were approved. A structural survey is worth considering for older villas.

Palm Gate Properties can arrange viewings and introduce you to lawyers and surveyors. The AI assistant cannot negotiate, confirm a deal, or give legal advice. It will hand you to a human agent for those conversations.`,
  },
  {
    agency: 'palm',
    title: 'Palm Jumeirah rental guide',
    type: 'FAQ',
    description: 'Renting a villa or apartment on the Palm.',
    status: 'DRAFT',
    content: `Most Palm rentals are annual and unfurnished, although furnished villas and short-term stays are also available. The tenancy contract should set out the rent, cheque schedule, security deposit, maintenance responsibilities and notice period.

Check the community rules on pets, guests, parking and beach access. For villas, confirm who maintains the pool and garden. For apartments, ask about building move-in fees and access cards.

This draft is awaiting approval. The AI assistant will not use it until a manager approves it.`,
  },
  {
    agency: 'jvc',
    title: 'JVC area guide',
    type: 'AREA_GUIDE',
    description: 'A practical guide to Jumeirah Village Circle.',
    status: 'APPROVED',
    content: `Jumeirah Village Circle (JVC) is a family-friendly community of low- and mid-rise buildings, townhouses and villas arranged around a circular road network. It offers more space for the money than the Marina or Downtown, with a growing choice of schools, nurseries, supermarkets and cafés.

JVC suits buyers and renters who want a quieter community and easy access to Al Khail Road and the Dubai Metro extension. Distances are short by car, but some streets are more walkable than others. Check the specific building, parking and noise exposure before you commit.

The area is still developing, so construction nearby is possible. Ask the agent about current and planned works, and visit at different times of day if you can.`,
  },
  {
    agency: 'jvc',
    title: 'JVC buying process',
    type: 'GUIDE',
    description: 'A first-time buyer overview for JVC apartments.',
    status: 'DRAFT',
    content: `The JVC buying process follows the standard Dubai resale route: agree the price in writing, pay a deposit into escrow, obtain the seller NOC, then transfer at the Dubai Land Department and receive the title deed.

For apartments, ask for the latest service charge statement, the building's owner association rules and the parking allocation. For mortgaged purchases, your bank will arrange a valuation and issue a final offer before transfer.

This draft is awaiting approval from the JVC Homes manager.`,
  },
];

export type NotificationSeed = {
  agency: 'marina' | 'palm' | 'jvc';
  userEmail?: string;
  leadKey?: string;
  type: 'NEW_LEAD' | 'HOT_LEAD' | 'VIEWING_BOOKED' | 'VIEWING_REMINDER' | 'VIEWING_CANCELLED' | 'HANDOVER' | 'FOLLOW_UP' | 'SYSTEM';
  title: string;
  body: string;
  hoursAgo: number;
  isRead?: boolean;
};

export const NOTIFICATION_SEEDS: NotificationSeed[] = [
  {
    agency: 'marina',
    userEmail: 'sarah@marinaandco.ae',
    leadKey: 'aisha',
    type: 'HOT_LEAD',
    title: 'Hot lead detected',
    body: 'Aisha Al Nuaimi scored 100/100. Budget matches available listings · Wants to move within 30 days.',
    hoursAgo: 3,
  },
  {
    agency: 'marina',
    userEmail: 'sarah@marinaandco.ae',
    leadKey: 'aisha',
    type: 'VIEWING_BOOKED',
    title: 'Viewing booked: Marina Heights — 2BR with full sea view',
    body: 'Aisha Al Nuaimi is viewing Marina Heights in 2 days at 10:00 AM.',
    hoursAgo: 2.4,
  },
  {
    agency: 'marina',
    userEmail: 'omar@marinaandco.ae',
    leadKey: 'tom',
    type: 'VIEWING_BOOKED',
    title: 'Viewing booked: Marina Heights — 2BR with full sea view',
    body: 'Tom Becker is viewing Marina Heights tomorrow at 2:00 PM.',
    hoursAgo: 4,
  },
  {
    agency: 'marina',
    userEmail: 'sarah@marinaandco.ae',
    leadKey: 'james',
    type: 'HANDOVER',
    title: 'Conversation handed to you',
    body: 'James Whitfield asked for the service charge statement and a human agent.',
    hoursAgo: 2,
  },
  {
    agency: 'marina',
    userEmail: 'sarah@marinaandco.ae',
    leadKey: 'ravi',
    type: 'HANDOVER',
    title: 'Conversation handed to you',
    body: 'Ravi Menon completed a viewing and asked for floor plans and service charge history.',
    hoursAgo: 2.1,
    isRead: true,
  },
  {
    agency: 'marina',
    userEmail: 'manager@marinaandco.ae',
    leadKey: 'sophie',
    type: 'NEW_LEAD',
    title: 'New website inquiry',
    body: 'Sophie Laurent submitted a website inquiry for a JLT 1BR. Unassigned.',
    hoursAgo: 9,
  },
  {
    agency: 'marina',
    userEmail: 'manager@marinaandco.ae',
    leadKey: 'daniel',
    type: 'FOLLOW_UP',
    title: 'Follow-up scheduled',
    body: 'Daniel Okafor is enrolled in the 14-day nurture sequence. Next message tomorrow at 10:00 AM.',
    hoursAgo: 26,
    isRead: true,
  },
  {
    agency: 'marina',
    userEmail: 'manager@marinaandco.ae',
    leadKey: 'vikram',
    type: 'SYSTEM',
    title: 'Support ticket: legal question about title deed',
    body: 'Vikram Shah asked about the title deed transfer process. This needs a qualified professional.',
    hoursAgo: 20,
  },
  {
    agency: 'palm',
    userEmail: 'fatima@palmgate.ae',
    leadKey: 'isabella',
    type: 'HOT_LEAD',
    title: 'Hot lead detected',
    body: 'Isabella Rossi scored 100/100. Cash buyer · Wants to move within 30 days.',
    hoursAgo: 5.2,
  },
  {
    agency: 'palm',
    userEmail: 'fatima@palmgate.ae',
    leadKey: 'isabella',
    type: 'VIEWING_BOOKED',
    title: 'Viewing booked: Palm Jumeirah — 4BR beachfront villa',
    body: 'Isabella Rossi is viewing Frond D in 2 days at 12:00 PM.',
    hoursAgo: 5,
  },
  {
    agency: 'palm',
    userEmail: 'hessa@palmgate.ae',
    leadKey: 'ahmed',
    type: 'VIEWING_BOOKED',
    title: 'Viewing booked: Palm Jumeirah — 3BR garden villa',
    body: 'Ahmed Al Balushi is viewing the garden villa in 4 days at 9:30 AM.',
    hoursAgo: 26,
    isRead: true,
  },
  {
    agency: 'palm',
    userEmail: 'manager@palmgate.ae',
    leadKey: 'yusuf',
    type: 'NEW_LEAD',
    title: 'New website inquiry',
    body: 'Yusuf Khan submitted an inquiry for the 5BR signature villa. Unassigned.',
    hoursAgo: 8,
  },
  {
    agency: 'jvc',
    userEmail: 'admin@propflow.ai',
    type: 'SYSTEM',
    title: 'Agency application pending approval',
    body: 'JVC Homes registered and is waiting for platform approval.',
    hoursAgo: 30,
  },
];

export type EmailSeed = {
  agency: 'marina' | 'palm' | 'jvc';
  leadKey: string;
  viewingRef?: string;
  toEmail: string;
  subject: string;
  body: string;
  status: 'QUEUED' | 'SENT' | 'FAILED' | 'DELIVERED' | 'OPENED';
  hoursAgo: number;
};

export const EMAIL_SEEDS: EmailSeed[] = [
  {
    agency: 'marina',
    leadKey: 'aisha',
    viewingRef: 'VW-MR001',
    toEmail: 'aisha.alnuaimi@example.com',
    subject: 'Your viewing is confirmed — Marina Heights — 2BR with full sea view',
    body: 'Hi Aisha,\n\nYour viewing of Marina Heights — 2BR with full sea view in Dubai Marina is confirmed for Thursday at 10:00 AM.\n\nReference: VW-MR001\nPrice: AED 2,450,000\n\nNeed to change it? Use the manage link in your confirmation email.\n\nBest,\nMarina & Co.',
    status: 'OPENED',
    hoursAgo: 2.3,
  },
  {
    agency: 'marina',
    leadKey: 'tom',
    viewingRef: 'VW-MR002',
    toEmail: 'tom.becker@example.com',
    subject: 'Your viewing is confirmed — Marina Heights — 2BR with full sea view',
    body: 'Hi Tom,\n\nYour viewing of Marina Heights is confirmed for tomorrow at 2:00 PM.\n\nReference: VW-MR002\nPrice: AED 2,450,000\n\nBest,\nMarina & Co.',
    status: 'DELIVERED',
    hoursAgo: 3.8,
  },
  {
    agency: 'marina',
    leadKey: 'daniel',
    toEmail: 'daniel.okafor@example.com',
    subject: 'Still interested in Downtown Dubai?',
    body: 'Hi Daniel,\n\nJust checking in on your property search. Downtown Views is still on our radar, and I would be happy to answer any questions or arrange a viewing.\n\nBest,\nMarina & Co.',
    status: 'OPENED',
    hoursAgo: 49,
  },
  {
    agency: 'marina',
    leadKey: 'grace',
    toEmail: 'grace.kim@example.com',
    subject: 'Still interested in Jumeirah Lakes Towers?',
    body: 'Hi Grace,\n\nJust checking in on your property search. We have a furnished 1BR in JLT that matches your budget.\n\nBest,\nMarina & Co.',
    status: 'OPENED',
    hoursAgo: 217,
  },
  {
    agency: 'marina',
    leadKey: 'grace',
    toEmail: 'grace.kim@example.com',
    subject: 'A few new matches for your search',
    body: 'Hi Grace,\n\nI found a few new listings that match your budget and preferred area. Would you like me to send the details?\n\nBest,\nMarina & Co.',
    status: 'DELIVERED',
    hoursAgo: 169,
  },
  {
    agency: 'palm',
    leadKey: 'isabella',
    viewingRef: 'VW-PG001',
    toEmail: 'isabella.rossi@example.com',
    subject: 'Your viewing is confirmed — Palm Jumeirah — 4BR beachfront villa',
    body: 'Hi Isabella,\n\nYour viewing of Palm Jumeirah — 4BR beachfront villa is confirmed for Thursday at 12:00 PM.\n\nReference: VW-PG001\nPrice: AED 18,500,000\n\nBest,\nPalm Gate Properties',
    status: 'DELIVERED',
    hoursAgo: 5,
  },
  {
    agency: 'palm',
    leadKey: 'nina',
    toEmail: 'nina.petrova@example.com',
    subject: 'Still interested in Palm Jumeirah?',
    body: 'Hi Nina,\n\nJust checking in on your property search. The 3BR garden villa is still on our radar, and I would be happy to answer any questions.\n\nBest,\nPalm Gate Properties',
    status: 'SENT',
    hoursAgo: 25,
  },
  {
    agency: 'marina',
    leadKey: 'james',
    toEmail: 'james.whitfield@example.com',
    subject: 'Bluewaters 3BR — service charge statement and floor plan',
    body: 'Hi James,\n\nAs promised, I have requested the latest service charge statement and floor plan from the building management. I will send them as soon as they arrive.\n\nBest,\nSarah Thompson\nMarina & Co.',
    status: 'SENT',
    hoursAgo: 1.5,
  },
  {
    agency: 'marina',
    leadKey: 'chloe',
    toEmail: 'chloe.martin@example.com',
    subject: 'A few new matches for your search',
    body: 'Hi Chloe,\n\nI found a few new listings that match your budget and preferred area. Would you like me to send the details?\n\nBest,\nMarina & Co.',
    status: 'FAILED',
    hoursAgo: 180,
  },
];

export type AuditSeed = {
  agency?: 'marina' | 'palm' | 'jvc';
  actorEmail?: string;
  action: string;
  entity: string;
  entityId?: string;
  hoursAgo: number;
  after?: Record<string, unknown>;
};

export const AUDIT_SEEDS: AuditSeed[] = [
  {
    agency: 'marina',
    actorEmail: 'admin@propflow.ai',
    action: 'agency.approved',
    entity: 'Agency',
    entityId: 'marina',
    hoursAgo: 720,
    after: { status: 'APPROVED' },
  },
  {
    agency: 'palm',
    actorEmail: 'admin@propflow.ai',
    action: 'agency.approved',
    entity: 'Agency',
    entityId: 'palm',
    hoursAgo: 600,
    after: { status: 'APPROVED' },
  },
  {
    agency: 'jvc',
    actorEmail: 'owner@jvchomes.ae',
    action: 'agency.registered',
    entity: 'Agency',
    entityId: 'jvc',
    hoursAgo: 30,
    after: { status: 'PENDING' },
  },
  {
    agency: 'marina',
    actorEmail: 'sarah@marinaandco.ae',
    action: 'viewing.booked',
    entity: 'Viewing',
    entityId: 'VW-MR001',
    hoursAgo: 2.4,
    after: { reference: 'VW-MR001', lead: 'Aisha Al Nuaimi' },
  },
  {
    agency: 'marina',
    actorEmail: 'sarah@marinaandco.ae',
    action: 'lead.handover',
    entity: 'Lead',
    entityId: 'james',
    hoursAgo: 2,
    after: { agent: 'Sarah Thompson' },
  },
  {
    agency: 'marina',
    actorEmail: 'manager@marinaandco.ae',
    action: 'follow_up.started',
    entity: 'Lead',
    entityId: 'daniel',
    hoursAgo: 72,
    after: { steps: 4 },
  },
  {
    agency: 'marina',
    actorEmail: 'omar@marinaandco.ae',
    action: 'lead.status_changed',
    entity: 'Lead',
    entityId: 'lucas',
    hoursAgo: 144,
    after: { status: 'LOST' },
  },
  {
    agency: 'marina',
    actorEmail: 'sarah@marinaandco.ae',
    action: 'property.status_changed',
    entity: 'Property',
    entityId: 'PF-MR008',
    hoursAgo: 50,
    after: { status: 'RESERVED' },
  },
  {
    agency: 'palm',
    actorEmail: 'fatima@palmgate.ae',
    action: 'viewing.booked',
    entity: 'Viewing',
    entityId: 'VW-PG001',
    hoursAgo: 5,
    after: { reference: 'VW-PG001' },
  },
  {
    agency: 'palm',
    actorEmail: 'hessa@palmgate.ae',
    action: 'follow_up.started',
    entity: 'Lead',
    entityId: 'nina',
    hoursAgo: 24,
    after: { steps: 4 },
  },
  {
    agency: 'marina',
    actorEmail: 'owner@marinaandco.ae',
    action: 'agency.settings_updated',
    entity: 'AgencySettings',
    hoursAgo: 300,
    after: { quietHoursEnabled: true, quietHoursStart: '21:00', quietHoursEnd: '08:00' },
  },
  {
    agency: 'marina',
    actorEmail: 'admin@propflow.ai',
    action: 'agency.plan_changed',
    entity: 'Agency',
    entityId: 'marina',
    hoursAgo: 500,
    after: { plan: 'PROFESSIONAL' },
  },
];

export type TicketSeed = {
  agency: 'marina' | 'palm' | 'jvc';
  leadKey: string;
  conversationKey?: string;
  subject: string;
  description: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';
  priority: 'LOW' | 'NORMAL' | 'HIGH';
  hoursAgo: number;
};

export const TICKET_SEEDS: TicketSeed[] = [
  {
    agency: 'marina',
    leadKey: 'vikram',
    subject: 'Legal question about title deed transfer',
    description:
      'Vikram asked whether a power of attorney is needed for the title deed transfer. This needs a qualified professional.',
    status: 'OPEN',
    priority: 'HIGH',
    hoursAgo: 20,
  },
  {
    agency: 'marina',
    leadKey: 'tom',
    conversationKey: 'tom',
    subject: 'Confirm pet policy at Marina Heights',
    description:
      'Tom asked whether Marina Heights is pet friendly. The building management needs to confirm the current policy in writing.',
    status: 'IN_PROGRESS',
    priority: 'NORMAL',
    hoursAgo: 5.2,
  },
  {
    agency: 'palm',
    leadKey: 'charlotte',
    conversationKey: 'charlotte',
    subject: 'Payment process question',
    description:
      'Charlotte asked about the deposit and payment process for her offer. Fatima is handling this directly.',
    status: 'OPEN',
    priority: 'NORMAL',
    hoursAgo: 48,
  },
];
