'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  confirmSignUp,
  resendSignUpCode,
  signIn,
  signUp,
} from 'aws-amplify/auth';
import { useAuth } from '@/app/providers';
import { useAmbient } from '@/components/layout/AmbientCanvases';

type AuthMode = 'signIn' | 'signUp' | 'confirm';

export default function LoginPage() {
  const router = useRouter();
  const { isConfigured, refreshAuth } = useAuth();
  const { showToast, isDark, toggleTheme } = useAmbient();

  const [mode, setMode] = useState<AuthMode>('signIn');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isConfigured) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await signIn({
        username: email.trim(),
        password,
      });
      if (res.nextStep.signInStep === 'CONFIRM_SIGN_UP') {
        setMode('confirm');
        showToast('Enter the verification code sent to your email.');
        return;
      }
      await refreshAuth();
      showToast('Signed in! Welcome back.');
      router.push('/');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to sign in.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isConfigured) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await signUp({
        username: email.trim(),
        password,
        options: {
          userAttributes: {
            email: email.trim(),
            given_name: name.trim(),
          },
        },
      });
      if (!res.isSignUpComplete) {
        setMode('confirm');
        showToast('Verification code sent to your email.');
      } else {
        await refreshAuth();
        router.push('/');
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to create account.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isConfigured) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await confirmSignUp({
        username: email.trim(),
        confirmationCode: code.trim(),
      });
      await signIn({ username: email.trim(), password });
      await refreshAuth();
      showToast('Email verified and signed in!');
      router.push('/');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Invalid verification code.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    if (!isConfigured || !email.trim()) return;
    try {
      await resendSignUpCode({ username: email.trim() });
      showToast('New verification code sent.');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not resend code.'
      );
    }
  };

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 py-10">
      <div className="mb-4 flex w-full max-w-md items-center justify-between">
        <Link
          href="/"
          className="text-xs font-semibold text-stoneMuted transition hover:text-ink"
        >
          ← Back to App
        </Link>
        <button
          type="button"
          onClick={toggleTheme}
          className="rounded-xl border border-warmBorder bg-white px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-crimson/30"
        >
          {isDark ? 'Light Mode' : 'Midnight Winter'}
        </button>
      </div>

      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-warmBorder bg-white shadow-xl">
        <div className="stationery-stripe" />

        <div className="p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-crimson text-white">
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
            <div>
              <h1 className="font-serif text-2xl font-semibold text-ink">
                Secret Santa, Sorted
              </h1>
              <p className="text-xs text-stoneMuted">
                Amazon Cognito Zero-Peek Authentication
              </p>
            </div>
          </div>

          {!isConfigured && (
            <div className="mt-5 rounded-2xl border border-warmBorder bg-goldSoft p-4 text-xs text-gold">
              <div className="font-semibold">
                Amplify Sandbox Not Connected Yet
              </div>
              <p className="mt-1 opacity-90">
                Run <code className="font-mono">npx ampx sandbox</code> with
                your AWS credentials to generate{' '}
                <code className="font-mono">amplify_outputs.json</code> and
                enable Cognito login.
              </p>
              <Link
                href="/"
                className="mt-3 inline-flex rounded-xl bg-crimson px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-crimsonHover"
              >
                Continue to Interactive Demo →
              </Link>
            </div>
          )}

          {mode !== 'confirm' && (
            <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl bg-parchment p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('signIn');
                  setErrorMsg(null);
                }}
                className={`rounded-lg py-2 text-xs font-semibold transition ${
                  mode === 'signIn'
                    ? 'bg-white text-ink shadow-xs'
                    : 'text-stoneMuted hover:text-ink'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signUp');
                  setErrorMsg(null);
                }}
                className={`rounded-lg py-2 text-xs font-semibold transition ${
                  mode === 'signUp'
                    ? 'bg-white text-ink shadow-xs'
                    : 'text-stoneMuted hover:text-ink'
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="mt-4 rounded-xl bg-crimsonSoft px-3.5 py-2.5 text-xs font-medium text-crimson">
              {errorMsg}
            </div>
          )}

          {mode === 'signIn' && (
            <form onSubmit={handleSignIn} className="mt-5 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-ink">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="aarav@wintercrew.in"
                  className="mt-1 w-full rounded-xl border border-warmBorder bg-parchment px-3.5 py-2.5 text-sm text-ink outline-none focus:border-crimson"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="mt-1 w-full rounded-xl border border-warmBorder bg-parchment px-3.5 py-2.5 text-sm text-ink outline-none focus:border-crimson"
                />
              </div>

              <button
                type="submit"
                disabled={busy || !isConfigured}
                className="w-full rounded-xl bg-crimson px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-crimsonHover disabled:opacity-50"
              >
                {busy ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
          )}

          {mode === 'signUp' && (
            <form onSubmit={handleSignUp} className="mt-5 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-ink">
                  Your Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="mt-1 w-full rounded-xl border border-warmBorder bg-parchment px-3.5 py-2.5 text-sm text-ink outline-none focus:border-crimson"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="aarav@wintercrew.in"
                  className="mt-1 w-full rounded-xl border border-warmBorder bg-parchment px-3.5 py-2.5 text-sm text-ink outline-none focus:border-crimson"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="mt-1 w-full rounded-xl border border-warmBorder bg-parchment px-3.5 py-2.5 text-sm text-ink outline-none focus:border-crimson"
                />
              </div>

              <button
                type="submit"
                disabled={busy || !isConfigured}
                className="w-full rounded-xl bg-crimson px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-crimsonHover disabled:opacity-50"
              >
                {busy ? 'Creating account...' : 'Create Cognito Account'}
              </button>
            </form>
          )}

          {mode === 'confirm' && (
            <form onSubmit={handleConfirm} className="mt-5 space-y-3.5">
              <p className="text-xs text-stoneMuted">
                Enter the 6-digit verification code sent to{' '}
                <strong className="text-ink">{email}</strong>.
              </p>
              <div>
                <label className="block text-xs font-semibold text-ink">
                  Verification Code
                </label>
                <input
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="123456"
                  className="mt-1 w-full rounded-xl border border-warmBorder bg-parchment px-3.5 py-2.5 font-mono text-sm text-ink outline-none focus:border-crimson"
                />
              </div>

              <button
                type="submit"
                disabled={busy || !isConfigured}
                className="w-full rounded-xl bg-pine px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-pineHover disabled:opacity-50"
              >
                {busy ? 'Verifying...' : 'Verify & Continue'}
              </button>

              <button
                type="button"
                onClick={handleResend}
                className="w-full text-center text-xs font-semibold text-stoneMuted hover:text-ink"
              >
                Resend verification code
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
