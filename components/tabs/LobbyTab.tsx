'use client';

import { useState } from 'react';
import { formatInr, getInitials } from '@/lib/demo-data';
import type { DemoMember, ExclusionPair, ExchangeState } from '@/lib/types';
import { useAmbient } from '../layout/AmbientCanvases';

interface LobbyTabProps {
  state: ExchangeState;
  currentMember: DemoMember;
  drawBusy?: boolean;
  isLiveAws?: boolean;
  onOpenInvite: () => void;
  onRunDraw: () => void;
  onResetDraw: () => void;
  onRepairDropout?: (memberId: string) => void;
  onAddExclusion: (fromMemberId: string, toMemberId: string) => void;
  onDeleteExclusion: (exclusionId: string) => void;
  onToggleChainRepairDemo: () => void;
}

export function LobbyTab({
  state,
  currentMember,
  drawBusy = false,
  isLiveAws = false,
  onOpenInvite,
  onRunDraw,
  onResetDraw,
  onRepairDropout,
  onAddExclusion,
  onDeleteExclusion,
  onToggleChainRepairDemo,
}: LobbyTabProps) {
  const { showToast } = useAmbient();
  const activeMembers = state.members.filter((m) => m.isActive);
  const [exFrom, setExFrom] = useState(activeMembers[0]?.id ?? '');
  const [exTo, setExTo] = useState(activeMembers[1]?.id ?? '');

  const isHost = currentMember.role === 'HOST';
  const uniqueCities = new Set(activeMembers.map((m) => m.city)).size;

  const copyInviteCode = async () => {
    try {
      await navigator.clipboard.writeText(state.inviteCode);
    } catch {
      // Fallback ignored; still display confirmation toast
    }
    showToast(`Copied ${state.inviteCode}! Share on WhatsApp.`);
  };

  const memberNameById = (id: string) =>
    state.members.find((m) => m.id === id)?.displayName.split(' ')[0] ?? id;

  const handleAddPair = () => {
    if (!exFrom || !exTo) return;
    if (exFrom === exTo) {
      showToast('Select two different participants for an exclusion rule.');
      return;
    }
    onAddExclusion(exFrom, exTo);
  };

  return (
    <div className="space-y-6">
      {/* Festive Hero Banner */}
      <section className="relative flex min-h-[220px] flex-col justify-between overflow-hidden rounded-3xl border border-warmBorder bg-[#0F2A1A] p-6 text-white shadow-sm sm:min-h-[240px] sm:p-8">
        {/* Festive Christmas tree & winter sky SVG backdrop */}
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full opacity-30"
          preserveAspectRatio="xMidYMid slice"
          viewBox="0 0 800 320"
          aria-hidden="true"
        >
          <circle cx="690" cy="70" r="36" fill="#FBF6EA" opacity="0.22" />
          <polygon points="620,320 675,150 730,320" fill="#1E5631" />
          <polygon points="635,235 675,120 715,235" fill="#236B3B" />
          <polygon points="710,320 755,180 800,320" fill="#164024" />
          <circle cx="675" cy="115" r="5" fill="#C49A45" />
          <circle cx="660" cy="215" r="4" fill="#F07B7B" />
          <circle cx="690" cy="250" r="4" fill="#FBF6EA" />
        </svg>
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#0F2A1A]/90 via-[#1E5631]/60 to-[#B22222]/30"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur-sm">
            {state.exchangeDateLabel}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold backdrop-blur-sm ${
              state.status === 'DRAWN'
                ? 'bg-crimson text-white'
                : 'bg-[#1E5631]/85 text-[#EDF5F0]'
            }`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            {state.status === 'DRAWN' ? 'Draw Complete' : 'Lobby Open'}
          </span>
        </div>

        <div className="relative z-10 mt-6 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-serif text-2xl font-semibold tracking-tight text-white sm:text-4xl">
              {state.groupName}
            </h1>
            <p className="mt-1.5 max-w-xl text-sm text-white/80">
              Zero-Peek Privacy guaranteed by Cognito row-level rules. Not even
              the host can see anyone else&apos;s Secret Santa match.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={copyInviteCode}
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2.5 font-mono text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
            >
              <span>{state.inviteCode}</span>
              <svg
                className="h-3.5 w-3.5 opacity-85"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
              </svg>
            </button>

            <button
              type="button"
              onClick={onOpenInvite}
              className="inline-flex items-center gap-1.5 rounded-xl bg-crimson px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-crimsonHover"
            >
              + Invite Friend
            </button>
          </div>
        </div>
      </section>

      {/* 4-Stat Bar */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-warmBorder bg-white p-4">
          <div className="text-xs font-medium text-stoneMuted">Participants</div>
          <div className="mt-1 font-serif text-2xl font-semibold text-ink">
            {activeMembers.length}
          </div>
          <div className="mt-1 text-xs text-stoneMuted">
            {uniqueCities} cities connected
          </div>
        </div>

        <div className="rounded-2xl border border-warmBorder bg-white p-4">
          <div className="text-xs font-medium text-stoneMuted">Budget Cap</div>
          <div className="mt-1 font-serif text-2xl font-semibold text-ink">
            {formatInr(state.budgetInr)}
          </div>
          <div className="mt-1 text-xs text-stoneMuted">Per gift exchange</div>
        </div>

        <div className="rounded-2xl border border-warmBorder bg-white p-4">
          <div className="text-xs font-medium text-stoneMuted">Exclusions</div>
          <div className="mt-1 font-serif text-2xl font-semibold text-ink">
            {state.exclusions.length}
          </div>
          <div className="mt-1 text-xs text-stoneMuted">Off-limits pairs</div>
        </div>

        <div className="rounded-2xl border border-warmBorder bg-white p-4">
          <div className="text-xs font-medium text-stoneMuted">Draw Status</div>
          <div className="mt-1 font-serif text-2xl font-semibold text-ink">
            {state.status === 'DRAWN' ? 'Drawn' : 'Open'}
          </div>
          <div className="mt-1 text-xs text-stoneMuted">
            {state.status === 'DRAWN'
              ? 'Encrypted in DynamoDB'
              : 'Ready to run Lambda'}
          </div>
        </div>
      </section>

      {/* Participants Table + Right Sidebar */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Participants Table */}
        <section className="overflow-hidden rounded-2xl border border-warmBorder bg-white lg:col-span-2">
          <div className="stationery-stripe" />
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-warmBorder px-5 py-4">
            <div>
              <h2 className="font-serif text-lg font-semibold text-ink">
                Exchange Participants
              </h2>
              <p className="text-xs text-stoneMuted">
                Wishlist readiness and encrypted assignment status across cities
              </p>
            </div>

            {isHost && (
              <div className="flex flex-wrap items-center gap-2">
                {state.status === 'DRAWN' && !isLiveAws && (
                  <button
                    type="button"
                    onClick={onResetDraw}
                    disabled={drawBusy}
                    className="rounded-xl border border-warmBorder bg-parchment px-3 py-2 text-xs font-semibold text-ink transition hover:border-crimson/30 disabled:opacity-50"
                  >
                    Reset Draw
                  </button>
                )}
                <button
                  type="button"
                  onClick={onRunDraw}
                  disabled={drawBusy}
                  className="rounded-xl bg-crimson px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-crimsonHover disabled:opacity-50"
                >
                  {drawBusy
                    ? 'Running Lambda...'
                    : state.status === 'DRAWN'
                      ? 'Re-run Secret Santa Draw'
                      : 'Run Secret Santa Draw'}
                </button>
              </div>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-warmBorder bg-parchment text-xs font-semibold text-stoneMuted">
                  <th className="px-5 py-3">Member</th>
                  <th className="px-4 py-3">City</th>
                  <th className="px-4 py-3">Wishlist</th>
                  <th className="px-5 py-3 text-right">Assignment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-warmBorder">
                {activeMembers.map((member) => {
                  const wishCount = state.wishlists.filter(
                    (w) => w.memberId === member.id
                  ).length;
                  const isSelf = member.id === currentMember.id;
                  return (
                    <tr key={member.id} className="hover:bg-parchment/60">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-crimsonSoft text-xs font-bold text-crimson">
                            {getInitials(member.displayName)}
                          </span>
                          <div>
                            <div className="font-semibold text-ink">
                              {member.displayName}
                              {isSelf && (
                                <span className="ml-1.5 text-[11px] font-medium text-stoneMuted">
                                  (You)
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-stoneMuted">
                              {member.role === 'HOST' ? 'Host' : 'Member'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-ink">
                        {member.city}
                      </td>
                      <td className="px-4 py-3.5">
                        {wishCount > 0 ? (
                          <span className="inline-flex rounded-full bg-pineSoft px-2.5 py-0.5 text-xs font-semibold text-pine">
                            {wishCount} {wishCount === 1 ? 'item' : 'items'}
                          </span>
                        ) : (
                          <span className="inline-flex rounded-full bg-goldSoft px-2.5 py-0.5 text-xs font-semibold text-gold">
                            Empty
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          {state.status === 'DRAWN' ? (
                            <span className="inline-flex rounded-full bg-crimsonSoft px-2.5 py-0.5 text-xs font-semibold text-crimson">
                              Assigned · Hidden
                            </span>
                          ) : (
                            <span className="inline-flex rounded-full bg-parchment px-2.5 py-0.5 text-xs font-medium text-stoneMuted">
                              Waiting
                            </span>
                          )}
                          {isLiveAws &&
                            isHost &&
                            state.status === 'DRAWN' &&
                            !isSelf &&
                            onRepairDropout && (
                              <button
                                type="button"
                                onClick={() => onRepairDropout(member.id)}
                                className="rounded-lg border border-warmBorder px-2 py-1 text-[11px] font-semibold text-stoneMuted transition hover:border-crimson/30 hover:text-crimson"
                              >
                                Dropout
                              </button>
                            )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right Column: Exclusion Rules + Chain Repair Demo */}
        <div className="space-y-6">
          {/* Exclusion Rules Card */}
          <section className="rounded-2xl border border-warmBorder bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-base font-semibold text-ink">
                Exclusion Rules
              </h2>
              <span className="rounded-full bg-parchment px-2.5 py-0.5 text-xs font-semibold text-stoneMuted">
                {state.exclusions.length} active
              </span>
            </div>
            <p className="mt-1 text-xs text-stoneMuted">
              Partners, roommates, or siblings who shouldn&apos;t draw each
              other.
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              {state.exclusions.length === 0 ? (
                <span className="text-xs text-stoneMuted">
                  No exclusion pairs added yet.
                </span>
              ) : (
                state.exclusions.map((ex: ExclusionPair) => (
                  <span
                    key={ex.id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-warmBorder bg-parchment px-3 py-1 text-xs font-medium text-ink"
                  >
                    <span>
                      {memberNameById(ex.fromMemberId)} ×{' '}
                      {memberNameById(ex.toMemberId)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteExclusion(ex.id)}
                      aria-label="Remove exclusion rule"
                      className="ml-0.5 text-stoneMuted transition hover:text-crimson"
                    >
                      ×
                    </button>
                  </span>
                ))
              )}
            </div>

            <div className="mt-4 space-y-2.5 border-t border-warmBorder pt-4">
              <div className="grid grid-cols-2 gap-2">
                <select
                  aria-label="First member in exclusion"
                  value={exFrom}
                  onChange={(e) => setExFrom(e.target.value)}
                  className="w-full rounded-xl border border-warmBorder bg-parchment px-2.5 py-2 text-xs font-medium text-ink outline-none focus:border-crimson"
                >
                  {activeMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.displayName}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Second member in exclusion"
                  value={exTo}
                  onChange={(e) => setExTo(e.target.value)}
                  className="w-full rounded-xl border border-warmBorder bg-parchment px-2.5 py-2 text-xs font-medium text-ink outline-none focus:border-crimson"
                >
                  {activeMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.displayName}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={handleAddPair}
                className="w-full rounded-xl border border-warmBorder bg-parchment px-3 py-2 text-xs font-semibold text-ink transition hover:border-crimson/30"
              >
                + Add Off-Limits Pair
              </button>
            </div>
          </section>

          {/* Chain Repair Demo Card */}
          <section className="rounded-2xl border border-warmBorder bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-serif text-base font-semibold text-ink">
                Chain Repair Demo
              </h2>
              <span className="rounded-full bg-pineSoft px-2.5 py-0.5 text-[11px] font-semibold text-pine">
                Lambda
              </span>
            </div>
            <p className="mt-1 text-xs text-stoneMuted">
              Zero-Leak Late Dropout Recovery splices only the affected giver.
            </p>

            <div className="mt-3 rounded-xl border border-warmBorder bg-parchment p-3 font-mono text-xs text-ink">
              {state.chainRepairDemoDropped ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-pine">Aarav</span>
                  <span className="text-pine">→→→</span>
                  <span className="line-through opacity-50">Rohan</span>
                  <span className="text-pine">→</span>
                  <span className="font-semibold text-pine">Priya</span>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span>Aarav</span>
                  <span className="text-stoneMuted">→</span>
                  <span className="font-semibold text-crimson">Rohan</span>
                  <span className="text-stoneMuted">→</span>
                  <span>Priya</span>
                </div>
              )}
            </div>

            {state.chainRepairDemoDropped && (
              <div className="mt-3 rounded-xl bg-pineSoft px-3 py-2 text-xs font-medium text-pine">
                Repaired! Only Aarav was notified. Zero other matches reset.
              </div>
            )}

            <button
              type="button"
              onClick={onToggleChainRepairDemo}
              className="mt-3 w-full rounded-xl bg-pine px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-pineHover"
            >
              {state.chainRepairDemoDropped
                ? 'Restore Chain'
                : 'Simulate Late Dropout'}
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
