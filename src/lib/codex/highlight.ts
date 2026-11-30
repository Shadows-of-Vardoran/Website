// Search highlight helpers. Ported from src/routes/season-3/+page.svelte. The
// commands tab filter and the search handoff (?q=) both use them. The matching
// <mark class="search-highlight"> style lives in src/routes/codex/+page.svelte.

export function applyCommandHighlight(el: HTMLElement, query: string) {
  el.querySelectorAll('mark.search-highlight').forEach((mark) => {
    const parent = mark.parentNode;
    if (!parent) return;
    while (mark.firstChild) parent.insertBefore(mark.firstChild, mark);
    parent.removeChild(mark);
  });

  el.normalize();

  const trimmed = query.trim();
  if (!trimmed) return;
  const tokens = trimmed.toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return;

  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const textNodes: Text[] = [];
  while (walker.nextNode()) textNodes.push(walker.currentNode as Text);
  for (const node of textNodes) {
    wrapCommandMatches(node, tokens);
  }
}

export function wrapCommandMatches(node: Text, tokens: string[]) {
  const text = node.textContent || '';
  if (!text) return;
  const lower = text.toLowerCase();
  const ranges: { start: number; end: number }[] = [];
  for (const token of tokens) {
    let idx = lower.indexOf(token);
    while (idx !== -1) {
      ranges.push({ start: idx, end: idx + token.length });
      idx = lower.indexOf(token, idx + token.length);
    }
  }
  if (ranges.length === 0) return;

  ranges.sort((a, b) => a.start - b.start);
  const merged: { start: number; end: number }[] = [];
  for (const r of ranges) {
    const last = merged[merged.length - 1];
    if (last && r.start <= last.end) {
      last.end = Math.max(last.end, r.end);
    } else {
      merged.push({ start: r.start, end: r.end });
    }
  }

  const parent = node.parentNode as HTMLElement;
  if (!parent || parent.closest('mark.search-highlight')) return;

  const frag = document.createDocumentFragment();
  let cursor = 0;
  for (const r of merged) {
    if (r.start > cursor) frag.appendChild(document.createTextNode(text.slice(cursor, r.start)));
    const mark = document.createElement('mark');
    mark.className = 'search-highlight';
    mark.textContent = text.slice(r.start, r.end);
    frag.appendChild(mark);
    cursor = r.end;
  }
  if (cursor < text.length) frag.appendChild(document.createTextNode(text.slice(cursor)));
  parent.replaceChild(frag, node);
}
