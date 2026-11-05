'use client';

import { MAX_TEXT } from '@sprint-raid/game';
import { useState, type FormEvent } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { nameOf } from '../../shared/retro-meta';
import type { RetroPlayerProps } from './types';

export function ShoutoutComposer({ retro, me, actions }: RetroPlayerProps) {
  const teammates = retro.players.filter((p) => p.memberId !== me);
  const [toId, setToId] = useState('');
  const [text, setText] = useState('');

  function send(e: FormEvent) {
    e.preventDefault();
    if (!toId || !text.trim()) return;
    actions.shoutout(toId, text);
    setText('');
  }

  return (
    <main className="mx-auto grid w-full max-w-6xl flex-1 gap-6 px-4 py-8 sm:px-6 lg:grid-cols-2">
      <Panel title="Give a shout-out">
        <form onSubmit={send} className="flex flex-col gap-4">
          <label className="flex flex-col gap-2 text-base text-gray-300">
            To
            <select
              value={toId}
              onChange={(e) => setToId(e.target.value)}
              className="h-11 rounded border border-white/15 bg-ink-950/80 px-3 text-base text-white focus:border-gold focus:outline-none"
              required
            >
              <option value="">Pick a teammate</option>
              {teammates.map((p) => (
                <option key={p.memberId} value={p.memberId}>{p.name}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-2 text-base text-gray-300">
            For
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={MAX_TEXT}
              rows={3}
              placeholder="Unblocked the deploy on Friday night"
              className="rounded border border-white/15 bg-ink-950/80 px-4 py-3 text-base text-white placeholder:text-gray-500 focus:border-gold focus:outline-none"
              required
            />
          </label>
          <Button type="submit" disabled={!toId || !text.trim()}>Send shout-out</Button>
          <p className="text-base text-gray-400">Shout-outs are public and show your name.</p>
        </form>
      </Panel>
      <Panel title={`On the wall (${retro.shoutouts.length})`}>
        <ul className="flex flex-col gap-3">
          {retro.shoutouts.map((s) => (
            <li key={s.id} className="flex items-start gap-3 rounded border border-white/10 bg-ink-950/60 p-3">
              <Avatar name={nameOf(retro, s.toId)} tone="gold" size="sm" />
              <div className="min-w-0 text-base">
                <p className="text-white">
                  <strong className="font-display uppercase tracking-wide text-gold">{nameOf(retro, s.toId)}</strong>
                  <span className="text-gray-400"> from {nameOf(retro, s.fromId)}</span>
                </p>
                <p className="text-gray-200">{s.text}</p>
              </div>
            </li>
          ))}
          {retro.shoutouts.length === 0 && <li className="text-base text-gray-400">No shout-outs yet. Be the first.</li>}
        </ul>
      </Panel>
    </main>
  );
}
