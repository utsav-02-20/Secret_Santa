'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { solveConstrainedDraw } from '@/amplify/functions/santa-engine/solver';
import { useAuth } from '@/app/providers';
import { useAmbient } from '@/components/layout/AmbientCanvases';
import { DesktopNav } from '@/components/layout/DesktopNav';
import { Header } from '@/components/layout/Header';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { InviteModal } from '@/components/modals/InviteModal';
import { ResetOrSignOutModal } from '@/components/modals/ResetOrSignOutModal';
import { SettingsModal } from '@/components/modals/SettingsModal';
import { WishlistModal } from '@/components/modals/WishlistModal';
import { GroupOnboardingCard } from '@/components/onboarding/GroupOnboardingCard';
import { AwsArchitectureTab } from '@/components/tabs/AwsArchitectureTab';
import { LobbyTab } from '@/components/tabs/LobbyTab';
import { MatchRevealTab } from '@/components/tabs/MatchRevealTab';
import { QaTab } from '@/components/tabs/QaTab';
import { WishlistTab } from '@/components/tabs/WishlistTab';
import { getAmplifyDataClient } from '@/lib/amplify-client';
import { INITIAL_DEMO_STATE } from '@/lib/demo-data';
import type {
  DemoAssignment,
  DemoMember,
  DemoQaMessage,
  ExchangeState,
  ExclusionPair,
  GiftStatus,
  TabId,
  WishlistEntry,
} from '@/lib/types';

function formatMask(city: string, pinCode?: string | null): string {
  return `••• •••••••, ${city}${pinCode ? ` ${pinCode}` : ''}`;
}

function formatExchangeDate(isoDate?: string | null): string {
  if (!isoDate) return 'December 24, 2026';
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function DemoExchangeShell() {
  const { showToast } = useAmbient();
  const [state, setState] = useState<ExchangeState>(INITIAL_DEMO_STATE);
  const [activeTab, setActiveTab] = useState<TabId>('lobby');

  const [wishlistModalOpen, setWishlistModalOpen] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);

  const currentMember =
    state.members.find((m) => m.id === state.currentMemberId) ??
    state.members[0];

  const demoSwitchUsers = state.members.slice(0, 3);

  const currentAssignment =
    state.assignments.find((a) => a.giverMemberId === currentMember.id) ?? null;

  const matchedReceiver = currentAssignment
    ? (state.members.find((m) => m.id === currentAssignment.receiverMemberId) ??
      null)
    : null;

  const receiverWishlist = matchedReceiver
    ? state.wishlists.filter((w) => w.memberId === matchedReceiver.id)
    : [];

  const myWishlist = state.wishlists.filter(
    (w) => w.memberId === currentMember.id
  );

  const outboundMessages = matchedReceiver
    ? state.qaMessages.filter(
        (msg) =>
          (msg.fromMemberId === currentMember.id &&
            msg.toMemberId === matchedReceiver.id &&
            msg.senderRole === 'SANTA') ||
          (msg.fromMemberId === matchedReceiver.id &&
            msg.toMemberId === currentMember.id &&
            msg.senderRole === 'RECIPIENT')
      )
    : [];

  const inboundMessages = state.qaMessages.filter(
    (msg) =>
      (msg.toMemberId === currentMember.id && msg.senderRole === 'SANTA') ||
      (msg.fromMemberId === currentMember.id && msg.senderRole === 'RECIPIENT')
  );

  const unreadQaCount = state.qaMessages.filter(
    (msg) => msg.unread && msg.toMemberId === currentMember.id
  ).length;

  const handleSelectTab = (tab: TabId) => {
    setActiveTab(tab);
    if (tab === 'qa' && unreadQaCount > 0) {
      setState((prev) => ({
        ...prev,
        qaMessages: prev.qaMessages.map((msg) =>
          msg.toMemberId === currentMember.id ? { ...msg, unread: false } : msg
        ),
      }));
    }
  };

  const handleRunDraw = () => {
    const activeMembers = state.members.filter((m) => m.isActive);
    try {
      const pairs = solveConstrainedDraw(
        activeMembers.map((m) => m.id),
        state.exclusions
      );
      setState((prev) => ({
        ...prev,
        status: 'DRAWN',
        assignments: pairs.map((pair, idx) => ({
          id: `asg-${idx + 1}-${Date.now()}`,
          giverMemberId: pair.giverMemberId,
          receiverMemberId: pair.receiverMemberId,
          giftStatus: 'PENDING',
          revealed: false,
          updatedAtLabel: 'Just drawn',
        })),
      }));
      showToast('Secret Santa draw complete! Open Blind Match Reveal.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to run draw');
    }
  };

  return (
    <div className="min-h-screen pb-20 md:pb-10">
      <Header
        currentMember={currentMember}
        demoSwitchUsers={demoSwitchUsers}
        onSwitchUser={(memberId) => {
          setState((prev) => ({ ...prev, currentMemberId: memberId }));
          const switched = state.members.find((m) => m.id === memberId);
          if (switched) showToast(`Switched demo view to ${switched.displayName}`);
        }}
        onOpenSettings={() => setSettingsModalOpen(true)}
        onNavigateTab={handleSelectTab}
        onOpenResetModal={() => setResetModalOpen(true)}
      />

      <DesktopNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        unreadQaCount={unreadQaCount}
      />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {activeTab === 'lobby' && (
          <LobbyTab
            state={state}
            currentMember={currentMember}
            onOpenInvite={() => setInviteModalOpen(true)}
            onRunDraw={handleRunDraw}
            onResetDraw={() => {
              setState((prev) => ({ ...prev, status: 'OPEN', assignments: [] }));
              showToast('Draw cleared. Lobby is open again.');
            }}
            onAddExclusion={(fromMemberId, toMemberId) => {
              const exists = state.exclusions.some(
                (ex) =>
                  (ex.fromMemberId === fromMemberId &&
                    ex.toMemberId === toMemberId) ||
                  (ex.fromMemberId === toMemberId &&
                    ex.toMemberId === fromMemberId)
              );
              if (exists) {
                showToast('That exclusion pair is already active.');
                return;
              }
              setState((prev) => ({
                ...prev,
                exclusions: [
                  ...prev.exclusions,
                  { id: `ex-${Date.now()}`, fromMemberId, toMemberId },
                ],
              }));
              showToast('Exclusion pair added.');
            }}
            onDeleteExclusion={(exclusionId) => {
              setState((prev) => ({
                ...prev,
                exclusions: prev.exclusions.filter((ex) => ex.id !== exclusionId),
              }));
              showToast('Exclusion pair removed.');
            }}
            onToggleChainRepairDemo={() =>
              setState((prev) => ({
                ...prev,
                chainRepairDemoDropped: !prev.chainRepairDemoDropped,
              }))
            }
          />
        )}

        {activeTab === 'wishlist' && (
          <WishlistTab
            currentMember={currentMember}
            items={myWishlist}
            budgetInr={state.budgetInr}
            onOpenAddModal={() => setWishlistModalOpen(true)}
            onDeleteItem={(itemId) => {
              setState((prev) => ({
                ...prev,
                wishlists: prev.wishlists.filter((w) => w.id !== itemId),
              }));
              showToast('Wishlist item removed.');
            }}
          />
        )}

        {activeTab === 'match' && (
          <MatchRevealTab
            drawComplete={state.status === 'DRAWN'}
            assignment={currentAssignment}
            receiver={matchedReceiver}
            receiverWishlist={receiverWishlist}
            budgetInr={state.budgetInr}
            isHost={currentMember.role === 'HOST'}
            onGoToLobby={() => handleSelectTab('lobby')}
            onRevealEnvelope={(assignmentId) =>
              setState((prev) => ({
                ...prev,
                assignments: prev.assignments.map((a) =>
                  a.id === assignmentId
                    ? { ...a, revealed: true, updatedAtLabel: 'Envelope opened' }
                    : a
                ),
              }))
            }
            onUpdateGiftStatus={(assignmentId, giftStatus) =>
              setState((prev) => ({
                ...prev,
                assignments: prev.assignments.map((a) =>
                  a.id === assignmentId
                    ? { ...a, giftStatus, updatedAtLabel: 'Updated just now' }
                    : a
                ),
              }))
            }
          />
        )}

        {activeTab === 'qa' && (
          <QaTab
            currentMember={currentMember}
            receiver={matchedReceiver}
            outboundMessages={outboundMessages}
            inboundMessages={inboundMessages}
            onSendToRecipient={(body) => {
              if (!matchedReceiver) return;
              setState((prev) => ({
                ...prev,
                qaMessages: [
                  ...prev.qaMessages,
                  {
                    id: `qa-${Date.now()}`,
                    senderRole: 'SANTA',
                    fromMemberId: currentMember.id,
                    toMemberId: matchedReceiver.id,
                    body,
                    createdAtLabel: 'Just now',
                    unread: true,
                  },
                ],
              }));
              showToast('Anonymous question sent to your recipient.');
            }}
            onReplyToSanta={(body) => {
              const mySantaAssignment = state.assignments.find(
                (a) => a.receiverMemberId === currentMember.id
              );
              const santaMemberId = mySantaAssignment?.giverMemberId ?? 'm6';
              setState((prev) => ({
                ...prev,
                qaMessages: [
                  ...prev.qaMessages,
                  {
                    id: `qa-${Date.now()}`,
                    senderRole: 'RECIPIENT',
                    fromMemberId: currentMember.id,
                    toMemberId: santaMemberId,
                    body,
                    createdAtLabel: 'Just now',
                    unread: true,
                  },
                ],
              }));
              showToast('Reply sent anonymously to your Secret Santa.');
            }}
          />
        )}

        {activeTab === 'aws' && <AwsArchitectureTab />}
      </main>

      <MobileBottomNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        unreadQaCount={unreadQaCount}
      />

      <WishlistModal
        open={wishlistModalOpen}
        onClose={() => setWishlistModalOpen(false)}
        onAdd={(item) => {
          setState((prev) => ({
            ...prev,
            wishlists: [
              { id: `w-${Date.now()}`, memberId: currentMember.id, ...item },
              ...prev.wishlists,
            ],
          }));
          showToast(`Added "${item.title}" to your wishlist.`);
        }}
      />

      <InviteModal
        open={inviteModalOpen}
        inviteCode={state.inviteCode}
        onClose={() => setInviteModalOpen(false)}
      />

      <SettingsModal
        key={`${currentMember.id}-${settingsModalOpen}`}
        open={settingsModalOpen}
        member={currentMember}
        onClose={() => setSettingsModalOpen(false)}
        onSave={(updates) => {
          setState((prev) => ({
            ...prev,
            members: prev.members.map((m) =>
              m.id === currentMember.id
                ? {
                    ...m,
                    ...updates,
                    maskedAddress: formatMask(updates.city, updates.pinCode),
                  }
                : m
            ),
          }));
          showToast('Profile settings updated.');
        }}
      />

      <ResetOrSignOutModal
        open={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        onConfirmReset={() => {
          setState(INITIAL_DEMO_STATE);
          setActiveTab('lobby');
          showToast('Demo exchange reset.');
        }}
      />
    </div>
  );
}

function LiveAmplifyExchangeShell() {
  const router = useRouter();
  const { user, signOutUser } = useAuth();
  const { showToast } = useAmbient();

  const [checkingMembership, setCheckingMembership] = useState(true);
  const [groupId, setGroupId] = useState<string | null>(null);
  const [groupMeta, setGroupMeta] = useState<{
    name: string;
    inviteCode: string;
    budgetInr: number;
    exchangeDate: string;
    status: 'OPEN' | 'DRAWN';
  }>({
    name: 'Winter Crew Gift Exchange',
    inviteCode: 'SANTA-2026-IN',
    budgetInr: 1000,
    exchangeDate: '2026-12-24',
    status: 'OPEN',
  });

  const [members, setMembers] = useState<DemoMember[]>([]);
  const [wishlists, setWishlists] = useState<WishlistEntry[]>([]);
  const [exclusions, setExclusions] = useState<ExclusionPair[]>([]);
  const [assignments, setAssignments] = useState<DemoAssignment[]>([]);
  const [qaMessages, setQaMessages] = useState<DemoQaMessage[]>([]);
  const [rawSantaAuthorUserId, setRawSantaAuthorUserId] = useState<string | null>(
    null
  );

  const [activeTab, setActiveTab] = useState<TabId>('lobby');
  const [drawBusy, setDrawBusy] = useState(false);
  const [chainRepairDemoDropped, setChainRepairDemoDropped] = useState(false);

  const [wishlistModalOpen, setWishlistModalOpen] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);

  const loadMembership = useCallback(async () => {
    if (!user) return;
    setCheckingMembership(true);
    try {
      const client = getAmplifyDataClient();
      const res = await client.models.Member.list({
        filter: { userId: { eq: user.userId } },
      });
      const activeMember = res.data.find((m) => m.isActive !== false) ?? res.data[0];
      setGroupId(activeMember?.groupId ?? null);
    } finally {
      setCheckingMembership(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      try {
        const client = getAmplifyDataClient();
        const res = await client.models.Member.list({
          filter: { userId: { eq: user.userId } },
        });
        if (cancelled) return;
        const activeMember =
          res.data.find((m) => m.isActive !== false) ?? res.data[0];
        setGroupId(activeMember?.groupId ?? null);
      } finally {
        if (!cancelled) setCheckingMembership(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user]);

  // Subscribe to Group, Members, Wishlists, Exclusions, Assignments (Zero-Peek), and QaMessages
  useEffect(() => {
    if (!groupId || !user) return;
    const client = getAmplifyDataClient();

    const groupSub = client.models.Group.observeQuery({
      filter: { id: { eq: groupId } },
    }).subscribe({
      next: ({ items }) => {
        const g = items[0];
        if (!g) return;
        setGroupMeta({
          name: g.name,
          inviteCode: g.inviteCode,
          budgetInr: g.budgetInr ?? 1000,
          exchangeDate: g.exchangeDate ?? '2026-12-24',
          status: g.status === 'DRAWN' ? 'DRAWN' : 'OPEN',
        });
      },
    });

    const memberSub = client.models.Member.observeQuery({
      filter: { groupId: { eq: groupId } },
    }).subscribe({
      next: ({ items }) => {
        setMembers(
          items.map((m) => ({
            id: m.id,
            userId: m.userId,
            displayName: m.displayName,
            email: m.email,
            city: m.city,
            pinCode: m.pinCode ?? '',
            maskedAddress: formatMask(m.city, m.pinCode),
            fullAddress: m.fullAddress ?? `${m.city} ${m.pinCode ?? ''}`.trim(),
            role: m.role === 'HOST' ? 'HOST' : 'MEMBER',
            isActive: m.isActive !== false,
          }))
        );
      },
    });

    const wishlistSub = client.models.WishlistItem.observeQuery({
      filter: { groupId: { eq: groupId } },
    }).subscribe({
      next: ({ items }) => {
        setWishlists(
          items.map((w) => ({
            id: w.id,
            memberId: w.memberId,
            title: w.title,
            priceInr: w.priceInr,
            note: w.note ?? undefined,
          }))
        );
      },
    });

    const exclusionSub = client.models.Exclusion.observeQuery({
      filter: { groupId: { eq: groupId } },
    }).subscribe({
      next: ({ items }) => {
        setExclusions(
          items.map((ex) => ({
            id: ex.id,
            fromMemberId: ex.fromMemberId,
            toMemberId: ex.toMemberId,
          }))
        );
      },
    });

    // ZERO-PEEK: AppSync owner rule returns only the caller's own Assignment row
    const assignmentSub = client.models.Assignment.observeQuery({
      filter: { groupId: { eq: groupId } },
    }).subscribe({
      next: ({ items }) => {
        setAssignments(
          items.map((a) => ({
            id: a.id,
            giverMemberId: a.giverMemberId,
            receiverMemberId: a.receiverMemberId,
            giftStatus: (a.giftStatus as GiftStatus) ?? 'PENDING',
            revealed: Boolean(a.revealedAt),
            updatedAtLabel: a.updatedAtLabel ?? 'Assigned',
          }))
        );
      },
    });

    const qaSub = client.models.QaMessage.observeQuery({
      filter: { groupId: { eq: groupId } },
    }).subscribe({
      next: ({ items }) => {
        const latestFromSanta = items.find(
          (q) => q.senderRole === 'SANTA' && q.visibleToUserId === user.userId
        );
        if (latestFromSanta) {
          setRawSantaAuthorUserId(latestFromSanta.authorUserId);
        }

        setQaMessages(
          items.map((q) => ({
            id: q.id,
            senderRole: q.senderRole === 'RECIPIENT' ? 'RECIPIENT' : 'SANTA',
            fromMemberId: q.authorUserId,
            toMemberId: q.visibleToUserId,
            body: q.body,
            createdAtLabel: q.createdAt
              ? new Date(q.createdAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : 'Just now',
          }))
        );
      },
    });

    return () => {
      groupSub.unsubscribe();
      memberSub.unsubscribe();
      wishlistSub.unsubscribe();
      exclusionSub.unsubscribe();
      assignmentSub.unsubscribe();
      qaSub.unsubscribe();
    };
  }, [groupId, user]);

  const currentMember = useMemo(
    () => members.find((m) => m.userId === user?.userId) ?? null,
    [members, user?.userId]
  );

  if (!user) return null;

  if (checkingMembership) {
    return (
      <main className="flex flex-1 items-center justify-center p-8 text-sm text-stoneMuted">
        Connecting to AWS Amplify Gen 2...
      </main>
    );
  }

  if (!groupId) {
    return (
      <GroupOnboardingCard
        user={user}
        onCompleted={loadMembership}
        onSignOut={async () => {
          await signOutUser();
          router.push('/login');
        }}
      />
    );
  }

  if (!currentMember) {
    return (
      <main className="flex flex-1 items-center justify-center p-8 text-sm text-stoneMuted">
        Loading your Secret Santa lobby...
      </main>
    );
  }

  const currentAssignment = assignments[0] ?? null;
  const matchedReceiver = currentAssignment
    ? (members.find((m) => m.id === currentAssignment.receiverMemberId) ?? null)
    : null;
  const receiverWishlist = matchedReceiver
    ? wishlists.filter((w) => w.memberId === matchedReceiver.id)
    : [];
  const myWishlist = wishlists.filter((w) => w.memberId === currentMember.id);

  const outboundMessages = matchedReceiver
    ? qaMessages.filter(
        (m) =>
          (m.senderRole === 'SANTA' && m.fromMemberId === user.userId) ||
          (m.senderRole === 'RECIPIENT' &&
            m.fromMemberId === matchedReceiver.userId)
      )
    : [];

  const inboundMessages = qaMessages.filter(
    (m) =>
      (m.senderRole === 'SANTA' && m.toMemberId === user.userId) ||
      (m.senderRole === 'RECIPIENT' && m.fromMemberId === user.userId)
  );

  const exchangeState: ExchangeState = {
    groupName: groupMeta.name,
    inviteCode: groupMeta.inviteCode,
    budgetInr: groupMeta.budgetInr,
    exchangeDateLabel: formatExchangeDate(groupMeta.exchangeDate),
    status: groupMeta.status,
    currentMemberId: currentMember.id,
    members,
    wishlists,
    exclusions,
    assignments,
    qaMessages,
    chainRepairDemoDropped,
  };

  const client = getAmplifyDataClient();

  const handleRunDraw = async () => {
    setDrawBusy(true);
    try {
      const res = await client.mutations.runDraw({ groupId });
      if (res.errors?.length) {
        throw new Error(res.errors[0].message);
      }
      showToast('Secret Santa draw complete! Open Blind Match Reveal.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to run draw.');
    } finally {
      setDrawBusy(false);
    }
  };

  const handleRepairDropout = async (droppedMemberId: string) => {
    setDrawBusy(true);
    try {
      const res = await client.mutations.repairDropout({
        groupId,
        droppedMemberId,
      });
      if (res.errors?.length) {
        throw new Error(res.errors[0].message);
      }
      showToast('Chain repaired! Only affected giver(s) were updated.');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Dropout repair requires redraw.'
      );
    } finally {
      setDrawBusy(false);
    }
  };

  const handleUpdateGiftStatus = async (
    assignmentId: string,
    giftStatus: GiftStatus,
    markRevealed = false
  ) => {
    // Optimistic update
    setAssignments((prev) =>
      prev.map((a) =>
        a.id === assignmentId
          ? {
              ...a,
              giftStatus,
              revealed: markRevealed ? true : a.revealed,
              updatedAtLabel: markRevealed ? 'Envelope opened' : 'Updated just now',
            }
          : a
      )
    );
    const res = await client.mutations.updateGiftStatus({
      assignmentId,
      giftStatus,
      markRevealed,
    });
    if (res.errors?.length) {
      showToast(res.errors[0].message);
    }
  };

  return (
    <div className="min-h-screen pb-20 md:pb-10">
      <Header
        isLiveAws
        currentMember={currentMember}
        demoSwitchUsers={[]}
        onSwitchUser={() => {}}
        onOpenSettings={() => setSettingsModalOpen(true)}
        onNavigateTab={setActiveTab}
        onOpenResetModal={() => setResetModalOpen(true)}
      />

      <DesktopNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        unreadQaCount={0}
      />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {activeTab === 'lobby' && (
          <LobbyTab
            isLiveAws
            drawBusy={drawBusy}
            state={exchangeState}
            currentMember={currentMember}
            onOpenInvite={() => setInviteModalOpen(true)}
            onRunDraw={() => void handleRunDraw()}
            onResetDraw={() => {}}
            onRepairDropout={(id) => void handleRepairDropout(id)}
            onAddExclusion={async (fromMemberId, toMemberId) => {
              const res = await client.models.Exclusion.create({
                groupId,
                fromMemberId,
                toMemberId,
                hostUserId: user.userId,
              });
              if (res.errors?.length) showToast(res.errors[0].message);
              else showToast('Exclusion pair added.');
            }}
            onDeleteExclusion={async (exclusionId) => {
              const res = await client.models.Exclusion.delete({ id: exclusionId });
              if (res.errors?.length) showToast(res.errors[0].message);
              else showToast('Exclusion pair removed.');
            }}
            onToggleChainRepairDemo={() =>
              setChainRepairDemoDropped((prev) => !prev)
            }
          />
        )}

        {activeTab === 'wishlist' && (
          <WishlistTab
            currentMember={currentMember}
            items={myWishlist}
            budgetInr={groupMeta.budgetInr}
            onOpenAddModal={() => setWishlistModalOpen(true)}
            onDeleteItem={async (itemId) => {
              const res = await client.models.WishlistItem.delete({ id: itemId });
              if (res.errors?.length) showToast(res.errors[0].message);
              else showToast('Wishlist item removed.');
            }}
          />
        )}

        {activeTab === 'match' && (
          <MatchRevealTab
            drawComplete={groupMeta.status === 'DRAWN'}
            assignment={currentAssignment}
            receiver={matchedReceiver}
            receiverWishlist={receiverWishlist}
            budgetInr={groupMeta.budgetInr}
            isHost={currentMember.role === 'HOST'}
            onGoToLobby={() => setActiveTab('lobby')}
            onRevealEnvelope={(assignmentId) =>
              void handleUpdateGiftStatus(
                assignmentId,
                currentAssignment?.giftStatus ?? 'PENDING',
                true
              )
            }
            onUpdateGiftStatus={(assignmentId, status) =>
              void handleUpdateGiftStatus(assignmentId, status, false)
            }
          />
        )}

        {activeTab === 'qa' && (
          <QaTab
            currentMember={currentMember}
            receiver={matchedReceiver}
            outboundMessages={outboundMessages}
            inboundMessages={inboundMessages}
            onSendToRecipient={async (body) => {
              if (!matchedReceiver || !currentAssignment) return;
              const res = await client.models.QaMessage.create({
                groupId,
                assignmentId: currentAssignment.id,
                senderRole: 'SANTA',
                visibleToUserId: matchedReceiver.userId,
                authorUserId: user.userId,
                body,
              });
              if (res.errors?.length) showToast(res.errors[0].message);
              else showToast('Anonymous question sent to your recipient.');
            }}
            onReplyToSanta={async (body) => {
              if (!rawSantaAuthorUserId) {
                showToast(
                  'Wait until your Secret Santa sends a question first so your reply routes anonymously.'
                );
                return;
              }
              const res = await client.models.QaMessage.create({
                groupId,
                assignmentId: currentAssignment?.id ?? 'inbound',
                senderRole: 'RECIPIENT',
                visibleToUserId: rawSantaAuthorUserId,
                authorUserId: user.userId,
                body,
              });
              if (res.errors?.length) showToast(res.errors[0].message);
              else showToast('Reply sent anonymously to your Secret Santa.');
            }}
          />
        )}

        {activeTab === 'aws' && <AwsArchitectureTab />}
      </main>

      <MobileBottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        unreadQaCount={0}
      />

      <WishlistModal
        open={wishlistModalOpen}
        onClose={() => setWishlistModalOpen(false)}
        onAdd={async (item) => {
          const res = await client.models.WishlistItem.create({
            groupId,
            memberId: currentMember.id,
            userId: user.userId,
            title: item.title,
            priceInr: item.priceInr,
            note: item.note,
          });
          if (res.errors?.length) showToast(res.errors[0].message);
          else showToast(`Added "${item.title}" to your wishlist.`);
        }}
      />

      <InviteModal
        open={inviteModalOpen}
        inviteCode={groupMeta.inviteCode}
        onClose={() => setInviteModalOpen(false)}
      />

      <SettingsModal
        key={`${currentMember.id}-${settingsModalOpen}`}
        open={settingsModalOpen}
        member={currentMember}
        onClose={() => setSettingsModalOpen(false)}
        onSave={async (updates) => {
          const res = await client.models.Member.update({
            id: currentMember.id,
            displayName: updates.displayName,
            city: updates.city,
            pinCode: updates.pinCode,
            fullAddress: updates.fullAddress,
          });
          if (res.errors?.length) showToast(res.errors[0].message);
          else showToast('Profile settings updated.');
        }}
      />

      <ResetOrSignOutModal
        isLiveAws
        open={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        onConfirmReset={() => {
          void signOutUser().then(() => router.push('/login'));
        }}
      />
    </div>
  );
}

export default function Home() {
  const router = useRouter();
  const { isConfigured, loading, user } = useAuth();

  useEffect(() => {
    if (isConfigured && !loading && !user) {
      router.replace('/login');
    }
  }, [isConfigured, loading, user, router]);

  if (!isConfigured) {
    return <DemoExchangeShell />;
  }

  if (loading || !user) {
    return (
      <main className="flex flex-1 items-center justify-center p-8 text-sm text-stoneMuted">
        Checking Cognito session...
      </main>
    );
  }

  return <LiveAmplifyExchangeShell />;
}
