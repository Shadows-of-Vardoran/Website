<script lang="ts">
  import { tick } from 'svelte';
  import { goto } from '$app/navigation';
  import { asset } from '$app/paths';
  import type MiniSearch from 'minisearch';
  import type { SearchResult } from 'minisearch';
  import { searchStore } from '$lib/codex/search.svelte';

  // Global Codex search. Mounted once from the root layout. The index loads
  // lazily on the first open and the MiniSearch instance is cached for the rest
  // of the page load. The index is a build artifact, so it is fetched from the
  // deployed site, not through fetchContent.
  const INDEX_PATH = '/content/codex/search-index.json';
  const SNIPPET_RADIUS = 70;
  const MAX_RESULTS = 40;

  interface IndexEntry {
    id: string;
    url: string;
    title: string;
    aliases: string[];
    tagline: string;
    collection: string;
    collectionName: string;
    headings: string;
    text: string;
  }

  interface ResultItem {
    id: string;
    url: string;
    title: string;
    tagline: string;
    collectionName: string;
    snippet: string;
  }

  interface ResultGroup {
    collectionName: string;
    items: ResultItem[];
  }

  let mini = $state.raw<MiniSearch<IndexEntry> | null>(null);
  let docs = new Map<string, IndexEntry>();
  let loadPromise: Promise<void> | null = null;
  let loadError = $state(false);
  let activeIndex = $state(0);
  let inputEl = $state<HTMLInputElement | null>(null);
  let listEl = $state<HTMLDivElement | null>(null);

  function ensureIndex(): Promise<void> {
    if (!loadPromise) {
      loadPromise = (async () => {
        const [{ default: MiniSearchCtor }, res] = await Promise.all([import('minisearch'), fetch(asset(INDEX_PATH))]);
        if (!res.ok) throw new Error(`Fetching '${INDEX_PATH}' returned ${res.status}.`);
        const data = (await res.json()) as { entries: IndexEntry[] };
        const instance = new MiniSearchCtor<IndexEntry>({
          fields: ['title', 'aliases', 'tagline', 'headings', 'text'],
          storeFields: ['title', 'url', 'collectionName', 'tagline'],
          extractField: (doc, field) => {
            const value = (doc as unknown as Record<string, unknown>)[field];
            return Array.isArray(value) ? value.join(' ') : (value as string);
          },
          searchOptions: { boost: { title: 4, aliases: 3, tagline: 2, headings: 1.5 }, prefix: true, fuzzy: 0.2 },
        });
        instance.addAll(data.entries);
        docs = new Map(data.entries.map((e) => [e.id, e]));
        mini = instance;
      })().catch((e) => {
        console.error('[codex] Could not load the search index.', e);
        loadError = true;
        // Allow a retry on the next open.
        loadPromise = null;
      });
    }
    return loadPromise;
  }

  // The snippet comes from the highest boosted field that matched, after the
  // title. A title match shows the tagline, because the title is already shown.
  const SNIPPET_FIELDS = ['aliases', 'tagline', 'headings', 'text'] as const;

  function buildSnippet(result: SearchResult, doc: IndexEntry | undefined): string {
    if (!doc) return '';
    const terms = Object.keys(result.match);
    const matchedFields = new Set(terms.flatMap((t) => result.match[t]));
    for (const field of SNIPPET_FIELDS) {
      if (!matchedFields.has(field)) continue;
      const source = field === 'aliases' ? doc.aliases.join(', ') : doc[field];
      const hit = findTermIndex(source, terms);
      if (hit !== -1) return cut(source, hit);
    }
    return doc.tagline || cut(doc.text, 0);
  }

  function findTermIndex(source: string, terms: string[]): number {
    const lower = source.toLowerCase();
    let best = -1;
    for (const term of terms) {
      const i = lower.indexOf(term.toLowerCase());
      if (i !== -1 && (best === -1 || i < best)) best = i;
    }
    return best;
  }

  function cut(source: string, at: number): string {
    const start = Math.max(0, at - SNIPPET_RADIUS);
    const end = Math.min(source.length, at + SNIPPET_RADIUS);
    return (start > 0 ? '...' : '') + source.slice(start, end).trim() + (end < source.length ? '...' : '');
  }

  let groups = $derived.by<ResultGroup[]>(() => {
    const q = searchStore.query.trim();
    if (!mini || !q) return [];
    const results = mini.search(q).slice(0, MAX_RESULTS);
    const byName = new Map<string, ResultGroup>();
    for (const r of results) {
      const item: ResultItem = {
        id: String(r.id),
        url: r.url as string,
        title: r.title as string,
        tagline: (r.tagline as string) ?? '',
        collectionName: r.collectionName as string,
        snippet: buildSnippet(r, docs.get(String(r.id))),
      };
      let group = byName.get(item.collectionName);
      if (!group) {
        group = { collectionName: item.collectionName, items: [] };
        byName.set(item.collectionName, group);
      }
      group.items.push(item);
    }
    return [...byName.values()];
  });

  let flat = $derived(groups.flatMap((g) => g.items));

  let queryTokens = $derived(
    searchStore.query
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length > 0)
  );

  // Splits text into plain and matched parts for the result highlight.
  function markParts(text: string): { text: string; hit: boolean }[] {
    if (!text || queryTokens.length === 0) return [{ text, hit: false }];
    const lower = text.toLowerCase();
    const ranges: { start: number; end: number }[] = [];
    for (const t of queryTokens) {
      let i = lower.indexOf(t);
      while (i !== -1) {
        ranges.push({ start: i, end: i + t.length });
        i = lower.indexOf(t, i + t.length);
      }
    }
    if (ranges.length === 0) return [{ text, hit: false }];
    ranges.sort((a, b) => a.start - b.start);
    const parts: { text: string; hit: boolean }[] = [];
    let cursor = 0;
    for (const r of ranges) {
      if (r.start < cursor) {
        if (r.end > cursor) {
          parts.push({ text: text.slice(cursor, r.end), hit: true });
          cursor = r.end;
        }
        continue;
      }
      if (r.start > cursor) parts.push({ text: text.slice(cursor, r.start), hit: false });
      parts.push({ text: text.slice(r.start, r.end), hit: true });
      cursor = r.end;
    }
    if (cursor < text.length) parts.push({ text: text.slice(cursor), hit: false });
    return parts;
  }

  // Reset the selection whenever the result list changes.
  $effect(() => {
    if (flat) activeIndex = 0;
  });

  // Load the index and focus the input each time the modal opens.
  $effect(() => {
    if (!searchStore.open) return;
    loadError = false;
    ensureIndex();
    tick().then(() => {
      inputEl?.focus();
      inputEl?.select();
    });
  });

  function close() {
    searchStore.closeSearch();
  }

  function openResult(item: ResultItem) {
    const q = searchStore.query.trim();
    close();
    // Result urls already carry ?page=..., so the query appends with &.
    goto(q ? `${item.url}&q=${encodeURIComponent(q)}` : item.url);
  }

  function scrollActiveIntoView() {
    tick().then(() => {
      listEl?.querySelector<HTMLElement>(`[data-result-index="${activeIndex}"]`)?.scrollIntoView({ block: 'nearest' });
    });
  }

  function onInputKeydown(e: KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (flat.length > 0) activeIndex = (activeIndex + 1) % flat.length;
      scrollActiveIntoView();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (flat.length > 0) activeIndex = (activeIndex - 1 + flat.length) % flat.length;
      scrollActiveIntoView();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const item = flat[activeIndex];
      if (item) openResult(item);
    }
  }

  function onWindowKeydown(e: KeyboardEvent) {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (searchStore.open) close();
      else searchStore.openSearch();
      return;
    }
    if (e.key === 'Escape' && searchStore.open) {
      e.preventDefault();
      close();
    }
  }
</script>

<svelte:window onkeydown={onWindowKeydown} />

{#if searchStore.open}
  <div class="fixed inset-0 z-60 flex items-start justify-center pt-[12vh] max-md:pt-4 px-4">
    <button class="absolute inset-0 bg-black/70 backdrop-blur-[2px] cursor-default" onclick={close} aria-label="Close search" tabindex="-1"></button>

    <div
      class="relative w-full max-w-2xl max-h-[70vh] max-md:max-h-[85vh] flex flex-col rounded-lg border border-tprimary-900/50 bg-background-900/95 shadow-2xl shadow-black/60"
      role="dialog"
      aria-modal="true"
      aria-label="Search the Codex"
    >
      <div class="flex items-center gap-2 px-4 py-3 border-b border-tprimary-900/40 shrink-0">
        <i class="mdi mdi-magnify text-xl text-tprimary-500"></i>
        <input
          bind:this={inputEl}
          bind:value={searchStore.query}
          onkeydown={onInputKeydown}
          type="text"
          placeholder="Search the Codex"
          aria-label="Search the Codex"
          autocomplete="off"
          spellcheck="false"
          class="flex-1 bg-transparent text-tprimary placeholder:text-tprimary-700 focus:outline-none text-base"
        />
        <kbd class="hidden md:inline px-1.5 py-0.5 rounded-sm border border-tprimary-900/50 bg-background-800/60 text-[0.65rem] leading-none font-mono text-tprimary-500">Esc</kbd>
      </div>

      <div bind:this={listEl} class="overflow-y-auto scrollbar-hidden flex-1 min-h-0 py-2">
        {#if loadError}
          <div class="px-4 py-6 text-center text-tprimary-500 italic">The search index could not load. Close the search and try again.</div>
        {:else if !mini}
          <div class="px-4 py-6 text-center text-tprimary-500 italic animate-pulse">Loading the search index...</div>
        {:else if !searchStore.query.trim()}
          <div class="px-4 py-6 text-center text-tprimary-600 italic">Type a name, a place, or a word from any Codex entry.</div>
        {:else if flat.length === 0}
          <div class="px-4 py-6 text-center text-tprimary-500 italic">No Codex entries match this search.</div>
        {:else}
          {#each groups as group (group.collectionName)}
            <div class="px-2 pb-2">
              <div class="flex items-center justify-between px-2 pt-2 pb-1 text-xs font-cinzel uppercase tracking-wider text-tprimary-500">
                <span>{group.collectionName}</span>
                <span class="text-tprimary-700">{group.items.length} {group.items.length === 1 ? 'entry' : 'entries'}</span>
              </div>
              {#each group.items as item (item.id)}
                {@const index = flat.indexOf(item)}
                <button
                  data-result-index={index}
                  onclick={() => openResult(item)}
                  onmousemove={() => (activeIndex = index)}
                  class="w-full text-left px-3 py-2 rounded cursor-pointer border-l-2 transition-colors {index === activeIndex
                    ? 'bg-background-700/60 border-tprimary-400'
                    : 'border-transparent hover:bg-background-800/50'}"
                >
                  <div class="font-cinzel text-tprimary font-semibold">
                    {#each markParts(item.title) as part, i (i)}{#if part.hit}<mark class="search-result-mark">{part.text}</mark>{:else}{part.text}{/if}{/each}
                  </div>
                  {#if item.snippet}
                    <div class="text-sm text-tprimary-400 leading-snug line-clamp-2">
                      {#each markParts(item.snippet) as part, i (i)}{#if part.hit}<mark class="search-result-mark">{part.text}</mark>{:else}{part.text}{/if}{/each}
                    </div>
                  {/if}
                </button>
              {/each}
            </div>
          {/each}
        {/if}
      </div>

      <div class="hidden md:flex items-center gap-4 px-4 py-2 border-t border-tprimary-900/40 text-[0.7rem] text-tprimary-600 shrink-0">
        <span><kbd class="font-mono">Up</kbd> <kbd class="font-mono">Down</kbd> to move</span>
        <span><kbd class="font-mono">Enter</kbd> to open</span>
        <span><kbd class="font-mono">Esc</kbd> to close</span>
      </div>
    </div>
  </div>
{/if}

<style>
  .search-result-mark {
    background-color: color-mix(in srgb, var(--color-teal-700) 35%, transparent);
    color: inherit;
    border-radius: 0.15rem;
    padding: 0 0.1rem;
  }
</style>
