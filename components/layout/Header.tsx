'use client';

import { useEffect, useRef, useState } from 'react';
import { getInitials } from '@/lib/demo-data';
import type { DemoMember, TabId } from '@/lib/types';
import { useAmbient } from './AmbientCanvases';

interface HeaderProps {
  isLiveAws?: boolean;
  currentMember: DemoMember;
  demoSwitchUsers: DemoMember[];
  onSwitchUser: (memberId: string) => void;
  onOpenSettings: () => void;
  onNavigateTab: (tab: TabId) => void;
  onOpenResetModal: () => void;
}

export function Header({
  isLiveAws = false,
  currentMember,
  demoSwitchUsers,
  onSwitchUser,
  onOpenSettings,
  onNavigateTab,
  onOpenResetModal,
}: HeaderProps) {
  const { snowEnabled, toggleSnow, isDark, toggleTheme } = useAmbient();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDropdownOpen(false);
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-warmBorder bg-white/90 backdrop-blur-md dark:bg-[#16221C]/90">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <button
          type="button"
          onClick={() => onNavigateTab('lobby')}
          className="flex items-center gap-3 text-left"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-crimson text-white shadow-sm">
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.85}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="8" width="18" height="4" rx="1" />
              <path d="M12 8v13" />
              <path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
              <path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5" />
            </svg>
          </span>
          <span>
            <span className="block font-serif text-base font-semibold leading-tight text-ink sm:text-lg">
              Secret Santa, Sorted
            </span>
            <span className="block text-[11px] font-medium text-stoneMuted">
              AWS Amplify Gen 2 · India Edition
            </span>
          </span>
        </button>

        <div className="flex items-center gap-2">
          <button
            id="snowToggleBtn"
            type="button"
            onClick={toggleSnow}
            aria-label={snowEnabled ? 'Pause snowfall' : 'Enable snowfall'}
            title={snowEnabled ? 'Pause snowfall' : 'Enable snowfall'}
            className={`flex h-9 w-9 items-center justify-center rounded-xl border transition ${
              snowEnabled
                ? 'border-crimson/30 bg-crimsonSoft text-crimson'
                : 'border-warmBorder bg-white text-stoneMuted hover:text-ink'
            }`}
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 2v20M2 12h20M4.93 4.93l14.14 14.14M19.07 4.93 4.93 19.07" />
            </svg>
          </button>

          <button
            id="themeToggleBtn"
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle dark mode"
            title="Toggle Midnight Winter dark mode"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-warmBorder bg-white text-stoneMuted transition hover:text-ink"
          >
            <svg
              className="hidden h-4 w-4 dark:block"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
            </svg>
            <svg
              className="block h-4 w-4 dark:hidden"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
            </svg>
          </button>

          <div id="profileMenuWrapper" ref={wrapperRef} className="relative">
            <button
              type="button"
              onClick={() => setDropdownOpen((open) => !open)}
              aria-expanded={dropdownOpen}
              aria-haspopup="menu"
              className="flex items-center gap-2 rounded-full border border-warmBorder bg-white py-1 pl-1 pr-2.5 text-sm font-medium text-ink transition hover:border-crimson/30"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-crimsonSoft text-xs font-bold text-crimson">
                {getInitials(currentMember.displayName)}
              </span>
              <span className="hidden max-w-[120px] truncate sm:inline">
                {currentMember.displayName}
              </span>
              <svg
                className={`h-3.5 w-3.5 text-stoneMuted transition-transform ${
                  dropdownOpen ? 'rotate-180' : ''
                }`}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>

            {dropdownOpen && (
              <div
                id="profileDropdown"
                role="menu"
                className="animate-slide-up absolute right-0 z-50 mt-2 w-64 overflow-hidden rounded-2xl border border-warmBorder bg-white shadow-xl"
              >
                <div className="border-b border-warmBorder px-4 py-3">
                  <div className="truncate text-sm font-semibold text-ink">
                    {currentMember.displayName}
                  </div>
                  <div className="truncate text-xs text-stoneMuted">
                    {currentMember.email} ·{' '}
                    {currentMember.role === 'HOST' ? 'Host' : 'Member'}
                  </div>
                </div>

                {!isLiveAws && (
                  <div className="border-b border-warmBorder px-2 py-2">
                    <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-stoneMuted">
                      Switch Demo User
                    </div>
                    {demoSwitchUsers.map((user) => {
                      const selected = user.id === currentMember.id;
                      return (
                        <button
                          key={user.id}
                          type="button"
                          onClick={() => {
                            onSwitchUser(user.id);
                            setDropdownOpen(false);
                          }}
                          className={`flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs transition ${
                            selected
                              ? 'bg-crimsonSoft font-semibold text-crimson'
                              : 'text-ink hover:bg-parchment'
                          }`}
                        >
                          <span className="truncate">
                            {user.displayName} ({user.city})
                          </span>
                          <span className="ml-2 shrink-0 text-[10px] uppercase opacity-75">
                            {user.role === 'HOST' ? 'Host' : 'Member'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="p-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setDropdownOpen(false);
                      onOpenSettings();
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium text-ink transition hover:bg-parchment"
                  >
                    <span>Profile &amp; Settings</span>
                  </button>

                  <button
                    type="button"
                    onClick={toggleTheme}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium text-ink transition hover:bg-parchment"
                  >
                    <span>Dark Mode</span>
                    <span
                      id="dropdownThemeState"
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        isDark
                          ? 'bg-pineSoft text-pine'
                          : 'bg-parchment text-stoneMuted'
                      }`}
                    >
                      {isDark ? 'On' : 'Off'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setDropdownOpen(false);
                      onNavigateTab('wishlist');
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium text-ink transition hover:bg-parchment"
                  >
                    <span>My Wishlist</span>
                  </button>
                </div>

                <div className="border-t border-warmBorder p-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setDropdownOpen(false);
                      onOpenResetModal();
                    }}
                    className="flex w-full items-center rounded-xl px-3 py-2 text-left text-xs font-semibold text-crimson transition hover:bg-crimsonSoft"
                  >
                    {isLiveAws ? 'Sign Out' : 'Sign Out / Reset Demo'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
