import { Panel } from '@/components/ui/Panel';

/** How to bring Jira stories in with the read-only Sprint Raid extension. */
export function ExtensionPanel() {
  return (
    <Panel title="Jira (optional)">
      <ol className="flex list-decimal flex-col gap-2 pl-5 text-base text-gray-300">
        <li>Load the Sprint Raid extension in Chrome or Edge (Extensions → Developer mode → Load unpacked → <code className="font-mono text-gray-100">apps/extension/dist</code>).</li>
        <li>Copy the facilitator link above and paste it into the extension to pair.</li>
        <li>Open your Jira board and press <strong className="text-gold">SR</strong> to pick the meeting (grooming or retro) and its stories, then start it.</li>
      </ol>
      <p className="mt-4 text-base text-gray-400">Read-only: Sprint Raid never changes anything in Jira. Agreed points leave as a CSV export.</p>
    </Panel>
  );
}
