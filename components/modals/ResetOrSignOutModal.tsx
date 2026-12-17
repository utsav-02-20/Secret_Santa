'use client';

interface ResetOrSignOutModalProps {
  open: boolean;
  onClose: () => void;
  onConfirmReset: () => void;
}

export function ResetOrSignOutModal({
  open,
  onClose,
  onConfirmReset,
}: ResetOrSignOutModalProps) {
  if (!open) return null;

  return (
    <div
      id="resetModal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="resetModalTitle"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-slide-up w-full max-w-sm overflow-hidden rounded-3xl border border-warmBorder bg-white shadow-2xl">
        <div className="stationery-stripe" />
        <div className="p-6">
          <h2
            id="resetModalTitle"
            className="font-serif text-xl font-semibold text-ink"
          >
            Reset Demo Exchange?
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-stoneMuted">
            This restores the 6-city demo group, clears any drawn assignments,
            and resets the wax-seal envelope.
          </p>

          <div className="mt-6 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-warmBorder bg-parchment px-4 py-2 text-xs font-semibold text-ink"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onConfirmReset();
                onClose();
              }}
              className="rounded-xl bg-crimson px-4 py-2 text-xs font-semibold text-white transition hover:bg-crimsonHover"
            >
              Reset Demo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
