import { Injectable } from '@nestjs/common';
import { formatInTimeZone } from 'date-fns-tz';
import {
  formatAed,
  formatDate,
  formatTime,
  type Financing,
  type LeadIntent,
  type PropertyType,
  type Timeline,
} from '@propflow/shared';
import type {
  AiProvider,
  AiProviderInput,
  AiState,
  AiTurn,
  ChatCard,
  ListingCard,
  ToolRunner,
  ViewingCard,
} from './ai.types';

const YES = /^(yes|yeah|yep|sure|ok|okay|please do|go ahead|correct|that's right|sounds good)\b/i;
const NO = /^(no|nope|not now|no thanks|don't|do not|not really)\b/i;

@Injectable()
export class MockAiProvider implements AiProvider {
  name = 'mock-propflow-v1';

  async run(input: AiProviderInput): Promise<AiTurn> {
    const { agency, state: incoming, message, tools, propertyContext, communities } = input;
    const state: AiState = { ...incoming, messageCount: (incoming.messageCount ?? 0) + 1 };
    const context = {
      agencyId: agency.id,
      leadId: input.lead.id,
      conversationId: input.conversationId,
    };

    if (!message || !message.trim()) {
      return this.greeting(input);
    }

    const text = message.trim();
    const lower = text.toLowerCase();

    // ── Lightweight conversational meta-replies ──────────────────────────────
    if (/^(ask (a|another) question|i have a question|one more question)\b/i.test(lower)) {
      return {
        replies: [
          `Of course — what would you like to know? I can cover service charges, the buying or renting process, this agency's listings, or viewings.`,
        ],
        quickReplies: ['Service charges', 'Buying process', 'Book a viewing'],
        state: { ...state, awaiting: 'next' },
      };
    }
    if (
      /^(thanks|thank you|great|perfect|lovely|awesome|got it|noted|makes sense)\b/i.test(lower) &&
      text.length <= 32
    ) {
      return {
        replies: [
          'You’re welcome. Would you like me to book a viewing, show matching listings, or answer anything else?',
        ],
        quickReplies: ['Book a viewing', 'See matching listings', 'Talk to an agent'],
        state,
      };
    }

    // ── Opt out ──────────────────────────────────────────────────────────────
    if (isOptOut(lower)) {
      await tools.call('opt_out_lead', { reason: text }, context);
      state.stage = 'OPTED_OUT';
      return {
        replies: [
          "You're opted out. I've stopped all follow-up messages and will not contact you again. If you change your mind, you can reply here and a team member will help.",
        ],
        state,
        optOut: true,
        mode: 'CLOSED',
      };
    }

    // ── Human handover ───────────────────────────────────────────────────────
    if (isHandover(lower)) {
      const result = await tools.call(
        'handover_to_agent',
        {
          reason: text,
          summary: `Lead asked for a human: "${text}". Intent: ${state.intent ?? input.lead.intent}. Budget: ${
            state.budgetMaxAed ? formatAed(Math.round(state.budgetMaxAed * 100)) : 'not captured'
          }. Areas: ${(state.areas ?? []).join(', ') || 'not captured'}.`,
        },
        context,
      );
      state.stage = 'HANDOVER';
      const agentName = result.ok ? String(result.data.agentName ?? 'an agent') : 'an agent';
      return {
        replies: [
          `I've passed this to ${agentName}, who will join this conversation shortly. You can keep typing here — they'll see the full history.`,
        ],
        quickReplies: ['Thanks', 'Ask another question'],
        state,
        handover: true,
        mode: 'HUMAN',
      };
    }

    // ── Safety boundaries ────────────────────────────────────────────────────
    if (isNegotiation(lower)) {
      state.stage = state.stage === 'BOOKED' ? 'BOOKED' : 'QUALIFY';
      return {
        replies: [
          "I can't negotiate the price, promise a discount, or confirm terms — only a human agent can do that. I can connect you with the listing agent or share other available options.",
        ],
        quickReplies: ['Talk to an agent', 'See other listings'],
        state,
      };
    }

    if (isLegalAdvice(lower)) {
      await tools.call(
        'create_support_ticket',
        {
          subject: 'Legal, tax or mortgage advice requested',
          description: `The lead asked: "${text}". This needs a qualified professional.`,
        },
        context,
      );
      return {
        replies: [
          "I can share general information, but I can't give legal, tax, or mortgage advice. I've asked a qualified team member to follow up with you.",
        ],
        quickReplies: ['Book a viewing', 'Ask another question'],
        state,
      };
    }

    if (isPayment(lower)) {
      const result = await tools.call(
        'handover_to_agent',
        { reason: 'Lead asked about payments or deposits', summary: text },
        context,
      );
      state.stage = 'HANDOVER';
      const agentName = result.ok ? String(result.data.agentName ?? 'an agent') : 'an agent';
      return {
        replies: [
          `I can't collect payments, deposits, or confirm a deal. ${agentName} will help you with the next steps and the correct process.`,
        ],
        state,
        handover: true,
        mode: 'HUMAN',
      };
    }

    // ── Parse what the lead just told us ─────────────────────────────────────
    const parsed = this.parseDetails(text, state, communities);
    const details: Record<string, unknown> = {};
    if (parsed.intent) {
      state.intent = parsed.intent;
      details.intent = parsed.intent;
    }
    if (parsed.budgetMaxAed !== undefined) {
      state.budgetMaxAed = parsed.budgetMaxAed;
      state.budgetSkipped = false;
      details.budgetMaxAed = parsed.budgetMaxAed;
    }
    if (parsed.areas && parsed.areas.length > 0) {
      state.areas = parsed.areas;
      state.areaSkipped = false;
      details.areas = parsed.areas;
    }
    if (parsed.areaSkipped) {
      state.areaSkipped = true;
      state.areas = [];
    }
    if (parsed.budgetSkipped) {
      state.budgetSkipped = true;
    }
    if (parsed.propertyType) {
      state.propertyType = parsed.propertyType;
      details.propertyType = parsed.propertyType;
    }
    if (parsed.bedrooms !== undefined) {
      state.bedrooms = parsed.bedrooms;
      details.bedrooms = parsed.bedrooms;
    }
    if (parsed.timeline) {
      state.timeline = parsed.timeline;
      details.timeline = parsed.timeline;
    }
    if (parsed.financing) {
      state.financing = parsed.financing;
      details.financing = parsed.financing;
    }
    if (parsed.firstName) {
      state.firstName = parsed.firstName;
      details.firstName = parsed.firstName;
    }
    if (parsed.email) {
      state.email = parsed.email;
      details.email = parsed.email;
    }
    if (parsed.phone) {
      state.phone = parsed.phone;
      details.phone = parsed.phone;
    }
    if (parsed.consentEmail !== undefined) {
      state.consentEmail = parsed.consentEmail;
      state.consentAsked = true;
      details.consentEmail = parsed.consentEmail;
    }
    if (parsed.vagueIntent) state.vagueIntent = true;

    if (Object.keys(details).length > 0) {
      await tools.call('save_lead_details', details, context);
    }

    const propertyId = state.pendingPropertyId ?? propertyContext?.id;

    const answersPendingSlot =
      (state.awaiting === 'intent' && parsed.intent !== undefined) ||
      (state.awaiting === 'areas' && ((parsed.areas?.length ?? 0) > 0 || parsed.areaSkipped)) ||
      (state.awaiting === 'budget' && (parsed.budgetMaxAed !== undefined || parsed.budgetSkipped)) ||
      (state.awaiting === 'propertyType' && parsed.propertyType !== undefined) ||
      (state.awaiting === 'bedrooms' && parsed.bedrooms !== undefined) ||
      (state.awaiting === 'timeline' && parsed.timeline !== undefined) ||
      (state.awaiting === 'financing' && parsed.financing !== undefined) ||
      (state.awaiting === 'firstName' && parsed.firstName !== undefined) ||
      (state.awaiting === 'consent' && parsed.consentEmail !== undefined) ||
      (state.awaiting === 'contact' && (parsed.email !== undefined || parsed.phone !== undefined));

    // ── Slot selection ───────────────────────────────────────────────────────
    if (state.stage === 'OFFER_VIEWING' && state.offeredSlots && state.offeredSlots.length > 0) {
      const selected = selectSlot(text, state.offeredSlots, agency.timezone);
      if (selected) {
        if (!propertyId) {
          return this.ask(input, state, 'Which property would you like to view?');
        }
        const result = await tools.call(
          'book_viewing',
          {
            propertyId,
            startsAt: selected.startsAt,
            agentId: selected.agentId,
          },
          context,
        );
        if (result.ok) {
          const data = result.data as {
            viewing: {
              id: string;
              reference: string;
              propertyTitle: string;
              startsAt: string;
              agentName: string;
              manageUrl: string;
              confirmation: string;
            };
          };
          const viewing = data.viewing;
          state.stage = 'BOOKED';
          state.viewingId = viewing.id;
          state.manageUrl = viewing.manageUrl;
          state.offeredSlots = [];
          await tools.call('calculate_lead_score', { viewingRequested: true }, context);
          const card: ViewingCard = {
            type: 'viewing',
            id: viewing.id,
            reference: viewing.reference,
            propertyTitle: viewing.propertyTitle,
            startsAt: viewing.startsAt,
            agentName: viewing.agentName,
            manageUrl: viewing.manageUrl,
          };
          return {
            replies: [
              `You're booked — ${viewing.propertyTitle} on ${viewing.confirmation}. Your reference is ${viewing.reference}. I've emailed the confirmation, and ${viewing.agentName} will meet you there.`,
            ],
            quickReplies: ['Reschedule', 'Cancel viewing', 'Ask a question'],
            cards: [card],
            state,
          };
        }
        state.offeredSlots = [];
        return {
          replies: [
            "That slot was just taken. I'm sorry about that — let me find the next available times.",
          ],
          quickReplies: ['Show other times', 'Talk to an agent'],
          state,
        };
      }
    }

    // ── Resume a viewing once contact details arrive ────────────────────────
    const contactCaptured = Boolean(parsed.email || parsed.phone);
    if (state.pendingViewing && contactCaptured) {
      state.pendingViewing = false;
      state.awaiting = undefined;
      const targetPropertyId = state.pendingPropertyId ?? propertyContext?.id;
      if (targetPropertyId) {
        const result = await tools.call(
          'get_available_slots',
          { propertyId: targetPropertyId, days: 10 },
          context,
        );
        if (result.ok) {
          const data = result.data as {
            slots: Array<{ startsAt: string; endsAt: string; agentId: string; agentName: string }>;
            agentName: string;
          };
          if (data.slots.length > 0) {
            state.stage = 'OFFER_VIEWING';
            state.offeredSlots = data.slots;
            return {
              replies: [
                `Thanks — I've saved ${parsed.email ?? parsed.phone}. Here are the next available viewing times with ${data.agentName}. Which works best?`,
              ],
              quickReplies: data.slots.map((slot) => slotLabel(slot.startsAt, agency.timezone)),
              state,
            };
          }
        }
      }
      return {
        replies: [
          "Thanks — I've saved your details. I couldn't find an open slot in the next few days, so I've asked an agent to contact you with options.",
        ],
        quickReplies: ['Talk to an agent', 'See other listings'],
        state: { ...state, awaiting: 'next' },
      };
    }

    // ── Manage an existing booking ───────────────────────────────────────────
    if (state.stage === 'BOOKED' && (isCancel(lower) || isReschedule(lower))) {
      const action = isCancel(lower) ? 'CANCEL' : 'RESCHEDULE';
      if (action === 'CANCEL') {
        const result = await tools.call(
          'reschedule_or_cancel_viewing',
          { action, viewingId: state.viewingId },
          context,
        );
        if (result.ok) {
          state.stage = 'QUALIFY';
          state.viewingId = undefined;
          return {
            replies: [
              'Your viewing has been cancelled. Would you like to look at other properties or keep your search open?',
            ],
            quickReplies: ['See other listings', 'Talk to an agent'],
            state,
          };
        }
      } else {
        const result = await tools.call('get_available_slots', { propertyId, days: 10 }, context);
        if (result.ok) {
          const data = result.data as {
            slots: Array<{ startsAt: string; endsAt: string; agentId: string; agentName: string }>;
            agentName: string;
          };
          if (data.slots.length > 0) {
            state.stage = 'OFFER_VIEWING';
            state.offeredSlots = data.slots;
            return {
              replies: [`No problem. Here are the next available times with ${data.agentName}.`],
              quickReplies: data.slots.map((slot) => slotLabel(slot.startsAt, agency.timezone)),
              state,
            };
          }
        }
      }
    }

    // ── Property availability / details ──────────────────────────────────────
    if (
      propertyId &&
      !isFaq(lower) &&
      (isAvailabilityQuestion(lower) ||
        isPriceQuestion(lower) ||
        lower.includes('tell me more') ||
        lower.includes('details') ||
        lower.includes('check availability'))
    ) {
      const result = await tools.call('get_listing_details', { propertyId }, context);
      if (result.ok) {
        const data = result.data as {
          title: string;
          community: string;
          price: string;
          bedrooms: number;
          bathrooms: number;
          sizeSqft: number;
          status: string;
          available: boolean;
        };
        const available = data.available;
        const reply = available
          ? `Yes — ${data.title} in ${data.community} is currently available at ${data.price}. It has ${data.bedrooms} bedrooms, ${data.bathrooms} bathrooms and ${data.sizeSqft.toLocaleString()} sq ft. Would you like to book a viewing?`
          : `${data.title} is currently marked ${data.status.toLowerCase()}, so I can't confirm it's available. I can show you similar available homes.`;
        if (!available) {
          const search = await tools.call('search_listings', {}, context);
          const cards = search.ok ? listingCards(search.data as unknown as SearchResult) : [];
          state.stage = 'MATCH';
          if (cards.length > 0) {
            state.pendingPropertyId = cards[0].id;
            state.lastListingIds = cards.map((card) => card.id);
          }
          return {
            replies: [reply, cards.length > 0 ? 'Here are a few similar homes that are available now.' : ''],
            quickReplies: cards.length > 0 ? ['Book a viewing', 'Talk to an agent'] : ['Talk to an agent'],
            cards,
            state,
          };
        }
        const next = this.nextQuestion(state, communities);
        return {
          replies: [reply, next.text].filter(Boolean),
          quickReplies: ['Book a viewing', 'See similar listings', ...(next.quickReplies ?? []).slice(0, 2)],
          state: { ...state, stage: 'QUALIFY', awaiting: 'next' },
        };
      }
    }

    // ── Viewing request ──────────────────────────────────────────────────────
    if (isViewingRequest(lower)) {
      let targetPropertyId = propertyId;
      if (!targetPropertyId) {
        const search = await tools.call('search_listings', {}, context);
        const cards = search.ok ? listingCards(search.data as unknown as SearchResult) : [];
        if (cards.length > 0) {
          targetPropertyId = cards[0].id;
          state.pendingPropertyId = cards[0].id;
          state.lastListingIds = cards.map((card) => card.id);
          state.stage = 'MATCH';
          return {
            replies: [
              'Here are the closest matches I found. Which one would you like to view?',
            ],
            quickReplies: ['First one', 'Second one', 'Third one'].slice(0, cards.length),
            cards,
            state,
          };
        }
        return this.ask(
          input,
          state,
          "I'll need a little more detail to find the right property. Which area and budget should I search?",
        );
      }

      const hasContact = Boolean(state.email || state.phone || input.lead.email || input.lead.phone);
      if (!hasContact) {
        state.awaiting = 'contact';
        state.pendingViewing = true;
        return {
          replies: [
            "I can book that. What's the best email or phone number for the viewing confirmation?",
          ],
          quickReplies: [],
          state,
        };
      }

      const result = await tools.call(
        'get_available_slots',
        { propertyId: targetPropertyId, days: 10 },
        context,
      );
      if (result.ok) {
        const data = result.data as {
          slots: Array<{ startsAt: string; endsAt: string; agentId: string; agentName: string }>;
          agentName: string;
        };
        if (data.slots.length > 0) {
          state.stage = 'OFFER_VIEWING';
          state.pendingPropertyId = targetPropertyId;
          state.offeredSlots = data.slots;
          return {
            replies: [
              `Great — here are the next available viewing times with ${data.agentName}. Which works best for you?`,
            ],
            quickReplies: data.slots.map((slot) => slotLabel(slot.startsAt, agency.timezone)),
            state,
          };
        }
      }
      return {
        replies: [
          "I couldn't find an open slot in the next few days. I can ask an agent to contact you with options.",
        ],
        quickReplies: ['Talk to an agent', 'See other listings'],
        state: { ...state, awaiting: 'next' },
      };
    }

    // ── FAQ / knowledge questions ────────────────────────────────────────────
    if (isFaq(lower) && !answersPendingSlot) {
      const result = await tools.call('search_knowledge', { query: text }, context);
      if (result.ok) {
        const data = result.data as {
          results: Array<{ content: string; title: string }>;
        };
        if (data.results.length > 0) {
          const answer = data.results
            .slice(0, 2)
            .map((item) => item.content.trim())
            .join('\n\n');
          const nudge = state.pendingViewing
            ? '\n\nWhen you’re ready, share an email or phone number and I’ll hold a viewing slot for you.'
            : '';
          return {
            replies: [
              `${answer}\n\nThis is general information — an agent can confirm anything specific to your situation.${nudge}`,
            ],
            quickReplies: state.pendingViewing
              ? ['Book a viewing', 'Ask another question']
              : ['Book a viewing', 'Ask another question'],
            state: { ...state, stage: 'FAQ' },
          };
        }
      }
      await tools.call(
        'create_support_ticket',
        {
          subject: text.slice(0, 120),
          description: `The lead asked: "${text}". No approved knowledge answer was found.`,
        },
        context,
      );
      return {
        replies: [
          "I don't have an approved answer for that yet, so I've asked a team member to follow up. Is there anything else I can help with?",
        ],
        quickReplies: ['Book a viewing', 'See listings'],
        state: { ...state, stage: 'FAQ' },
      };
    }

    // ── Search and match ─────────────────────────────────────────────────────
    const wantsSearch =
      /show me|what can i get|find|looking for|options|listings|properties|search|similar|alternative|more homes|other homes|matching/i.test(
        lower,
      );
    const newSearch =
      parsed.propertyType !== undefined ||
      parsed.bedrooms !== undefined ||
      parsed.budgetMaxAed !== undefined ||
      (parsed.areas?.length ?? 0) > 0 ||
      wantsSearch;
    const hasSearchCriteria =
      state.intent !== undefined &&
      (state.budgetMaxAed !== undefined || state.areaSkipped || wantsSearch);

    if (hasSearchCriteria && (state.stage !== 'MATCH' || newSearch)) {
      const result = await tools.call(
        'search_listings',
        {
          intent: state.intent,
          budgetMaxAed: state.budgetMaxAed,
          areas: state.areas,
          propertyType: state.propertyType,
          bedrooms: state.bedrooms,
        },
        context,
      );
      if (result.ok) {
        const data = result.data as unknown as SearchResult;
        const cards = listingCards(data);
        if (cards.length > 0) {
          state.stage = 'MATCH';
          state.pendingPropertyId = cards[0].id;
          state.lastListingIds = cards.map((card) => card.id);
          state.pendingViewing = false;
          await tools.call('calculate_lead_score', { viewingRequested: false }, context);
          const next = this.nextQuestion(state, communities);
          return {
            replies: [
              `I found ${cards.length} propert${cards.length === 1 ? 'y that fits' : 'ies that fit'} your search.`,
              next.text,
            ].filter(Boolean),
            quickReplies: ['Book a viewing', ...(next.quickReplies ?? []).slice(0, 3)],
            cards,
            state: { ...state, awaiting: 'next' },
          };
        }
        const next = this.nextQuestion(state, communities);
        return {
          replies: [
            "I couldn't find an exact match yet. Let's widen the search a little.",
            next.text,
          ].filter(Boolean),
          quickReplies: next.quickReplies,
          state: { ...state, awaiting: next.awaiting },
        };
      }
    }

    // ── Completed qualification → offer slots ────────────────────────────────
    const qualificationComplete =
      state.intent !== undefined &&
      (state.budgetMaxAed !== undefined || state.areaSkipped) &&
      state.timeline !== undefined &&
      state.financing !== undefined &&
      Boolean(state.firstName) &&
      Boolean(state.email || state.phone) &&
      state.consentEmail !== undefined;

    if (
      qualificationComplete &&
      state.stage !== 'BOOKED' &&
      state.stage !== 'OFFER_VIEWING' &&
      state.consentEmail === true
    ) {
      const scoreResult = await tools.call('calculate_lead_score', { viewingRequested: false }, context);
      let targetPropertyId = propertyId;
      if (!targetPropertyId) {
        const search = await tools.call('search_listings', {}, context);
        const cards = search.ok ? listingCards(search.data as unknown as SearchResult) : [];
        if (cards.length > 0) {
          targetPropertyId = cards[0].id;
          state.pendingPropertyId = cards[0].id;
          state.lastListingIds = cards.map((card) => card.id);
        }
      }
      if (targetPropertyId) {
        const result = await tools.call(
          'get_available_slots',
          { propertyId: targetPropertyId, days: 10 },
          context,
        );
        if (result.ok) {
          const data = result.data as {
            slots: Array<{ startsAt: string; endsAt: string; agentId: string; agentName: string }>;
            agentName: string;
          };
          if (data.slots.length > 0) {
            state.stage = 'OFFER_VIEWING';
            state.offeredSlots = data.slots;
            const score = scoreResult.ok ? (scoreResult.data as { score: number; temperature: string }) : null;
            const scoreLine = score
              ? `You're a ${score.temperature.toLowerCase()} match (${score.score}/100). `
              : '';
            return {
              replies: [
                `${scoreLine}Thank you, ${state.firstName}. Here are the next available viewing times with ${data.agentName}. Which works best?`,
              ],
              quickReplies: data.slots.map((slot) => slotLabel(slot.startsAt, agency.timezone)),
              state,
            };
          }
        }
      }
    }

    // ── Still waiting on contact details for a viewing ──────────────────────
    if (state.pendingViewing && !contactCaptured) {
      return {
        replies: [
          "I just need an email or phone number to hold the viewing slot. What's best for you?",
        ],
        quickReplies: [],
        state: { ...state, awaiting: 'contact' },
      };
    }

    // ── Ask the next qualification question ──────────────────────────────────
    const next = this.nextQuestion(state, communities);
    if (next.text) {
      return {
        replies: [next.text],
        quickReplies: next.quickReplies,
        state: { ...state, awaiting: next.awaiting },
      };
    }

    return {
      replies: [
        "I can help with listings, viewings, or connect you with an agent. What would you like to do next?",
      ],
      quickReplies: ['See matching listings', 'Book a viewing', 'Talk to an agent'],
      state,
    };
  }

  private greeting(input: AiProviderInput): AiTurn {
    const { agency, propertyContext, state } = input;
    const agencyLabel = agency.name.replace(/[.!?]+$/, '');
    const nextState: AiState = {
      ...state,
      stage: 'GREETING',
      pendingPropertyId: propertyContext?.id ?? state.pendingPropertyId,
    };
    if (propertyContext) {
      const intent: LeadIntent = propertyContext.purpose === 'RENT' ? 'RENT' : 'BUY';
      nextState.intent = nextState.intent ?? intent;
      return {
        replies: [
          `Hi! I'm the AI assistant for ${agencyLabel}. I can help with ${propertyContext.title} in ${propertyContext.community} (${propertyContext.price}). Would you like to check availability, book a viewing, or ask a question?`,
        ],
        quickReplies: ['Check availability', 'Book a viewing', 'Ask a question'],
        state: nextState,
      };
    }
    return {
      replies: [
        `Hi! I'm the AI assistant for ${agencyLabel}. I can help you find a property, answer questions, or book a viewing. Are you looking to buy or rent?`,
      ],
      quickReplies: ['Buy', 'Rent', 'Invest'],
      state: nextState,
    };
  }

  private ask(input: AiProviderInput, state: AiState, text: string): AiTurn {
    return {
      replies: [text],
      quickReplies: [],
      state: { ...state, awaiting: 'next' },
    };
  }

  private nextQuestion(
    state: AiState,
    communities: string[],
  ): { text: string; quickReplies: string[]; awaiting?: string } {
    if (!state.intent) {
      return {
        text: 'Are you looking to buy or rent?',
        quickReplies: ['Buy', 'Rent', 'Invest'],
        awaiting: 'intent',
      };
    }
    if ((!state.areas || state.areas.length === 0) && !state.areaSkipped) {
      const suggestions = communities.slice(0, 4);
      return {
        text: 'Which area or community are you interested in?',
        quickReplies: [...suggestions, 'Anywhere in Dubai'],
        awaiting: 'areas',
      };
    }
    if (state.budgetMaxAed === undefined && !state.budgetSkipped) {
      return {
        text: 'What budget range should I work with?',
        quickReplies: ['AED 1.5M', 'AED 2.5M', 'AED 4M', 'Not sure'],
        awaiting: 'budget',
      };
    }
    if (!state.propertyType) {
      return {
        text: 'What type of property are you looking for?',
        quickReplies: ['Apartment', 'Villa', 'Townhouse', 'Studio'],
        awaiting: 'propertyType',
      };
    }
    if (state.bedrooms === undefined) {
      return {
        text: 'How many bedrooms do you need?',
        quickReplies: ['Studio', '1', '2', '3', '4+'],
        awaiting: 'bedrooms',
      };
    }
    if (!state.timeline) {
      return {
        text: 'When are you planning to move?',
        quickReplies: ['Within 30 days', '1–3 months', '3–6 months', 'Just exploring'],
        awaiting: 'timeline',
      };
    }
    if (!state.financing) {
      return {
        text: 'How will the purchase be funded?',
        quickReplies: ['Cash', 'Mortgage approved', 'Need mortgage', 'Not sure'],
        awaiting: 'financing',
      };
    }
    if (!state.firstName) {
      return {
        text: 'May I have your name?',
        quickReplies: [],
        awaiting: 'firstName',
      };
    }
    if (!state.email && !state.phone) {
      return {
        text: "What's the best email or phone number for the viewing confirmation?",
        quickReplies: [],
        awaiting: 'contact',
      };
    }
    if (state.consentEmail === undefined && !state.consentAsked) {
      return {
        text: 'Is it okay if we email you about your search and follow up if you go quiet? You can opt out at any time.',
        quickReplies: ['Yes', 'No'],
        awaiting: 'consent',
      };
    }
    return {
      text: 'Would you like me to book a viewing, show more listings, or answer anything else?',
      quickReplies: ['Book a viewing', 'See matching listings', 'Ask a question'],
      awaiting: 'next',
    };
  }

  private parseDetails(text: string, state: AiState, communities: string[]) {
    const lower = text.toLowerCase();
    const awaiting = state.awaiting;
    const intent = parseIntent(lower);
    const budget = parseBudget(lower, awaiting === 'budget');
    const areas = matchCommunities(lower, communities);
    const propertyType = parsePropertyType(lower);
    const bedrooms = parseBedrooms(lower);
    const timeline = parseTimeline(lower);
    const financing = parseFinancing(lower);
    const email = extractEmail(text);
    const phone = extractPhone(text);
    const consent = awaiting === 'consent' ? (YES.test(lower) ? true : NO.test(lower) ? false : undefined) : undefined;
    const name = extractName(text, awaiting === 'firstName');

    return {
      intent,
      budgetMaxAed: budget,
      areas,
      areaSkipped: /anywhere|whole of dubai|all of dubai|flexible on area|no preference/i.test(lower),
      budgetSkipped: /not sure|no idea|open budget|flexible|whatever/i.test(lower) && awaiting === 'budget',
      propertyType,
      bedrooms,
      timeline,
      financing,
      firstName: name,
      email,
      phone,
      consentEmail: consent,
      vagueIntent: /just looking|just browsing|just exploring|not sure yet|maybe/i.test(lower),
    };
  }
}

// ── Search result helpers ────────────────────────────────────────────────────

interface SearchResult {
  matches: Array<{
    id: string;
    reference: string;
    title: string;
    community: string;
    price: string;
    priceMinor: string;
    bedrooms: number;
    bathrooms: number;
    sizeSqft: number;
    image: string | null;
    status: string;
    purpose: string;
  }>;
  total: number;
  relaxed: boolean;
}

function listingCards(data: SearchResult): ListingCard[] {
  if (!data?.matches) return [];
  return data.matches.map((property) => ({
    type: 'listing',
    id: property.id,
    reference: property.reference,
    title: property.title,
    community: property.community,
    price: property.price,
    priceMinor: property.priceMinor,
    bedrooms: property.bedrooms,
    bathrooms: property.bathrooms,
    sizeSqft: property.sizeSqft,
    image: property.image ?? undefined,
    status: property.status,
    purpose: property.purpose,
  }));
}

// ── Parsing helpers ──────────────────────────────────────────────────────────

function parseIntent(text: string): LeadIntent | undefined {
  if (/\b(invest|investment|rental yield)\b/.test(text)) return 'INVEST';
  if (/\b(rent|renting|tenant|lease)\b/.test(text)) return 'RENT';
  if (/\b(buy|buying|purchase|purchasing|own)\b/.test(text)) return 'BUY';
  return undefined;
}

function parseBudget(text: string, awaitingBudget: boolean): number | undefined {
  const cleaned = text.replace(/,/g, '').replace(/\s+/g, ' ');
  const million = cleaned.match(/(\d+(?:\.\d+)?)\s*(?:m|million|mil)\b/);
  if (million) return Math.round(Number(million[1]) * 1_000_000);
  const thousand = cleaned.match(/(\d+(?:\.\d+)?)\s*(?:k|thousand)\b/);
  if (thousand) return Math.round(Number(thousand[1]) * 1_000);
  const currency = cleaned.match(/(?:aed|dhs?|dirhams?)\s*(\d{4,9})/);
  if (currency) return Number(currency[1]);
  const plain = cleaned.match(/\b(\d{5,9})\b/);
  if (plain) return Number(plain[1]);
  if (awaitingBudget) {
    const small = cleaned.match(/\b(\d+(?:\.\d+)?)\b/);
    if (small) {
      const value = Number(small[1]);
      if (Number.isFinite(value) && value > 0) return value < 100 ? Math.round(value * 1_000_000) : value;
    }
  }
  return undefined;
}

function parseBedrooms(text: string): number | undefined {
  if (/\bstudio\b/.test(text)) return 0;
  const match = text.match(/\b(\d+)\s*(?:bed|beds|br|bedroom|bedrooms|bhk)\b/);
  if (match) return Number(match[1]);
  const plus = text.match(/\b(\d+)\+/);
  if (plus) return Number(plus[1]);
  return undefined;
}

function parseTimeline(text: string): Timeline | undefined {
  if (/\b(asap|immediately|urgent|this month|within 30 days|within a month|next 30 days|right away)\b/.test(text)) {
    return 'IMMEDIATE';
  }
  if (/\b(1-3|1 to 3|couple of months|two months|2 months|three months|3 months|next month)\b/.test(text)) {
    return 'ONE_TO_THREE_MONTHS';
  }
  if (/\b(3-6|3 to 6|four months|4 months|five months|5 months|six months|6 months)\b/.test(text)) {
    return 'THREE_TO_SIX_MONTHS';
  }
  if (/\b(6\+|six plus|next year|end of next year|long term)\b/.test(text)) {
    return 'SIX_PLUS_MONTHS';
  }
  if (/\b(just looking|just browsing|just exploring|not sure yet|no timeline|when i find)\b/.test(text)) {
    return 'UNKNOWN';
  }
  return undefined;
}

function parseFinancing(text: string): Financing | undefined {
  if (/\b(cash|cash buyer|paying cash)\b/.test(text)) return 'CASH';
  if (/\b(pre[- ]?approved|preapproval)\b/.test(text)) return 'MORTGAGE_PRE_APPROVED';
  if (/\b(mortgage approved|loan approved|approved mortgage|finance approved)\b/.test(text)) {
    return 'MORTGAGE_APPROVED';
  }
  if (/\b(need a mortgage|need mortgage|mortgage|loan|finance)\b/.test(text)) return 'NEEDS_MORTGAGE';
  if (/\b(not sure|undecided|maybe)\b/.test(text)) return 'UNDECIDED';
  return undefined;
}

function parsePropertyType(text: string): PropertyType | undefined {
  if (/\bapartment|flat\b/.test(text)) return 'APARTMENT';
  if (/\bvilla\b/.test(text)) return 'VILLA';
  if (/\btownhouse|town house\b/.test(text)) return 'TOWNHOUSE';
  if (/\bpenthouse\b/.test(text)) return 'PENTHOUSE';
  if (/\bstudio\b/.test(text)) return 'STUDIO';
  if (/\boffice\b/.test(text)) return 'OFFICE';
  if (/\bplot|land\b/.test(text)) return 'LAND';
  return undefined;
}

function matchCommunities(text: string, communities: string[]): string[] {
  const lower = text.toLowerCase();
  const matches = new Set<string>();
  for (const community of communities) {
    if (lower.includes(community.toLowerCase())) matches.add(community);
  }
  const aliases: Record<string, string> = {
    jvc: 'Jumeirah Village Circle',
    marina: 'Dubai Marina',
    downtown: 'Downtown Dubai',
    palm: 'Palm Jumeirah',
    'business bay': 'Business Bay',
    'arabian ranches': 'Arabian Ranches',
    'dubai hills': 'Dubai Hills Estate',
    jlt: 'Jumeirah Lakes Towers',
    'bluewaters': 'Bluewaters Island',
  };
  for (const [alias, target] of Object.entries(aliases)) {
    if (lower.includes(alias) && communities.some((community) => community.toLowerCase() === target.toLowerCase())) {
      matches.add(communities.find((community) => community.toLowerCase() === target.toLowerCase())!);
    }
  }
  return [...matches];
}

function extractEmail(text: string): string | undefined {
  const match = text.match(/[^\s@]+@[^\s@]+\.[^\s@]+/);
  return match?.[0]?.toLowerCase();
}

function extractPhone(text: string): string | undefined {
  const match = text.match(/(?:\+?971|0)?5\d[\s-]?\d{3}[\s-]?\d{4}/);
  if (match) return match[0].replace(/[\s-]/g, '');
  return undefined;
}

function extractName(text: string, awaitingName: boolean): string | undefined {
  const patterns = [
    /(?:my name is|i am|i'm|this is|name is)\s+([A-Za-z][A-Za-z' -]{1,40})/i,
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match?.[1]) {
      const cleaned = match[1].trim().replace(/[.,!?]+$/, '');
      if (!/looking|interested|buying|renting|trying|here|from|just/i.test(cleaned)) {
        return titleCaseName(cleaned);
      }
    }
  }
  if (awaitingName) {
    const cleaned = text.trim().replace(/[.,!?]+$/, '');
    if (
      cleaned.length >= 2 &&
      cleaned.length <= 50 &&
      /^[A-Za-z][A-Za-z' -]+$/.test(cleaned) &&
      !/@|\d/.test(cleaned) &&
      !/^(yes|no|maybe|sure|okay|ok|buy|rent|invest|apartment|villa|studio|cash|mortgage)$/i.test(cleaned)
    ) {
      return titleCaseName(cleaned);
    }
  }
  return undefined;
}

function titleCaseName(value: string): string {
  return value
    .split(/\s+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}

// ── Intent helpers ───────────────────────────────────────────────────────────

function isOptOut(text: string): boolean {
  return /\b(stop|unsubscribe|opt out|remove me|do not contact|don't contact|no more messages|leave me alone)\b/.test(
    text,
  );
}

function isHandover(text: string): boolean {
  return /\b(agent|human|person|someone|call me|phone me|speak to|talk to|representative|advisor|manager)\b/.test(
    text,
  ) && !/\b(no|don't|do not)\b/.test(text);
}

function isNegotiation(text: string): boolean {
  return /\b(negotiab|discount|lower price|best price|reduce|bargain|offer less|cheaper)\b/.test(text);
}

function isLegalAdvice(text: string): boolean {
  return /\b(legal advice|lawyer|solicitor|tax advice|tax|mortgage advice|financial advice|title deed transfer|conveyanc)\b/.test(
    text,
  );
}

function isPayment(text: string): boolean {
  return /\b(pay|payment|deposit|transfer|bank details|booking fee|reservation fee|down payment)\b/.test(text);
}

function isViewingRequest(text: string): boolean {
  return /\b(viewing|view|visit|see it|see the|tour|appointment|book|schedule|available time|time slot)\b/.test(
    text,
  );
}

function isAvailabilityQuestion(text: string): boolean {
  return /\b(available|availability|still there|still on the market|sold|rented|reserved|status)\b/.test(text);
}

function isPriceQuestion(text: string): boolean {
  return /\b(price|pricing|cost|how much|aed|listing price|asking price)\b/.test(text);
}

function isFaq(text: string): boolean {
  return /\b(documents?|process|permits?|dld|commission|fees?|area guide|schools?|metro|service charges?|buying process|renting process|golden visa|title deeds?|handover|snag|mortgages?|deposits?|cheques?|ejari|dewa)\b/.test(
    text,
  );
}

function isCancel(text: string): boolean {
  return /\b(cancel|cancel my|don't want|do not want)\b/.test(text);
}

function isReschedule(text: string): boolean {
  return /\b(reschedule|change my viewing|move my viewing|change the time|another time|different time)\b/.test(text);
}

// ── Slot helpers ─────────────────────────────────────────────────────────────

function slotLabel(iso: string, timeZone: string): string {
  return `${formatDate(iso, { weekday: 'short', day: 'numeric', month: 'short' }, timeZone)} · ${formatTime(
    iso,
    timeZone,
  )}`;
}

function selectSlot(
  text: string,
  slots: Array<{ startsAt: string; endsAt: string; agentId: string; agentName: string }>,
  timeZone: string,
): (typeof slots)[number] | undefined {
  const lower = text.toLowerCase();
  if (/\b(first|1st)\b/.test(lower)) return slots[0];
  if (/\b(second|2nd)\b/.test(lower)) return slots[1];
  if (/\b(third|3rd)\b/.test(lower)) return slots[2];

  for (const slot of slots) {
    const date = new Date(slot.startsAt);
    const weekdayLong = formatInTimeZone(date, timeZone, 'EEEE').toLowerCase();
    const weekdayShort = formatInTimeZone(date, timeZone, 'EEE').toLowerCase();
    const time24 = formatInTimeZone(date, timeZone, 'HH:mm');
    const time12 = formatInTimeZone(date, timeZone, 'h:mm a').toLowerCase();
    const dayNumber = formatInTimeZone(date, timeZone, 'd');
    if (
      lower.includes(weekdayLong) ||
      lower.includes(weekdayShort) ||
      lower.includes(time24) ||
      lower.includes(time12) ||
      new RegExp(`\\b${dayNumber}\\b`).test(lower)
    ) {
      return slot;
    }
  }

  const timeMatch = lower.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/);
  if (timeMatch) {
    let hour = Number(timeMatch[1]);
    const minute = Number(timeMatch[2] ?? 0);
    if (timeMatch[3] === 'pm' && hour < 12) hour += 12;
    if (timeMatch[3] === 'am' && hour === 12) hour = 0;
    for (const slot of slots) {
      const slotTime = formatInTimeZone(new Date(slot.startsAt), timeZone, 'HH:mm');
      const [slotHour, slotMinute] = slotTime.split(':').map(Number);
      if (slotHour === hour && slotMinute === minute) return slot;
    }
  }

  return undefined;
}
