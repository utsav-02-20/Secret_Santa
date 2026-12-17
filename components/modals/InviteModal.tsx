'use client';

import { useAmbient } from '../layout/AmbientCanvases';

interface InviteModalProps {
  open: boolean;
  inviteCode: string;
  onClose: () => void;
}

export function InviteModal({ open, inviteCode, onClose }: InviteModalProps) {
  const { showToast } = useAmbient();

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(inviteCode);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
    showToast(`Copied ${inviteCode}! Share on WhatsApp.`);
  };

  return (
    <div
      id="inviteModal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inviteModalTitle"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-slide-up w-full max-w-md overflow-hidden rounded-3xl border border-warmBorder bg-white shadow-2xl">
        <div className="stationery-stripe" />
        <div className="p-6">
          <div className="flex items-center justify-between">
            <h2
              id="inviteModalTitle"
              className="font-serif text-xl font-semibold text-ink"
            >
              Invite Friends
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

          <p className="mt-2 text-xs leading-relaxed text-stoneMuted">
            Share this group code on WhatsApp so friends across India can join
            before the draw locks.
          </p>

          <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-warmBorder bg-parchment p-4">
            <span className="font-mono text-base font-bold tracking-wider text-ink">
              {inviteCode}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="rounded-xl border border-warmBorder bg-white px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-crimson/30"
            >
              Copy Code
            </button>
          </div>

          <div className="mt-6 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-pine px-5 py-2 text-xs font-semibold text-white transition hover:bg-pineHover"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
