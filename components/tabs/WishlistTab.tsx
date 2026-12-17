'use client';

import { formatInr } from '@/lib/demo-data';
import type { DemoMember, WishlistEntry } from '@/lib/types';

interface WishlistTabProps {
  currentMember: DemoMember;
  items: WishlistEntry[];
  budgetInr: number;
  onOpenAddModal: () => void;
  onDeleteItem: (itemId: string) => void;
}

export function WishlistTab({
  currentMember,
  items,
  budgetInr,
  onOpenAddModal,
  onDeleteItem,
}: WishlistTabProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-warmBorder bg-white p-5">
        <div>
          <h1 className="font-serif text-xl font-semibold text-ink sm:text-2xl">
            {currentMember.displayName}&apos;s Wishlist
          </h1>
          <p className="mt-1 text-xs text-stoneMuted">
            Items within {formatInr(budgetInr)} show a pine indicator; higher
            items highlight a budget alert for your Secret Santa.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAddModal}
          className="rounded-xl bg-crimson px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-crimsonHover"
        >
          + Add Wishlist Item
        </button>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-warmBorder bg-white p-10 text-center">
          <div className="mx-auto inline-flex rounded-full bg-goldSoft px-3 py-1 text-xs font-semibold text-gold">
            Wishlist Empty
          </div>
          <h2 className="mt-3 font-serif text-lg font-semibold text-ink">
            Give your Secret Santa a few clues
          </h2>
          <p className="mt-1 text-xs text-stoneMuted">
            Add 2–3 gift ideas around {formatInr(budgetInr)} so your match can
            ship cleanly to {currentMember.city}.
          </p>
          <button
            type="button"
            onClick={onOpenAddModal}
            className="mt-4 rounded-xl bg-crimson px-4 py-2 text-xs font-semibold text-white transition hover:bg-crimsonHover"
          >
            + Add Wishlist Item
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const pct = Math.min(
              100,
              Math.round((item.priceInr / budgetInr) * 100)
            );
            const overBudget = item.priceInr > budgetInr;

            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-warmBorder bg-white p-5 transition hover:border-crimson/30"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-serif text-base font-semibold text-ink">
                      {item.title}
                    </h2>
                    <button
                      type="button"
                      onClick={() => onDeleteItem(item.id)}
                      aria-label={`Delete ${item.title}`}
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-sm text-stoneMuted transition hover:bg-crimsonSoft hover:text-crimson"
                    >
                      ×
                    </button>
                  </div>

                  <div className="mt-2 font-sans text-lg font-bold text-ink">
                    {formatInr(item.priceInr)}
                  </div>

                  {item.note && (
                    <p className="mt-1.5 text-xs leading-relaxed text-stoneMuted">
                      {item.note}
                    </p>
                  )}
                </div>

                {/* Smart ₹1,000 Budget Progress Bar */}
                <div className="mt-4 border-t border-warmBorder pt-3">
                  <div className="flex items-center justify-between text-[11px] font-semibold">
                    <span className={overBudget ? 'text-crimson' : 'text-pine'}>
                      {overBudget
                        ? `Over ${formatInr(budgetInr)} cap`
                        : 'Within budget'}
                    </span>
                    <span className="text-stoneMuted">{pct}%</span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-parchment">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        overBudget ? 'bg-crimson' : 'bg-pine'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
