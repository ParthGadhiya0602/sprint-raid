const MAX_LENGTH = 4000;
const BLOCK_NODES = new Set(['paragraph', 'heading', 'listItem', 'codeBlock', 'blockquote']);

interface AdfNode { type?: string; text?: string; content?: AdfNode[] }

/**
 * Plain text from a Jira description. The agile API returns wiki-markup strings,
 * the platform API returns Atlassian Document Format (ADF) objects; both are handled.
 */
export function adfToText(doc: unknown): string {
  if (doc == null) return '';
  if (typeof doc === 'string') return doc.trim().slice(0, MAX_LENGTH);
  const parts: string[] = [];
  const walk = (node: AdfNode) => {
    if (typeof node.text === 'string') parts.push(node.text);
    node.content?.forEach(walk);
    if (node.type && BLOCK_NODES.has(node.type)) parts.push('\n');
  };
  if (typeof doc === 'object') walk(doc as AdfNode);
  return parts.join('').replace(/\n{3,}/g, '\n\n').trim().slice(0, MAX_LENGTH);
}
