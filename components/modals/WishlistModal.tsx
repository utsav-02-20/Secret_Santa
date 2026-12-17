'use client';

import { useState } from 'react';

interface WishlistModalProps {
  open: boolean;
  onClose: () => void;
  onAdd: (item: { title: string; priceInr: number; note?: string }) => void;
}

export function WishlistModal({ open, onClose, onAdd }: WishlistModalProps) {
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [note, setNote] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const parsedPrice = Number.parseInt(price, 10);
    if (!trimmedTitle || Number.isNaN(parsedPrice) || parsedPrice <= 0) return;
    onAdd({
      title: trimmedTitle,
      priceInr: parsedPrice,
      note: note.trim() || undefined,
    });
    setTitle('');
    setPrice('');
    setNote('');
    onClose();
  };

  return (
    <div
      id="wishlistModal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wishlistModalTitle"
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
              id="wishlistModalTitle"
              className="font-serif text-xl font-semibold text-ink"
            >
              Add Wishlist Item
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
                Gift Idea
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Ceramic Pour-Over Dripper"
                className="mt-1 w-full rounded-xl border border-warmBorder bg-parchment px-3.5 py-2.5 text-sm text-ink outline-none focus:border-crimson"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink">
                Estimated Price (₹ INR)
              </label>
              <input
                type="number"
                required
                min={1}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="850"
                className="mt-1 w-full rounded-xl border border-warmBorder bg-parchment px-3.5 py-2.5 text-sm text-ink outline-none focus:border-crimson"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink">
                Note / Color / Size (Optional)
              </label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Any preferred color, roast, or link hint"
                className="mt-1 w-full rounded-xl border border-warmBorder bg-parchment px-3.5 py-2.5 text-sm text-ink outline-none focus:border-crimson"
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
              Save Item
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
