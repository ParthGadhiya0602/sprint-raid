import type { ReactNode } from 'react';

/** Bottom control bar for the facilitator: status on the left, actions on the right. */
export function FacilitatorControls({ status, children }: { status?: ReactNode; children: ReactNode }) {
  return (
    <footer aria-label="Facilitator controls" className="sticky bottom-0 z-20 border-t border-white/10 bg-ink-950/90 px-6 py-4 backdrop-blur 2xl:px-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 font-display text-lg uppercase tracking-wide text-gray-300">{status}</div>
        <div className="flex flex-wrap items-center justify-end gap-3">{children}</div>
      </div>
    </footer>
  );
}
