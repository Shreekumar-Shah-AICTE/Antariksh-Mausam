/** Splits an answer into paragraphs and bullet lists; the model may use "* " or "- " bullets. */

export type Block = { readonly kind: 'p'; readonly text: string } | { readonly kind: 'ul'; readonly items: readonly string[] };

const BULLET = /^\s*[*•-]\s+/u;

/** Plain-text blocks, with markdown emphasis marks removed. O(n) in the text length. */
export function toBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  for (const raw of text.split(/\n+/u)) {
    const line = raw.replace(/\*\*|__/gu, '').trim();
    if (line === '') continue;
    const last = blocks.at(-1);
    if (!BULLET.test(line)) blocks.push({ kind: 'p', text: line });
    else if (last?.kind === 'ul') blocks[blocks.length - 1] = { kind: 'ul', items: [...last.items, line.replace(BULLET, '')] };
    else blocks.push({ kind: 'ul', items: [line.replace(BULLET, '')] });
  }
  return blocks;
}
