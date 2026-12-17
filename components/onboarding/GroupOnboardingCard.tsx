'use client';

import { useState } from 'react';
import type { AuthSessionUser } from '@/app/providers';
import { useAmbient } from '@/components/layout/AmbientCanvases';
import { getAmplifyDataClient } from '@/lib/amplify-client';

interface GroupOnboardingCardProps {
  user: AuthSessionUser;
  onCompleted: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `SANTA-2026-${suffix}`;
}

export function GroupOnboardingCard({
  user,
  onCompleted,
  onSignOut,
}: GroupOnboardingCardProps) {
  const { showToast } = useAmbient();
  const [tab, setTab] = useState<'create' | 'join'>('create');
  const [groupName, setGroupName] = useState('Winter Crew Gift Exchange');
  const [inviteCodeInput, setInviteCodeInput] = useState('SANTA-2026-IN');
  const [displayName, setDisplayName] = useState(user.givenName ?? '');
  const [city, setCity] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [fullAddress, setFullAddress] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim() || !city.trim()) return;
    setBusy(true);
    setErrorMsg(null);

    try {
      const client = getAmplifyDataClient();

      if (tab === 'create') {
        const inviteCode = generateInviteCode();
        const groupRes = await client.models.Group.create({
          name: groupName.trim() || 'Winter Crew Gift Exchange',
          inviteCode,
          budgetInr: 1000,
          exchangeDate: '2026-12-24',
          hostUserId: user.userId,
          status: 'OPEN',
        });
        if (groupRes.errors?.length || !groupRes.data) {
          throw new Error(
            groupRes.errors?.[0]?.message ?? 'Could not create group.'
          );
        }

        const memberRes = await client.models.Member.create({
          groupId: groupRes.data.id,
          userId: user.userId,
          displayName: displayName.trim(),
          email: user.email,
          city: city.trim(),
          pinCode: pinCode.trim() || undefined,
          fullAddress: fullAddress.trim() || undefined,
          role: 'HOST',
          isActive: true,
        });
        if (memberRes.errors?.length) {
          throw new Error(memberRes.errors[0].message);
        }
        showToast(`Created group! Invite code: ${inviteCode}`);
      } else {
        const normalizedCode = inviteCodeInput.trim().toUpperCase();
        const groupsRes = await client.models.Group.list({
          filter: { inviteCode: { eq: normalizedCode } },
        });
        if (groupsRes.errors?.length) {
          throw new Error(groupsRes.errors[0].message);
        }
        const targetGroup = groupsRes.data[0];
        if (!targetGroup) {
          throw new Error(`No group found for invite code "${normalizedCode}".`);
        }

        const memberRes = await client.models.Member.create({
          groupId: targetGroup.id,
          userId: user.userId,
          displayName: displayName.trim(),
          email: user.email,
          city: city.trim(),
          pinCode: pinCode.trim() || undefined,
          fullAddress: fullAddress.trim() || undefined,
          role: 'MEMBER',
          isActive: true,
        });
        if (memberRes.errors?.length) {
          throw new Error(memberRes.errors[0].message);
        }
        showToast(`Joined ${targetGroup.name}!`);
      }

      await onCompleted();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to complete onboarding.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-warmBorder bg-white shadow-xl">
        <div className="stationery-stripe" />
        <div className="p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="inline-flex rounded-full bg-pineSoft px-3 py-1 text-xs font-semibold text-pine">
                Signed in as {user.email}
              </span>
              <h1 className="mt-3 font-serif text-2xl font-semibold text-ink">
                Join or Start Your Exchange
              </h1>
              <p className="mt-1 text-xs text-stoneMuted">
                Create a new multi-city Secret Santa lobby or join an existing
                group with your invite code.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="shrink-0 rounded-xl border border-warmBorder px-3 py-1.5 text-xs font-semibold text-crimson hover:bg-crimsonSoft"
            >
              Sign Out
            </button>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl bg-parchment p-1">
            <button
              type="button"
              onClick={() => setTab('create')}
              className={`rounded-lg py-2 text-xs font-semibold transition ${
                tab === 'create'
                  ? 'bg-white text-ink shadow-xs'
                  : 'text-stoneMuted hover:text-ink'
              }`}
            >
              Create Exchange Group
            </button>
            <button
              type="button"
              onClick={() => setTab('join')}
              className={`rounded-lg py-2 text-xs font-semibold transition ${
                tab === 'join'
                  ? 'bg-white text-ink shadow-xs'
                  : 'text-stoneMuted hover:text-ink'
              }`}
            >
              Join with Invite Code
            </button>
          </div>

          {errorMsg && (
            <div className="mt-4 rounded-xl bg-crimsonSoft px-3.5 py-2.5 text-xs font-medium text-crimson">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
            {tab === 'create' ? (
              <div>
                <label className="block text-xs font-semibold text-ink">
                  Group Name
                </label>
                <input
                  type="text"
                  required
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-warmBorder bg-parchment px-3.5 py-2 text-sm text-ink outline-none focus:border-crimson"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-ink">
                  Invite Code
                </label>
                <input
                  type="text"
                  required
                  value={inviteCodeInput}
                  onChange={(e) => setInviteCodeInput(e.target.value)}
                  placeholder="SANTA-2026-IN"
                  className="mt-1 w-full rounded-xl border border-warmBorder bg-parchment px-3.5 py-2 font-mono text-sm uppercase text-ink outline-none focus:border-crimson"
                />
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-ink">
                  Your Display Name
                </label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Priya Nair"
                  className="mt-1 w-full rounded-xl border border-warmBorder bg-parchment px-3.5 py-2 text-sm text-ink outline-none focus:border-crimson"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink">
                  City
                </label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Bengaluru"
                  className="mt-1 w-full rounded-xl border border-warmBorder bg-parchment px-3.5 py-2 text-sm text-ink outline-none focus:border-crimson"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-ink">
                  PIN Code
                </label>
                <input
                  type="text"
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value)}
                  placeholder="560038"
                  className="mt-1 w-full rounded-xl border border-warmBorder bg-parchment px-3.5 py-2 text-sm text-ink outline-none focus:border-crimson"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-ink">
                  Delivery Address (Private until reveal)
                </label>
                <input
                  type="text"
                  value={fullAddress}
                  onChange={(e) => setFullAddress(e.target.value)}
                  placeholder="108, 12th Main Road, Indiranagar"
                  className="mt-1 w-full rounded-xl border border-warmBorder bg-parchment px-3.5 py-2 text-sm text-ink outline-none focus:border-crimson"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-crimson px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-crimsonHover disabled:opacity-50"
            >
              {busy
                ? 'Setting up...'
                : tab === 'create'
                  ? 'Create Group & Enter Lobby'
                  : 'Join Group'}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
