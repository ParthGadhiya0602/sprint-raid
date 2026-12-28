import { canPick, defaultPicks, type Activity } from '../shared/meeting';
import type { ExtensionRequest, ExtensionResponse, JiraIssuePayload, JiraSprintPayload } from '../shared/messages';
import type { JiraReader, JiraSprint } from './jira-reader';

const CSS = `
:host { all: initial; }
* { box-sizing: border-box; }
.wrap { position: fixed; right: 20px; bottom: 20px; z-index: 2147483000; font: 14px/1.4 Inter, system-ui, sans-serif; color: #e5e7eb; }
.tab { font: 600 16px/1 'SR Oswald', Oswald, 'Arial Narrow', sans-serif; letter-spacing: .06em; background: #f5b700; color: #0b0d11;
  border: 0; border-radius: 4px; padding: 12px 14px; cursor: pointer; box-shadow: 0 6px 20px rgb(0 0 0 / .45); }
.panel { width: 380px; max-height: calc(100vh - 40px); overflow-y: auto; background: #111319; border: 1px solid #2a3040; border-top: 3px solid #f5b700; border-radius: 4px;
  box-shadow: 0 12px 40px rgb(0 0 0 / .55); padding: 16px; display: grid; gap: 12px; }
.head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.title { font: 600 18px/1 'SR Oswald', Oswald, 'Arial Narrow', sans-serif; letter-spacing: .06em; text-transform: uppercase; }
.team { color: #9ca3af; font-size: 14px; }
.close { background: none; border: 0; color: #9ca3af; font-size: 18px; cursor: pointer; padding: 4px 6px; }
.field { font: 600 14px/1 'SR Oswald', Oswald, 'Arial Narrow', sans-serif; letter-spacing: .06em; text-transform: uppercase; color: #9ca3af; }
select, input[type=search] { width: 100%; background: #0b0d11; color: #e5e7eb; border: 1px solid #2a3040; border-radius: 4px; padding: 10px; font: inherit; }
button.act { width: 100%; border-radius: 4px; padding: 11px 12px; cursor: pointer; font: 600 15px/1 'SR Oswald', Oswald, 'Arial Narrow', sans-serif;
  letter-spacing: .05em; text-transform: uppercase; border: 1px solid #2a3040; background: #1d212d; color: #e5e7eb; }
button.primary { background: #f5b700; border-color: #f5b700; color: #0b0d11; }
button:disabled { opacity: .5; cursor: default; }
.field select { margin-top: 6px; }
.picker { display: grid; gap: 8px; } .picker[hidden] { display: none; }
.count { color: #9ca3af; }
.link { background: none; border: 0; color: #f5b700; font: inherit; cursor: pointer; padding: 4px 6px; }
.stories { max-height: 260px; overflow-y: auto; border: 1px solid #2a3040; border-radius: 4px; }
.story { display: grid; grid-template-columns: auto auto 1fr; gap: 2px 8px; align-items: center; padding: 8px 10px; cursor: pointer; }
.story + .story { border-top: 1px solid #1d212d; } .story:hover { background: #161922; }
.story input { accent-color: #f5b700; margin: 0; } .story:has(input:disabled) { opacity: .5; cursor: default; }
.key { color: #f5b700; font-weight: 600; white-space: nowrap; } .name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.facts { grid-column: 2 / -1; color: #9ca3af; }
.more { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.more .act { font-size: 13px; padding: 9px 6px; }
:focus-visible { outline: 2px solid #f5b700; outline-offset: 2px; }
.result { min-height: 20px; font-size: 14px; color: #9ca3af; }
.result.ok { color: #10b981; } .result.err { color: #f87171; }
.note { font-size: 14px; color: #6b7280; }
`;

const BOARD_ID = /\/boards\/(\d+)/;
const STATUS_LABELS: Record<JiraIssuePayload['statusCategory'], string> = { new: 'To do', indeterminate: 'In progress', done: 'Done' };
const START_LABELS: Record<Activity, string> = { grooming: 'Start grooming', retro: 'Start retro', sync: 'Sync now' };

/** Floating Sprint Raid panel on the Jira page, isolated in a Shadow DOM so Jira's DOM is never touched. */
export class BoardPanel {
  private readonly root: ShadowRoot;
  private readonly wrap = document.createElement('div');
  private sprints: JiraSprint[] = [];
  private boardId = 0;
  private issues: JiraIssuePayload[] = [];
  private picks = new Set<string>();
  private busy = false;

  private readonly team = this.el('div', { className: 'team' });
  private readonly activity = this.el('select', { onchange: () => this.resetPicks() }, [
    this.el('option', { value: 'grooming', textContent: 'Grooming' }),
    this.el('option', { value: 'retro', textContent: 'Retro' }),
    this.el('option', { value: 'sync', textContent: 'Sync sprint status' }),
  ]);
  private readonly sprint = this.el('select', { onchange: () => void this.loadStories() });
  private readonly search = this.el('input', { type: 'search', placeholder: 'Search key or title', ariaLabel: 'Search stories', oninput: () => this.renderStories() });
  private readonly count = this.el('span', { className: 'count' });
  private readonly list = this.el('div', { className: 'stories' });
  private readonly picker = this.el('div', { className: 'picker' }, [
    this.search,
    this.el('div', { className: 'head' }, [
      this.count,
      this.el('span', {}, [
        this.button('All', 'link', () => this.pickVisible(true)),
        this.button('None', 'link', () => this.pickVisible(false)),
      ]),
    ]),
    this.list,
  ]);
  private readonly start = this.button('', 'act primary', () => this.startChosen());
  private readonly secondary = [
    this.button('Send as backlog', 'act', () => this.send((issues) => ({ type: 'sr:importBacklog', issues }))),
    this.button('Create sprint', 'act', () => this.send((_, sprint) => ({ type: 'sr:createSprint', sprint }))),
  ];
  private readonly result = this.el('div', { className: 'result' });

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
    this.sprints = [];
    this.issues = [];
    this.picks = new Set();
    this.wrap.replaceChildren(
      this.el('div', { className: 'panel' }, [
        this.el('div', { className: 'head' }, [
          this.el('div', {}, [this.el('div', { className: 'title', textContent: 'Sprint Raid' }), this.team]),
          this.el('button', { className: 'close', textContent: '✕', title: 'Close', onclick: () => this.renderTab() }),
        ]),
        this.field('Meeting', this.activity),
        this.field('Jira sprint', this.sprint),
        this.picker,
        this.start,
        this.el('div', { className: 'more' }, this.secondary),
        this.result,
        this.el('div', { className: 'note', textContent: 'Read-only: Sprint Raid never changes anything in Jira.' }),
      ]),
    );
    this.search.value = '';
    this.setBusy(true);
    this.renderStories();
    this.show(true, '', 'Loading…');

    const pairing = await this.ask({ type: 'sr:pairing' });
    if (!pairing.ok || !pairing.teamName) {
      this.show(false, 'Not paired: open the extension and paste your facilitator link');
      return;
    }
    this.team.textContent = pairing.teamName;
    this.boardId = Number(location.pathname.match(BOARD_ID)?.[1]);
    if (!this.boardId) {
      this.show(false, 'Open a Jira board to pick a sprint');
      return;
    }
    try {
      this.sprints = await this.jira.sprints(this.boardId);
    } catch (err) {
      this.show(false, (err as Error).message);
      return;
    }
    if (this.sprints.length === 0) {
      this.show(false, 'This board has no active, future or recently closed sprints');
      return;
    }
    this.sprint.replaceChildren(...this.sprints.map((s) => this.el('option', { value: String(s.id), textContent: `${s.name} (${s.state})` })));
    await this.loadStories();
  }

  /** Reads the chosen sprint's stories and ticks the usual ones for the chosen meeting. */
  private async loadStories(): Promise<void> {
    const sprintId = Number(this.sprint.value);
    this.setBusy(true);
    this.issues = [];
    this.resetPicks();
    this.show(true, '', 'Reading Jira…');
    try {
      this.issues = await this.jira.sprintIssues(sprintId, this.boardId);
      this.show(true, '', this.issues.length ? 'Pick the meeting and its stories.' : 'This sprint has no issues.');
    } catch (err) {
      this.show(false, (err as Error).message);
    } finally {
      this.setBusy(false);
      this.resetPicks();
    }
  }

  private get chosenActivity(): Activity {
    return this.activity.value as Activity;
  }

  private resetPicks(): void {
    this.picks = defaultPicks(this.chosenActivity, this.issues);
    this.renderStories();
  }

  private visibleIssues(): JiraIssuePayload[] {
    const q = this.search.value.trim().toLowerCase();
    return this.issues.filter((i) => `${i.key} ${i.title}`.toLowerCase().includes(q));
  }

  private renderStories(): void {
    const activity = this.chosenActivity;
    this.picker.hidden = activity === 'sync';
    this.list.replaceChildren(
      ...this.visibleIssues().map((issue) => {
        const box = this.el('input', { type: 'checkbox', checked: this.picks.has(issue.key), disabled: this.busy || !canPick(activity, issue) });
        box.onchange = () => {
          if (box.checked) this.picks.add(issue.key);
          else this.picks.delete(issue.key);
          this.updateStart();
        };
        const facts = [issue.points === null ? 'No points' : `${issue.points} SP`, STATUS_LABELS[issue.statusCategory]].join(' · ');
        return this.el('label', { className: 'story', title: issue.title }, [
          box,
          this.el('span', { className: 'key', textContent: issue.key }),
          this.el('span', { className: 'name', textContent: issue.title }),
          this.el('span', { className: 'facts', textContent: facts }),
        ]);
      }),
    );
    this.updateStart();
  }

  /** Ticks or clears the stories the search shows; hidden ones keep their tick. */
  private pickVisible(on: boolean): void {
    for (const issue of this.visibleIssues()) {
      if (on && canPick(this.chosenActivity, issue)) this.picks.add(issue.key);
      else if (!on) this.picks.delete(issue.key);
    }
    this.renderStories();
  }

  private updateStart(): void {
    const activity = this.chosenActivity;
    this.count.textContent = `${this.picks.size} of ${this.issues.length} picked`;
    this.start.textContent = START_LABELS[activity];
    this.start.disabled = this.busy || this.issues.length === 0 || (activity === 'grooming' && this.picks.size === 0);
  }

  private setBusy(busy: boolean): void {
    this.busy = busy;
    for (const c of [this.activity, this.sprint, this.search, ...this.secondary]) c.disabled = busy;
    this.updateStart();
  }

  /** Re-reads the sprint so points and statuses are current, then sends what `build` makes of it. */
  private async send(build: (issues: JiraIssuePayload[], sprint: JiraSprintPayload) => ExtensionRequest): Promise<void> {
    const sprint = this.sprints.find((s) => s.id === Number(this.sprint.value));
    if (!sprint) return;
    this.setBusy(true);
    this.renderStories();
    this.show(true, '', 'Reading Jira…');
    try {
      const issues = await this.jira.sprintIssues(sprint.id, this.boardId);
      if (issues.length === 0) throw new Error('This sprint has no issues to send');
      const req = build(issues, { jiraSprintId: sprint.id, name: sprint.name, startsAt: sprint.startDate, endsAt: sprint.endDate, issues });
      this.show(true, '', 'Sending to Sprint Raid…');
      const res = await this.ask(req);
      this.show(res.ok, res.message);
    } catch (err) {
      this.show(false, (err as Error).message);
    } finally {
      this.setBusy(false);
      this.renderStories();
    }
  }

  private startChosen(): Promise<void> {
    const activity = this.chosenActivity;
    return this.send((issues, sprint) => {
      if (activity === 'sync') return { type: 'sr:syncSprint', jiraSprintId: sprint.jiraSprintId, issues };
      const picked = issues.filter((i) => this.picks.has(i.key) && canPick(activity, i));
      if (activity === 'retro') return { type: 'sr:startRetro', sprint, keys: picked.map((i) => i.key) };
      if (picked.length === 0) throw new Error('The picked stories are no longer in this sprint');
      return { type: 'sr:startGrooming', issues: picked };
    });
  }

  private async ask(req: ExtensionRequest): Promise<ExtensionResponse> {
    try {
      return (await chrome.runtime.sendMessage(req)) as ExtensionResponse;
    } catch {
      return { ok: false, message: 'The extension was reloaded: refresh this Jira page' };
    }
  }

  private show(ok: boolean, message: string, neutral?: string): void {
    this.result.className = neutral ? 'result' : `result ${ok ? 'ok' : 'err'}`;
    this.result.textContent = neutral ?? message;
  }

  private field(text: string, control: HTMLElement): HTMLLabelElement {
    return this.el('label', { className: 'field', textContent: text }, [control]);
  }

  private button(text: string, className: string, onclick: () => unknown): HTMLButtonElement {
    return this.el('button', { type: 'button', className, textContent: text, onclick: () => void onclick() });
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
