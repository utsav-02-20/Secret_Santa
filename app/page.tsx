'use client';

import { useState } from 'react';
import { solveConstrainedDraw } from '@/amplify/functions/santa-engine/solver';
import { AmbientProvider, useAmbient } from '@/components/layout/AmbientCanvases';
import { DesktopNav } from '@/components/layout/DesktopNav';
import { Header } from '@/components/layout/Header';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { InviteModal } from '@/components/modals/InviteModal';
import { ResetOrSignOutModal } from '@/components/modals/ResetOrSignOutModal';
import { SettingsModal } from '@/components/modals/SettingsModal';
import { WishlistModal } from '@/components/modals/WishlistModal';
import { AwsArchitectureTab } from '@/components/tabs/AwsArchitectureTab';
import { LobbyTab } from '@/components/tabs/LobbyTab';
import { MatchRevealTab } from '@/components/tabs/MatchRevealTab';
import { QaTab } from '@/components/tabs/QaTab';
import { WishlistTab } from '@/components/tabs/WishlistTab';
import { INITIAL_DEMO_STATE } from '@/lib/demo-data';
import type { ExchangeState, GiftStatus, TabId } from '@/lib/types';

function SecretSantaShell() {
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

  // Outbound thread: messages between currentMember (as Santa) and their matchedReceiver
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

  // Inbound thread: messages sent to currentMember by their Secret Santa + replies
  const inboundMessages = state.qaMessages.filter(
    (msg) =>
      (msg.toMemberId === currentMember.id && msg.senderRole === 'SANTA') ||
      (msg.fromMemberId === currentMember.id && msg.senderRole === 'RECIPIENT')
  );

  const unreadQaCount = state.qaMessages.filter(
    (msg) =>
      msg.unread &&
      ((msg.toMemberId === currentMember.id && msg.senderRole === 'SANTA') ||
        (msg.toMemberId === currentMember.id &&
          msg.senderRole === 'RECIPIENT'))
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
      const message =
        err instanceof Error ? err.message : 'Unable to run draw';
      showToast(message);
    }
  };

  const handleResetDraw = () => {
    setState((prev) => ({
      ...prev,
      status: 'OPEN',
      assignments: [],
    }));
    showToast('Draw cleared. Lobby is open again.');
  };

  const handleAddExclusion = (fromMemberId: string, toMemberId: string) => {
    const exists = state.exclusions.some(
      (ex) =>
        (ex.fromMemberId === fromMemberId && ex.toMemberId === toMemberId) ||
        (ex.fromMemberId === toMemberId && ex.toMemberId === fromMemberId)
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
  };

  const handleDeleteExclusion = (exclusionId: string) => {
    setState((prev) => ({
      ...prev,
      exclusions: prev.exclusions.filter((ex) => ex.id !== exclusionId),
    }));
    showToast('Exclusion pair removed.');
  };

  const handleAddWishlistItem = (item: {
    title: string;
    priceInr: number;
    note?: string;
  }) => {
    setState((prev) => ({
      ...prev,
      wishlists: [
        {
          id: `w-${Date.now()}`,
          memberId: currentMember.id,
          ...item,
        },
        ...prev.wishlists,
      ],
    }));
    showToast(`Added "${item.title}" to your wishlist.`);
  };

  const handleDeleteWishlistItem = (itemId: string) => {
    setState((prev) => ({
      ...prev,
      wishlists: prev.wishlists.filter((w) => w.id !== itemId),
    }));
    showToast('Wishlist item removed.');
  };

  const handleRevealEnvelope = (assignmentId: string) => {
    setState((prev) => ({
      ...prev,
      assignments: prev.assignments.map((a) =>
        a.id === assignmentId
          ? { ...a, revealed: true, updatedAtLabel: 'Envelope opened' }
          : a
      ),
    }));
  };

  const handleUpdateGiftStatus = (
    assignmentId: string,
    giftStatus: GiftStatus
  ) => {
    setState((prev) => ({
      ...prev,
      assignments: prev.assignments.map((a) =>
        a.id === assignmentId
          ? { ...a, giftStatus, updatedAtLabel: 'Updated just now' }
          : a
      ),
    }));
  };

  const handleSendToRecipient = (body: string) => {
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
  };

  const handleReplyToSanta = (body: string) => {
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
  };

  const handleSaveSettings = (updates: {
    displayName: string;
    city: string;
    pinCode: string;
    fullAddress: string;
  }) => {
    setState((prev) => ({
      ...prev,
      members: prev.members.map((m) =>
        m.id === currentMember.id
          ? {
              ...m,
              ...updates,
              maskedAddress: `••• •••••••, ${updates.city} ${updates.pinCode}`.trim(),
            }
          : m
      ),
    }));
    showToast('Profile settings updated.');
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
            onResetDraw={handleResetDraw}
            onAddExclusion={handleAddExclusion}
            onDeleteExclusion={handleDeleteExclusion}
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
            onDeleteItem={handleDeleteWishlistItem}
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
            onRevealEnvelope={handleRevealEnvelope}
            onUpdateGiftStatus={handleUpdateGiftStatus}
          />
        )}

        {activeTab === 'qa' && (
          <QaTab
            currentMember={currentMember}
            receiver={matchedReceiver}
            outboundMessages={outboundMessages}
            inboundMessages={inboundMessages}
            onSendToRecipient={handleSendToRecipient}
            onReplyToSanta={handleReplyToSanta}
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
        onAdd={handleAddWishlistItem}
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
        onSave={handleSaveSettings}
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

export default function Home() {
  return (
    <AmbientProvider>
      <SecretSantaShell />
    </AmbientProvider>
  );
}
