"use client";

import { useState } from "react";

const TOKENS = [
  { name: "Crimson", cls: "bg-crimson text-white", hex: "#B22222" },
  { name: "Pine", cls: "bg-pine text-white", hex: "#1E5631" },
  { name: "Gold", cls: "bg-gold text-white", hex: "#C49A45" },
  {
    name: "Parchment",
    cls: "bg-parchment text-ink border border-warmBorder",
    hex: "#F8FAFC / #0F1713",
  },
];

export default function Home() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document === "undefined") return false;
    return document.documentElement.classList.contains("dark");
  });

  function toggleTheme() {
    const nextDark = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", nextDark);
    try {
      localStorage.setItem("sss_theme", nextDark ? "dark" : "light");
    } catch {
      // Ignore storage failures in restricted browsing contexts
    }
    setIsDark(nextDark);
  }

  return (
    <main className="flex-1 px-4 py-12 sm:px-6">
      <div className="mx-auto max-w-3xl overflow-hidden rounded-3xl border border-warmBorder bg-white shadow-sm">
        <div className="stationery-stripe" />
        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center rounded-full bg-pineSoft px-3 py-1 text-xs font-semibold text-pine">
                Stage 1 · Design Tokens Ready
              </span>
              <h1 className="mt-3 font-serif text-3xl font-semibold tracking-tight text-ink">
                Secret Santa, Sorted
              </h1>
              <p className="mt-1 text-sm text-stoneMuted">
                Fraunces editorial serif + Plus Jakarta Sans UI typography with
                Midnight Winter dark mode.
              </p>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-xl border border-warmBorder bg-parchment px-4 py-2 text-sm font-semibold text-ink transition hover:border-crimson/30"
              suppressHydrationWarning
            >
              {isDark ? "Switch to Light Mode" : "Switch to Midnight Winter"}
            </button>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {TOKENS.map((t) => (
              <div
                key={t.name}
                className={`rounded-2xl p-3 text-xs font-medium ${t.cls}`}
              >
                <div className="font-semibold">{t.name}</div>
                <div className="mt-1 opacity-85">{t.hex}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
