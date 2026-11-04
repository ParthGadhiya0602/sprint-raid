import type { ReactNode } from 'react';

/** Full-page state: loading, session over, missing key. */
export function CenteredMessage({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 px-6 py-24 text-center">
      <h1 className="font-display text-4xl font-bold uppercase tracking-wide text-white">{title}</h1>
      {children}
    </div>
  );
}
