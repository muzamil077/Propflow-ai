export interface Guide {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  readMinutes: number;
  updated: string;
  image: string;
  sections: Array<{ heading: string; body: string[] }>;
}

export const GUIDES: Guide[] = [
  {
    slug: 'buying-property-dubai',
    title: 'Buying a property in Dubai: the honest step-by-step',
    excerpt:
      'From offer to title deed — what actually happens, what it costs, and where buyers most often get stuck.',
    category: 'Buying',
    readMinutes: 8,
    updated: 'November 2026',
    image: '/images/guides/guide-buying.jpg',
    sections: [
      {
        heading: 'Start with a realistic budget',
        body: [
          'Your budget is more than the asking price. Add the Dubai Land Department transfer fee (usually 4% of the price), agency commission (typically 2% plus VAT), trustee fees, and a mortgage arrangement fee if you are financing. A good agent will give you these numbers in writing before you make an offer.',
          'If you are buying with a mortgage, get a pre-approval before you shortlist. It tells you the maximum loan a bank will offer and makes your offer materially stronger in a competitive building.',
        ],
      },
      {
        heading: 'Make a written offer',
        body: [
          'Once you agree the commercial terms, the agent prepares a Memorandum of Understanding (MOU) or Form A/B. It records the price, deposit, completion date and what is included in the sale.',
          'The deposit is normally 10% of the price. It should be paid into a regulated escrow account, not directly to the seller. Ask for the escrow details in writing.',
        ],
      },
      {
        heading: 'Due diligence and NOC',
        body: [
          'Before transfer, check the title deed, service-charge history, building restrictions and any outstanding mortgage on the property. For off-plan homes, check the developer escrow account and project registration.',
          'The seller applies for a No Objection Certificate (NOC) from the developer or owners association. This usually takes a few working days and confirms there are no outstanding fees.',
        ],
      },
      {
        heading: 'Transfer at the DLD',
        body: [
          'The buyer and seller (or their representatives) attend a transfer appointment at a DLD trustee office. The balance is paid, the transfer fee is settled and the title deed is issued in the buyer’s name.',
          'Keep the title deed, MOU, receipts and NOC together. You will need them for utilities, building access and any future sale.',
        ],
      },
    ],
  },
  {
    slug: 'dubai-service-charges',
    title: 'Service charges in Dubai: what you pay and what you get',
    excerpt:
      'A practical guide to per-square-foot charges, what the budget covers, and how to check a building before you buy.',
    category: 'Ownership',
    readMinutes: 6,
    updated: 'October 2026',
    image: '/images/guides/guide-service-charges.jpg',
    sections: [
      {
        heading: 'How service charges work',
        body: [
          'Owners pay a share of the building’s annual operating budget, usually calculated per square foot of owned area. The budget covers cleaning, security, lifts, pool and gym upkeep, insurance, and the reserve fund.',
          'Charges vary widely by building and community. A well-run mid-market tower might sit in a moderate range, while branded residences and large master communities can be higher. Always ask for the current budget and the last three years of actual spend.',
        ],
      },
      {
        heading: 'Check before you offer',
        body: [
          'Request the service-charge statement and confirm there are no arrears attached to the unit. Unpaid charges can become the buyer’s problem if they are not settled at transfer.',
          'Ask the building manager about planned special levies, major works and the reserve fund. A low headline charge can hide a building that is underfunded.',
        ],
      },
    ],
  },
  {
    slug: 'dubai-golden-visa-property',
    title: 'Does a Dubai property qualify you for a Golden Visa?',
    excerpt:
      'The property thresholds, what counts, and why you should confirm eligibility with the authorities before you buy.',
    category: 'Investing',
    readMinutes: 5,
    updated: 'November 2026',
    image: '/images/guides/guide-golden-visa.jpg',
    sections: [
      {
        heading: 'The headline rule',
        body: [
          'UAE Golden Visa rules change. At the time of writing, a property investment at or above the published threshold can support an application, subject to valuation and ownership rules. Off-plan and mortgaged properties may be treated differently.',
          'Do not treat a broker’s verbal assurance as approval. Ask for the current written criteria from the relevant authority, and confirm with an immigration adviser before you commit.',
        ],
      },
      {
        heading: 'What to prepare',
        body: [
          'You will typically need the title deed, a property valuation, proof of funds, passport copies and medical insurance. If the property is jointly owned, the share and valuation rules matter.',
          'Budget for application and admin fees separately from the property purchase. The visa process is separate from the DLD transfer.',
        ],
      },
    ],
  },
  {
    slug: 'renting-in-dubai',
    title: 'Renting in Dubai without the surprises',
    excerpt:
      'Deposits, DEWA, agency fees, cheques and what to check before you sign a tenancy contract.',
    category: 'Renting',
    readMinutes: 7,
    updated: 'September 2026',
    image: '/images/guides/guide-renting.jpg',
    sections: [
      {
        heading: 'Know the upfront cost',
        body: [
          'A typical rental involves the annual rent, a security deposit (often 5% of annual rent for unfurnished homes), agency commission, DEWA connection and a Ejari registration fee. Ask for a written breakdown before you pay anything.',
          'Rent is usually paid by cheque. The number of cheques affects the headline rent, so compare offers on the total annual cost, not just the monthly number.',
        ],
      },
      {
        heading: 'Inspect and document',
        body: [
          'View the actual unit, not only the show apartment. Test the air conditioning, water pressure, appliances and internet. Photograph existing damage before you move in.',
          'Confirm what is included: parking, chiller charges, building amenities and whether the landlord permits subletting or short-term rentals.',
        ],
      },
      {
        heading: 'Register the tenancy',
        body: [
          'The tenancy contract must be registered with Ejari. You will need it for DEWA, visas and school applications. Keep the registered copy and receipts.',
          'Rent increases are governed by the RERA rental index. Check the index before agreeing a renewal increase.',
        ],
      },
    ],
  },
  {
    slug: 'off-plan-vs-ready',
    title: 'Off-plan or ready: which Dubai home is right for you?',
    excerpt:
      'Payment plans and new-build discounts look attractive. Here is how to weigh them against handover risk.',
    category: 'Buying',
    readMinutes: 6,
    updated: 'October 2026',
    image: '/images/guides/guide-offplan.jpg',
    sections: [
      {
        heading: 'The case for off-plan',
        body: [
          'Off-plan homes can offer a lower entry price, staged payment plans and a choice of units. You may also get a say in finishes if you buy early enough.',
          'The trade-off is time and uncertainty. Handover can move, service charges are unknown, and the finished building may differ from the show apartment. Buy from a developer with a tracked delivery record and confirm the escrow account.',
        ],
      },
      {
        heading: 'The case for ready',
        body: [
          'A ready home lets you see exactly what you are buying, move in immediately and earn rental income from day one. You can inspect the building, neighbours and management.',
          'Ready homes usually cost more per square foot and may need renovation. Compare the total cost of ownership, not just the sticker price.',
        ],
      },
    ],
  },
  {
    slug: 'dubai-marina-vs-jlt',
    title: 'Dubai Marina vs JLT: an honest area comparison',
    excerpt:
      'Beach access and skyline views, or value and metro convenience? A side-by-side look at two popular communities.',
    category: 'Areas',
    readMinutes: 7,
    updated: 'November 2026',
    image: '/images/areas/dubai-marina.jpg',
    sections: [
      {
        heading: 'Dubai Marina',
        body: [
          'Marina living means walkable waterfront, beach access at JBR, and a dense choice of restaurants and gyms. Apartments tend to carry a premium, and service charges can be higher in tower buildings with extensive amenities.',
          'Traffic and parking are the common complaints. If you commute by car, check the building’s parking allocation and the time it takes to reach Sheikh Zayed Road at peak hours.',
        ],
      },
      {
        heading: 'JLT',
        body: [
          'JLT offers relatively better value per square foot, a metro line through the community, and a wide choice of low- to mid-rise clusters. It is popular with young professionals and small families.',
          'Not every cluster is equal. Check proximity to the metro, building age, chiller charges and whether the unit faces the highway. A short walk can change the price materially.',
        ],
      },
    ],
  },
];

export function getGuide(slug: string) {
  return GUIDES.find((guide) => guide.slug === slug);
}
