'use client';

import { useState } from 'react';
import { formatInr, getInitials } from '@/lib/demo-data';
import type {
  DemoAssignment,
  DemoMember,
  GiftStatus,
  WishlistEntry,
} from '@/lib/types';
import { useAmbient } from '../layout/AmbientCanvases';

interface MatchRevealTabProps {
  drawComplete: boolean;
  assignment: DemoAssignment | null;
  receiver: DemoMember | null;
  receiverWishlist: WishlistEntry[];
  budgetInr: number;
  isHost: boolean;
  onGoToLobby: () => void;
  onRevealEnvelope: (assignmentId: string) => void;
  onUpdateGiftStatus: (assignmentId: string, status: GiftStatus) => void;
}

const GIFT_STEPS: Array<{ status: GiftStatus; label: string; pct: number }> = [
  { status: 'PENDING', label: 'Pending', pct: 25 },
  { status: 'ORDERED', label: 'Ordered', pct: 50 },
  { status: 'SHIPPED', label: 'Shipped', pct: 75 },
  { status: 'DELIVERED', label: 'Delivered', pct: 100 },
];

export function MatchRevealTab({
  drawComplete,
  assignment,
  receiver,
  receiverWishlist,
  budgetInr,
  isHost,
  onGoToLobby,
  onRevealEnvelope,
  onUpdateGiftStatus,
}: MatchRevealTabProps) {
  const { fireConfetti, showToast } = useAmbient();
  const [sealBreaking, setSealBreaking] = useState(false);
  const [showFullAddress, setShowFullAddress] = useState(false);

  // State 1: Draw Not Run Yet
  if (!drawComplete || !assignment || !receiver) {
    return (
      <div className="mx-auto max-w-xl overflow-hidden rounded-3xl border border-warmBorder bg-white text-center">
        <div className="stationery-stripe" />
        <div className="p-8 sm:p-10">
          <span className="inline-flex rounded-full bg-goldSoft px-3 py-1 text-xs font-semibold text-gold">
            Draw Not Run Yet
          </span>
          <h1 className="mt-4 font-serif text-2xl font-semibold text-ink">
            Your Secret Santa envelope is waiting
          </h1>
          <p className="mt-2 text-sm text-stoneMuted">
            {isHost
              ? 'Head to Overview & Lobby and click Run Secret Santa Draw to generate Cognito-isolated matches.'
              : 'Once the host runs the Secret Santa draw, your sealed match card will appear right here.'}
          </p>
          <button
            type="button"
            onClick={onGoToLobby}
            className="mt-6 rounded-xl bg-crimson px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-crimsonHover"
          >
            Back to Lobby
          </button>
        </div>
      </div>
    );
  }

  // State 2: Sealed Envelope
  if (!assignment.revealed) {
    const handleSealClick = () => {
      if (sealBreaking) return;
      setSealBreaking(true);
      fireConfetti();
      window.setTimeout(() => {
        onRevealEnvelope(assignment.id);
        setSealBreaking(false);
      }, 420);
    };

    return (
      <div className="mx-auto max-w-xl overflow-hidden rounded-3xl border border-warmBorder bg-white text-center shadow-sm">
        <div className="stationery-stripe" />
        <div className="p-8 sm:p-12">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-pineSoft px-3 py-1 text-xs font-semibold text-pine">
            Cognito Zero-Peek Protected
          </span>

          <h1 className="mt-4 font-serif text-2xl font-semibold text-ink sm:text-3xl">
            Your Sealed Match Is Ready
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-stoneMuted">
            Only your authenticated session can decrypt this record. Tap the
            crimson wax seal to reveal who you&apos;re gifting.
          </p>

          <div className="my-8 flex justify-center">
            <button
              id="waxSealBtn"
              type="button"
              onClick={handleSealClick}
              aria-label="Break wax seal to reveal match"
              className={`flex h-24 w-24 items-center justify-center rounded-full border-4 border-white/40 bg-crimson text-white shadow-xl transition hover:scale-105 hover:bg-crimsonHover ${
                sealBreaking ? 'seal-breaking' : ''
              }`}
            >
              <span className="text-center">
                <span className="block font-serif text-xl font-bold leading-none">
                  SS
                </span>
                <span className="mt-1 block text-[10px] font-semibold uppercase tracking-widest opacity-85">
                  Tap Seal
                </span>
              </span>
            </button>
          </div>

          <p className="text-xs text-stoneMuted">
            Budget cap: <strong className="text-ink">{formatInr(budgetInr)}</strong>
          </p>
        </div>
      </div>
    );
  }

  // State 3: Revealed Match Card
  const currentStep =
    GIFT_STEPS.find((s) => s.status === assignment.giftStatus) ?? GIFT_STEPS[0];

  return (
    <div id="revealedMatchCard" className="animate-slide-up space-y-6">
      <div className="overflow-hidden rounded-3xl border border-warmBorder bg-white shadow-sm">
        <div className="stationery-stripe" />
        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-crimsonSoft font-serif text-xl font-bold text-crimson">
                {getInitials(receiver.displayName)}
              </span>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-pine">
                  You Are Secret Santa For
                </div>
                <h1 className="font-serif text-2xl font-semibold text-ink sm:text-3xl">
                  {receiver.displayName}
                </h1>
                <p className="text-xs text-stoneMuted">
                  {receiver.city} · PIN {receiver.pinCode}
                </p>
              </div>
            </div>

            <span className="rounded-full bg-pineSoft px-3 py-1 text-xs font-semibold text-pine">
              Budget Cap: {formatInr(budgetInr)}
            </span>
          </div>

          {/* Privacy-Masked Shipping Address */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-warmBorder bg-parchment p-4">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-stoneMuted">
                Privacy-Masked Shipping Address
              </div>
              <div className="mt-1 font-mono text-xs font-medium text-ink sm:text-sm">
                {showFullAddress ? receiver.fullAddress : receiver.maskedAddress}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowFullAddress((v) => !v)}
              className="rounded-xl border border-warmBorder bg-white px-3.5 py-1.5 text-xs font-semibold text-ink transition hover:border-crimson/30"
            >
              {showFullAddress ? 'Hide' : 'Reveal'}
            </button>
          </div>

          {/* Optimistic Gift Status Stepper */}
          <div className="mt-6 rounded-2xl border border-warmBorder bg-parchment p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-ink">
                Gift Delivery Progress
              </div>
              <div className="text-xs text-stoneMuted">
                {assignment.updatedAtLabel} · {currentStep.pct}%
              </div>
            </div>

            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white">
              <div
                className="h-full rounded-full bg-pine transition-all duration-300"
                style={{ width: `${currentStep.pct}%` }}
              />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {GIFT_STEPS.map((step) => {
                const isActive = step.status === assignment.giftStatus;
                return (
                  <button
                    key={step.status}
                    type="button"
                    onClick={() => {
                      onUpdateGiftStatus(assignment.id, step.status);
                      showToast(`Gift status updated to ${step.label}`);
                    }}
                    className={`rounded-xl px-3 py-2 text-xs font-semibold transition ${
                      isActive
                        ? 'bg-pineSoft text-pine ring-1 ring-pine/30'
                        : 'border border-warmBorder bg-white text-stoneMuted hover:text-ink'
                    }`}
                  >
                    {step.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Recipient Wishlist */}
      <section className="rounded-2xl border border-warmBorder bg-white p-6">
        <h2 className="font-serif text-lg font-semibold text-ink">
          {receiver.displayName}&apos;s Wishlist
        </h2>
        <p className="mt-1 text-xs text-stoneMuted">
          Pick an idea below or surprise them with something thoughtful.
        </p>

        {receiverWishlist.length === 0 ? (
          <div className="mt-4 rounded-xl bg-goldSoft px-4 py-3 text-xs font-medium text-gold">
            {receiver.displayName} hasn&apos;t added wishlist items yet—use
            Anonymous Q&amp;A to ask for hints!
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {receiverWishlist.map((item) => {
              const overBudget = item.priceInr > budgetInr;
              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-warmBorder bg-parchment p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-semibold text-ink">{item.title}</div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        overBudget
                          ? 'bg-crimsonSoft text-crimson'
                          : 'bg-pineSoft text-pine'
                      }`}
                    >
                      {formatInr(item.priceInr)}
                    </span>
                  </div>
                  {item.note && (
                    <p className="mt-1 text-xs text-stoneMuted">{item.note}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
