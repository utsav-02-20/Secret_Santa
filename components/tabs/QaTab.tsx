'use client';

import { useState } from 'react';
import type { DemoMember, DemoQaMessage } from '@/lib/types';

interface QaTabProps {
  currentMember: DemoMember;
  receiver: DemoMember | null;
  outboundMessages: DemoQaMessage[];
  inboundMessages: DemoQaMessage[];
  onSendToRecipient: (body: string) => void;
  onReplyToSanta: (body: string) => void;
}

const QUICK_PROMPTS = ['T-shirt size?', 'Coffee or tea?', 'Allergies?'];

export function QaTab({
  currentMember,
  receiver,
  outboundMessages,
  inboundMessages,
  onSendToRecipient,
  onReplyToSanta,
}: QaTabProps) {
  const [recipientDraft, setRecipientDraft] = useState('');
  const [santaReplyDraft, setSantaReplyDraft] = useState('');

  const submitToRecipient = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = recipientDraft.trim();
    if (!trimmed) return;
    onSendToRecipient(trimmed);
    setRecipientDraft('');
  };

  const submitToSanta = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = santaReplyDraft.trim();
    if (!trimmed) return;
    onReplyToSanta(trimmed);
    setSantaReplyDraft('');
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Column 1: Ask Your Recipient */}
      <section className="flex flex-col justify-between rounded-2xl border border-warmBorder bg-white p-5 sm:p-6">
        <div>
          <div className="flex items-center justify-between">
            <h1 className="font-serif text-lg font-semibold text-ink">
              Ask Your Recipient
            </h1>
            <span className="rounded-full bg-crimsonSoft px-2.5 py-0.5 text-[11px] font-semibold text-crimson">
              Anonymous Outbound
            </span>
          </div>
          <p className="mt-1 text-xs text-stoneMuted">
            {receiver
              ? `Questions appear to ${receiver.displayName} as "From Your Secret Santa" — never as ${currentMember.displayName}.`
              : 'Run the Secret Santa draw first to unlock anonymous messages to your assigned recipient.'}
          </p>

          <div className="mt-4 max-h-72 space-y-2.5 overflow-y-auto pr-1">
            {outboundMessages.length === 0 ? (
              <div className="rounded-xl border border-dashed border-warmBorder bg-parchment p-4 text-xs text-stoneMuted">
                No questions sent yet. Use a quick prompt below to break the ice!
              </div>
            ) : (
              outboundMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-2xl px-4 py-3 text-xs ${
                    msg.senderRole === 'SANTA'
                      ? 'ml-6 bg-crimsonSoft text-crimson'
                      : 'mr-6 border border-warmBorder bg-parchment text-ink'
                  }`}
                >
                  <div className="font-semibold">
                    {msg.senderRole === 'SANTA' ? 'You (as Secret Santa)' : receiver?.displayName ?? 'Recipient'}
                  </div>
                  <p className="mt-1 leading-relaxed">{msg.body}</p>
                  <div className="mt-1 text-[10px] opacity-75">
                    {msg.createdAtLabel}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="mt-4 border-t border-warmBorder pt-4">
          <div className="mb-2.5 flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={!receiver}
                onClick={() => setRecipientDraft(prompt)}
                className="rounded-full border border-warmBorder bg-parchment px-3 py-1 text-[11px] font-medium text-ink transition hover:border-crimson/30 disabled:opacity-45"
              >
                {prompt}
              </button>
            ))}
          </div>

          <form onSubmit={submitToRecipient} className="flex gap-2">
            <input
              type="text"
              value={recipientDraft}
              disabled={!receiver}
              onChange={(e) => setRecipientDraft(e.target.value)}
              placeholder={
                receiver
                  ? 'Ask an anonymous question...'
                  : 'Run draw to enable...'
              }
              className="flex-1 rounded-xl border border-warmBorder bg-parchment px-3.5 py-2 text-xs text-ink outline-none focus:border-crimson disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!receiver || !recipientDraft.trim()}
              className="rounded-xl bg-crimson px-4 py-2 text-xs font-semibold text-white transition hover:bg-crimsonHover disabled:opacity-45"
            >
              Send
            </button>
          </form>
        </div>
      </section>

      {/* Column 2: From Your Secret Santa */}
      <section className="flex flex-col justify-between rounded-2xl border border-warmBorder bg-white p-5 sm:p-6">
        <div>
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-semibold text-ink">
              From Your Secret Santa
            </h2>
            <span className="rounded-full bg-pineSoft px-2.5 py-0.5 text-[11px] font-semibold text-pine">
              Identity Hidden
            </span>
          </div>
          <p className="mt-1 text-xs text-stoneMuted">
            Messages sent by whoever drew {currentMember.displayName}. Your
            reply goes straight to them without revealing their name.
          </p>

          <div className="mt-4 max-h-72 space-y-2.5 overflow-y-auto pr-1">
            {inboundMessages.length === 0 ? (
              <div className="rounded-xl border border-dashed border-warmBorder bg-parchment p-4 text-xs text-stoneMuted">
                No messages from your Secret Santa yet.
              </div>
            ) : (
              inboundMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-2xl px-4 py-3 text-xs ${
                    msg.senderRole === 'SANTA'
                      ? 'mr-6 bg-pineSoft text-pine'
                      : 'ml-6 border border-warmBorder bg-parchment text-ink'
                  }`}
                >
                  <div className="font-semibold">
                    {msg.senderRole === 'SANTA'
                      ? 'Your Secret Santa'
                      : 'You (Reply)'}
                  </div>
                  <p className="mt-1 leading-relaxed">{msg.body}</p>
                  <div className="mt-1 text-[10px] opacity-75">
                    {msg.createdAtLabel}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <form
          onSubmit={submitToSanta}
          className="mt-4 flex gap-2 border-t border-warmBorder pt-4"
        >
          <input
            type="text"
            value={santaReplyDraft}
            onChange={(e) => setSantaReplyDraft(e.target.value)}
            placeholder="Reply to your Secret Santa..."
            className="flex-1 rounded-xl border border-warmBorder bg-parchment px-3.5 py-2 text-xs text-ink outline-none focus:border-pine"
          />
          <button
            type="submit"
            disabled={!santaReplyDraft.trim()}
            className="rounded-xl bg-pine px-4 py-2 text-xs font-semibold text-white transition hover:bg-pineHover disabled:opacity-45"
          >
            Reply
          </button>
        </form>
      </section>
    </div>
  );
}
