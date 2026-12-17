'use client';

import type { TabId } from '@/lib/types';

interface DesktopNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  unreadQaCount: number;
}

const NAV_ITEMS: Array<{ id: TabId; label: string }> = [
  { id: 'lobby', label: 'Overview & Lobby' },
  { id: 'wishlist', label: 'My Wishlist' },
  { id: 'match', label: 'Blind Match Reveal' },
  { id: 'qa', label: 'Anonymous Q&A' },
  { id: 'aws', label: 'AWS Architecture' },
];

function TabIcon({ id }: { id: TabId }) {
  switch (id) {
    case 'lobby':
      return (
        <svg
          className="h-4 w-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case 'wishlist':
      return (
        <svg
          className="h-4 w-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
        </svg>
      );
    case 'match':
      return (
        <svg
          className="h-4 w-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect width="20" height="16" x="2" y="4" rx="2" />
          <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
        </svg>
      );
    case 'qa':
      return (
        <svg
          className="h-4 w-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      );
    case 'aws':
      return (
        <svg
          className="h-4 w-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="2" y="2" width="20" height="8" rx="2" />
          <rect x="2" y="14" width="20" height="8" rx="2" />
          <path d="M6 6h.01M6 18h.01" />
        </svg>
      );
  }
}

export function DesktopNav({
  activeTab,
  onSelectTab,
  unreadQaCount,
}: DesktopNavProps) {
  return (
    <nav
      aria-label="Primary navigation"
      className="hidden border-b border-warmBorder bg-white md:block"
    >
      <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 sm:px-6">
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`tab-btn flex items-center gap-2 py-3.5 text-sm font-medium ${
                isActive ? 'active text-ink' : 'text-stoneMuted hover:text-ink'
              }`}
            >
              <TabIcon id={item.id} />
              <span>{item.label}</span>
              {item.id === 'qa' && unreadQaCount > 0 && (
                <span
                  id="qaBadgeDesktop"
                  className="rounded-full bg-crimsonSoft px-1.5 py-0.5 text-[11px] font-bold leading-none text-crimson"
                >
                  {unreadQaCount}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
