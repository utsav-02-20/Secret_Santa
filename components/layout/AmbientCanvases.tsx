'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';

interface AmbientContextValue {
  snowEnabled: boolean;
  toggleSnow: () => void;
  fireConfetti: () => void;
  showToast: (message: string) => void;
  isDark: boolean;
  toggleTheme: () => void;
}

const AmbientContext = createContext<AmbientContextValue | null>(null);

export function useAmbient(): AmbientContextValue {
  const ctx = useContext(AmbientContext);
  if (!ctx) {
    throw new Error('useAmbient must be used inside AmbientProvider');
  }
  return ctx;
}

const CONFETTI_COLORS = ['#B22222', '#1E5631', '#FFFFFF', '#C49A45', '#F07B7B'];

interface SnowParticle {
  x: number;
  y: number;
  r: number;
  s: number;
  d: number;
}

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  color: string;
  rot: number;
  vRot: number;
}

export function AmbientProvider({ children }: { children: React.ReactNode }) {
  const [snowEnabled, setSnowEnabled] = useState(true);
  const [isDark, setIsDark] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const snowCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const confettiCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const confettiAnimRef = useRef<number | null>(null);

  useEffect(() => {
    // Sync React state with the anti-FOUC inline script after mount
    const frame = window.requestAnimationFrame(() => {
      setIsDark(document.documentElement.classList.contains('dark'));
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMsg(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 2600);
  }, []);

  const toggleSnow = useCallback(() => {
    setSnowEnabled((prev) => {
      const next = !prev;
      showToast(next ? 'Snowfall enabled' : 'Snowfall paused');
      return next;
    });
  }, [showToast]);

  const toggleTheme = useCallback(() => {
    const next = !document.documentElement.classList.contains('dark');
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem('sss_theme', next ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
    setIsDark(next);
  }, []);

  // Snowfall canvas loop (45 particles, r: 0.8-3.0px, s: 0.3-1.1, drift: -0.3 to +0.3)
  useEffect(() => {
    const canvas = snowCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    if (!snowEnabled) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return () => window.removeEventListener('resize', resize);
    }

    const particles: SnowParticle[] = Array.from({ length: 45 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 0.8 + Math.random() * 2.2,
      s: 0.3 + Math.random() * 0.8,
      d: -0.3 + Math.random() * 0.6,
    }));

    let rafId = 0;
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = document.documentElement.classList.contains('dark')
        ? 'rgba(248, 250, 252, 0.55)'
        : 'rgba(255, 255, 255, 0.9)';

      for (const p of particles) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();

        p.y += p.s;
        p.x += p.d;

        if (p.y > canvas.height + 4) {
          p.y = -4;
          p.x = Math.random() * canvas.width;
        }
        if (p.x > canvas.width + 4) p.x = -4;
        if (p.x < -4) p.x = canvas.width + 4;
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [snowEnabled]);

  // Confetti burst canvas (55 rectangular particles, gravity 0.35, 65 frames)
  const fireConfetti = useCallback(() => {
    const canvas = confettiCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (confettiAnimRef.current !== null) {
      window.cancelAnimationFrame(confettiAnimRef.current);
    }

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const originX = canvas.width / 2;
    const originY = canvas.height / 2;

    const pieces: ConfettiPiece[] = Array.from({ length: 55 }, () => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 4 + Math.random() * 8;
      return {
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 4,
        w: 6 + Math.random() * 5,
        h: 4 + Math.random() * 4,
        color:
          CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        rot: Math.random() * Math.PI * 2,
        vRot: -0.15 + Math.random() * 0.3,
      };
    });

    let frame = 0;
    const step = () => {
      frame += 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const alpha = frame > 45 ? Math.max(0, 1 - (frame - 45) / 20) : 1;
      ctx.globalAlpha = alpha;

      for (const piece of pieces) {
        piece.vy += 0.35;
        piece.x += piece.vx;
        piece.y += piece.vy;
        piece.rot += piece.vRot;

        ctx.save();
        ctx.translate(piece.x, piece.y);
        ctx.rotate(piece.rot);
        ctx.fillStyle = piece.color;
        ctx.fillRect(-piece.w / 2, -piece.h / 2, piece.w, piece.h);
        ctx.restore();
      }

      ctx.globalAlpha = 1;

      if (frame < 65) {
        confettiAnimRef.current = window.requestAnimationFrame(step);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        confettiAnimRef.current = null;
      }
    };

    confettiAnimRef.current = window.requestAnimationFrame(step);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      if (confettiAnimRef.current !== null) {
        window.cancelAnimationFrame(confettiAnimRef.current);
      }
    };
  }, []);

  return (
    <AmbientContext.Provider
      value={{
        snowEnabled,
        toggleSnow,
        fireConfetti,
        showToast,
        isDark,
        toggleTheme,
      }}
    >
      <canvas
        id="snowCanvas"
        ref={snowCanvasRef}
        className="pointer-events-none fixed inset-0 z-30"
        aria-hidden="true"
      />
      <canvas
        id="confettiCanvas"
        ref={confettiCanvasRef}
        className="pointer-events-none fixed inset-0 z-50"
        aria-hidden="true"
      />

      {children}

      {toastMsg && (
        <div
          id="toast"
          role="status"
          aria-live="polite"
          className="animate-slide-up fixed bottom-24 right-6 z-50 flex items-center gap-2.5 rounded-2xl bg-ink px-4 py-3 text-sm font-medium text-white shadow-xl dark:border dark:border-warmBorder dark:bg-[#16221C] dark:text-[#F2F5F3] md:bottom-6"
        >
          <span className="h-2 w-2 rounded-full bg-pine" />
          <span>{toastMsg}</span>
        </div>
      )}
    </AmbientContext.Provider>
  );
}
