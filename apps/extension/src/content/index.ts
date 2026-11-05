import { BoardPanel } from './board-panel';
import { JiraReader } from './jira-reader';

// One panel per page; Jira is a single-page app, so the panel reads the board id from the URL when opened.
if (!document.querySelector('sprint-raid-panel')) new BoardPanel(new JiraReader());
