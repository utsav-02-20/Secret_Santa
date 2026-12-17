'use client';

import { useState } from 'react';
import type { DemoMember } from '@/lib/types';

interface SettingsModalProps {
  open: boolean;
  member: DemoMember;
  onClose: () => void;
  onSave: (updates: {
    displayName: string;
    city: string;
    pinCode: string;
    fullAddress: string;
  }) => void;
}

export function SettingsModal({
  open,
  member,
  onClose,
  onSave,
}: SettingsModalProps) {
  const [displayName, setDisplayName] = useState(member.displayName);
  const [city, setCity] = useState(member.city);
  const [pinCode, setPinCode] = useState(member.pinCode);
  const [fullAddress, setFullAddress] = useState(member.fullAddress);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim() || !city.trim()) return;
    onSave({
      displayName: displayName.trim(),
      city: city.trim(),
      pinCode: pinCode.trim(),
      fullAddress: fullAddress.trim(),
    });
    onClose();
  };

  return (
    <div
      id="settingsModal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settingsModalTitle"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-slide-up w-full max-w-md overflow-hidden rounded-3xl border border-warmBorder bg-white shadow-2xl">
        <div className="stationery-stripe" />
        <form onSubmit={handleSubmit} className="p-6">
          <div className="flex items-center justify-between">
            <h2
              id="settingsModalTitle"
              className="font-serif text-xl font-semibold text-ink"
            >
              Profile &amp; Settings
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="rounded-lg px-2 py-1 text-lg text-stoneMuted hover:text-ink"
            >
              ×
            </button>
          </div>

          <div className="mt-4 space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-ink">
                Display Name
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-warmBorder bg-parchment px-3.5 py-2 text-sm text-ink outline-none focus:border-crimson"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-ink">
                  City
                </label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-warmBorder bg-parchment px-3.5 py-2 text-sm text-ink outline-none focus:border-crimson"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink">
                  PIN Code
                </label>
                <input
                  type="text"
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-warmBorder bg-parchment px-3.5 py-2 text-sm text-ink outline-none focus:border-crimson"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink">
                Delivery Address (Hidden until match reveal)
              </label>
              <textarea
                rows={2}
                value={fullAddress}
                onChange={(e) => setFullAddress(e.target.value)}
                className="mt-1 w-full rounded-xl border border-warmBorder bg-parchment px-3.5 py-2 text-sm text-ink outline-none focus:border-crimson"
              />
            </div>
          </div>

          <div className="mt-6 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-warmBorder bg-parchment px-4 py-2 text-xs font-semibold text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-crimson px-4 py-2 text-xs font-semibold text-white transition hover:bg-crimsonHover"
            >
              Save Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
