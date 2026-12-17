export type TabId = 'lobby' | 'wishlist' | 'match' | 'qa' | 'aws';

export type GiftStatus = 'PENDING' | 'ORDERED' | 'SHIPPED' | 'DELIVERED';

export type MemberRole = 'HOST' | 'MEMBER';

export interface WishlistEntry {
  id: string;
  memberId: string;
  title: string;
  priceInr: number;
  note?: string;
}

export interface DemoMember {
  id: string;
  userId: string;
  displayName: string;
  email: string;
  city: string;
  pinCode: string;
  maskedAddress: string;
  fullAddress: string;
  role: MemberRole;
  isActive: boolean;
}

export interface ExclusionPair {
  id: string;
  fromMemberId: string;
  toMemberId: string;
}

export interface DemoAssignment {
  id: string;
  giverMemberId: string;
  receiverMemberId: string;
  giftStatus: GiftStatus;
  revealed: boolean;
  updatedAtLabel: string;
}

export interface DemoQaMessage {
  id: string;
  senderRole: 'SANTA' | 'RECIPIENT';
  fromMemberId: string;
  toMemberId: string;
  body: string;
  createdAtLabel: string;
  unread?: boolean;
}

export interface ExchangeState {
  groupName: string;
  inviteCode: string;
  budgetInr: number;
  exchangeDateLabel: string;
  status: 'OPEN' | 'DRAWN';
  currentMemberId: string;
  members: DemoMember[];
  wishlists: WishlistEntry[];
  exclusions: ExclusionPair[];
  assignments: DemoAssignment[];
  qaMessages: DemoQaMessage[];
  chainRepairDemoDropped: boolean;
}
