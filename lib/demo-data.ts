import type { ExchangeState } from './types';

export const INITIAL_DEMO_STATE: ExchangeState = {
  groupName: 'Winter Crew Gift Exchange',
  inviteCode: 'SANTA-2026-IN',
  budgetInr: 1000,
  exchangeDateLabel: 'December 24, 2026',
  status: 'OPEN',
  currentMemberId: 'm1',
  members: [
    {
      id: 'm1',
      userId: 'u-aarav',
      displayName: 'Aarav Sharma',
      email: 'aarav@wintercrew.in',
      city: 'New Delhi',
      pinCode: '110016',
      maskedAddress: '••• •••••• •••••, Hauz Khas, New Delhi 110016',
      fullAddress: 'B-42, Green Park Extension, Hauz Khas, New Delhi 110016',
      role: 'HOST',
      isActive: true,
    },
    {
      id: 'm2',
      userId: 'u-priya',
      displayName: 'Priya Nair',
      email: 'priya@wintercrew.in',
      city: 'Bengaluru',
      pinCode: '560038',
      maskedAddress: '••• •••••••, Indiranagar, Bengaluru 560038',
      fullAddress: '108, 12th Main Road, Indiranagar, Bengaluru 560038',
      role: 'MEMBER',
      isActive: true,
    },
    {
      id: 'm3',
      userId: 'u-rohan',
      displayName: 'Rohan Verma',
      email: 'rohan@wintercrew.in',
      city: 'Mumbai',
      pinCode: '400050',
      maskedAddress: '••• ••••••• •••••, Bandra West, Mumbai 400050',
      fullAddress: '14 Sea Breeze Apartments, Pali Hill, Bandra West, Mumbai 400050',
      role: 'MEMBER',
      isActive: true,
    },
    {
      id: 'm4',
      userId: 'u-ananya',
      displayName: 'Ananya Iyer',
      email: 'ananya@wintercrew.in',
      city: 'Kolkata',
      pinCode: '700029',
      maskedAddress: '••• ••••••• ••••, Ballygunge, Kolkata 700029',
      fullAddress: '29A Hindustan Park, Ballygunge, Kolkata 700029',
      role: 'MEMBER',
      isActive: true,
    },
    {
      id: 'm5',
      userId: 'u-kabir',
      displayName: 'Kabir Sen',
      email: 'kabir@wintercrew.in',
      city: 'Pune',
      pinCode: '411004',
      maskedAddress: '••• •••••••, Koregaon Park, Pune 411004',
      fullAddress: '704 Clover Meadows, Lane 7, Koregaon Park, Pune 411004',
      role: 'MEMBER',
      isActive: true,
    },
    {
      id: 'm6',
      userId: 'u-meera',
      displayName: 'Meera Deshmukh',
      email: 'meera@wintercrew.in',
      city: 'Chennai',
      pinCode: '600020',
      maskedAddress: '••• ••••••• •••••, Adyar, Chennai 600020',
      fullAddress: '19 Besant Avenue Road, Adyar, Chennai 600020',
      role: 'MEMBER',
      isActive: true,
    },
  ],
  wishlists: [
    {
      id: 'w1',
      memberId: 'm1',
      title: 'Ceramic Pour-Over Dripper',
      priceInr: 850,
      note: 'Matte forest green or warm off-white',
    },
    {
      id: 'w2',
      memberId: 'm1',
      title: 'Hardcover Sci-Fi Anthology',
      priceInr: 699,
      note: 'Any Ted Chiang or Ursula K. Le Guin collection',
    },
    {
      id: 'w3',
      memberId: 'm2',
      title: 'Specialty Filter Coffee Trio',
      priceInr: 1150,
      note: 'Chikmagalur medium-dark roast, whole bean',
    },
    {
      id: 'w4',
      memberId: 'm2',
      title: 'Brass South Indian Davara Set',
      priceInr: 780,
      note: 'Classic hammered finish',
    },
    {
      id: 'w5',
      memberId: 'm3',
      title: 'Desk Cable Organizer Tray',
      priceInr: 650,
      note: 'Walnut or matte black',
    },
    {
      id: 'w6',
      memberId: 'm4',
      title: 'Darjeeling First Flush Loose Leaf',
      priceInr: 920,
      note: '100g tin, floral notes',
    },
    {
      id: 'w7',
      memberId: 'm5',
      title: 'Dotted Fountain-Pen Notebook',
      priceInr: 540,
      note: 'A5 120gsm cream paper',
    },
  ],
  exclusions: [
    { id: 'ex1', fromMemberId: 'm1', toMemberId: 'm3' },
    { id: 'ex2', fromMemberId: 'm2', toMemberId: 'm4' },
  ],
  assignments: [],
  qaMessages: [
    {
      id: 'qa1',
      senderRole: 'SANTA',
      fromMemberId: 'm6',
      toMemberId: 'm1',
      body: 'Quick check — do you prefer light roast or dark roast coffee beans?',
      createdAtLabel: '10:15 AM',
      unread: true,
    },
  ],
  chainRepairDemoDropped: false,
};

export function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}
