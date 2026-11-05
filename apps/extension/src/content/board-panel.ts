import type { ExtensionRequest, ExtensionResponse, JiraIssuePayload } from '../shared/messages';
import type { JiraReader, JiraSprint } from './jira-reader';

const CSS = `
:host { all: initial; }
* { box-sizing: border-box; }
.wrap { position: fixed; right: 20px; bottom: 20px; z-index: 2147483000; font: 14px/1.4 Inter, system-ui, sans-serif; color: #e5e7eb; }
.tab { font: 600 16px/1 'SR Oswald', Oswald, 'Arial Narrow', sans-serif; letter-spacing: .06em; background: #f5b700; color: #0b0d11;
  border: 0; border-radius: 4px; padding: 12px 14px; cursor: pointer; box-shadow: 0 6px 20px rgb(0 0 0 / .45); }
.panel { width: 340px; background: #111319; border: 1px solid #2a3040; border-top: 3px solid #f5b700; border-radius: 4px;
  box-shadow: 0 12px 40px rgb(0 0 0 / .55); padding: 16px; display: grid; gap: 12px; }
.head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.title { font: 600 18px/1 'SR Oswald', Oswald, 'Arial Narrow', sans-serif; letter-spacing: .06em; text-transform: uppercase; }
.team { color: #9ca3af; font-size: 14px; }
.close { background: none; border: 0; color: #9ca3af; font-size: 18px; cursor: pointer; padding: 4px 6px; }
label { font: 600 14px/1 'SR Oswald', Oswald, 'Arial Narrow', sans-serif; letter-spacing: .06em; text-transform: uppercase; color: #9ca3af; }
select { width: 100%; margin-top: 6px; background: #0b0d11; color: #e5e7eb; border: 1px solid #2a3040; border-radius: 4px; padding: 10px; font: inherit; }
button.act { width: 100%; border-radius: 4px; padding: 11px 12px; cursor: pointer; font: 600 15px/1 'SR Oswald', Oswald, 'Arial Narrow', sans-serif;
  letter-spacing: .05em; text-transform: uppercase; border: 1px solid #2a3040; background: #1d212d; color: #e5e7eb; }
button.primary { background: #f5b700; border-color: #f5b700; color: #0b0d11; }
button:disabled { opacity: .5; cursor: default; }
.result { min-height: 20px; font-size: 14px; color: #9ca3af; }
.result.ok { color: #10b981; } .result.err { color: #f87171; }
.note { font-size: 14px; color: #6b7280; }
`;

const BOARD_ID = /\/boards\/(\d+)/;

/** Floating Sprint Raid panel on the Jira page, isolated in a Shadow DOM so Jira's DOM is never touched. */
export class BoardPanel {
  private readonly root: ShadowRoot;
  private readonly wrap = document.createElement('div');
  private sprints: JiraSprint[] = [];
  private boardId = 0;

  constructor(private readonly jira: JiraReader) {
    const host = document.createElement('sprint-raid-panel');
    this.root = host.attachShadow({ mode: 'closed' });
    const style = document.createElement('style');
    style.textContent = CSS;
    this.wrap.className = 'wrap';
    this.root.append(style, this.wrap);
    document.documentElement.append(host);
    BoardPanel.loadFont();
    this.renderTab();
  }

  private renderTab(): void {
    this.wrap.replaceChildren(this.el('button', { className: 'tab', textContent: 'SR', title: 'Sprint Raid', onclick: () => void this.open() }));
  }

  private async open(): Promise<void> {
    const result = this.el('div', { className: 'result', textContent: 'Loading…' });
    const team = this.el('div', { className: 'team' });
    const select = this.el('select', { disabled: true });
    const buttons = [
      this.button('Send as backlog for grooming', true, () => this.send(select, result, 'backlog')),
      this.button('Create Sprint Raid sprint', false, () => this.send(select, result, 'create')),
      this.button('Sync sprint status', false, () => this.send(select, result, 'sync')),
    ];
    buttons.forEach((b) => (b.disabled = true));
    const label = this.el('label', { textContent: 'Jira sprint' });
    label.append(select);
    this.wrap.replaceChildren(
      this.el('div', { className: 'panel' }, [
        this.el('div', { className: 'head' }, [
          this.el('div', {}, [this.el('div', { className: 'title', textContent: 'Sprint Raid' }), team]),
          this.el('button', { className: 'close', textContent: '✕', title: 'Close', onclick: () => this.renderTab() }),
        ]),
        label,
        ...buttons,
        result,
        this.el('div', { className: 'note', textContent: 'Read-only: Sprint Raid never changes anything in Jira.' }),
      ]),
    );

    const pairing = await this.ask({ type: 'sr:pairing' });
    if (!pairing.ok || !pairing.teamName) {
      this.show(result, false, 'Not paired: open the extension and paste your facilitator link');
      return;
    }
    team.textContent = pairing.teamName;
    const boardId = Number(location.pathname.match(BOARD_ID)?.[1]);
    this.boardId = boardId;
    if (!boardId) {
      this.show(result, false, 'Open a Jira board to pick a sprint');
      return;
    }
    try {
      this.sprints = await this.jira.sprints(boardId);
    } catch (err) {
      this.show(result, false, (err as Error).message);
      return;
    }
    if (this.sprints.length === 0) {
      this.show(result, false, 'This board has no active or future sprints');
      return;
    }
    select.replaceChildren(...this.sprints.map((s) => this.el('option', { value: String(s.id), textContent: `${s.name} (${s.state})` })));
    select.disabled = false;
    buttons.forEach((b) => (b.disabled = false));
    this.show(result, true, '', 'Pick a sprint, then choose what to send.');
  }

  private async send(select: HTMLSelectElement, result: HTMLElement, action: 'backlog' | 'create' | 'sync'): Promise<void> {
    const sprint = this.sprints.find((s) => s.id === Number(select.value));
    if (!sprint) return;
    this.show(result, true, '', 'Reading Jira…');
    let issues: JiraIssuePayload[];
    try {
      issues = await this.jira.sprintIssues(sprint.id, this.boardId);
    } catch (err) {
      this.show(result, false, (err as Error).message);
      return;
    }
    if (issues.length === 0) {
      this.show(result, false, 'This sprint has no issues to send');
      return;
    }
    this.show(result, true, '', `Sending ${issues.length} issues…`);
    const req: ExtensionRequest =
      action === 'backlog' ? { type: 'sr:importBacklog', issues }
      : action === 'create' ? { type: 'sr:createSprint', jiraSprintId: sprint.id, name: sprint.name, startsAt: sprint.startDate, endsAt: sprint.endDate, issues }
      : { type: 'sr:syncSprint', jiraSprintId: sprint.id, issues };
    const res = await this.ask(req);
    this.show(result, res.ok, res.message);
  }

  private async ask(req: ExtensionRequest): Promise<ExtensionResponse> {
    try {
      return (await chrome.runtime.sendMessage(req)) as ExtensionResponse;
    } catch {
      return { ok: false, message: 'The extension was reloaded: refresh this Jira page' };
    }
  }

  private show(result: HTMLElement, ok: boolean, message: string, neutral?: string): void {
    result.className = neutral ? 'result' : `result ${ok ? 'ok' : 'err'}`;
    result.textContent = neutral ?? message;
  }

  private button(text: string, primary: boolean, onclick: () => Promise<void>): HTMLButtonElement {
    const b = this.el('button', { className: primary ? 'act primary' : 'act', textContent: text });
    b.onclick = async () => {
      const all = [...this.root.querySelectorAll<HTMLButtonElement>('button.act')];
      all.forEach((x) => (x.disabled = true));
      try {
        await onclick();
      } finally {
        all.forEach((x) => (x.disabled = false));
      }
    };
    return b;
  }

  private el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, children: Node[] = []): HTMLElementTagNameMap[K] {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  }

  /** @font-face must live in the document, not the shadow root; the family name is namespaced. */
  private static loadFont(): void {
    const style = document.createElement('style');
    style.textContent = `@font-face { font-family: 'SR Oswald'; src: url('${chrome.runtime.getURL('fonts/oswald.woff2')}') format('woff2'); font-weight: 200 700; }`;
    document.head.append(style);
  }
}
