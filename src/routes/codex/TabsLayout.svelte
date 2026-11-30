<script lang="ts">
  import { onMount } from 'svelte';
  import { fetchContent } from '$lib/fetchContent';
  import { useMarked, type WikiLinkMap } from '$lib/useMarked';
  import { applyCommandHighlight } from '$lib/codex/highlight';
  import type { CodexCollection } from '$lib/codex/types';

  // Commands style tab layout. All tab files load once on mount, so the search
  // box can filter tabs by content. The parent owns the URL, so tab selection
  // flows out through onnavigate.
  const { parse } = useMarked();

  let {
    collection,
    selectedSlug,
    highlightQuery = '',
    wikiLinks,
    onnavigate,
  }: {
    collection: CodexCollection;
    selectedSlug: string | undefined;
    // Search handoff from the global search modal, the ?q= param.
    highlightQuery?: string;
    wikiLinks?: WikiLinkMap;
    onnavigate: (slug: string) => void;
  } = $props();

  let commandSearch = $state('');
  let commandContentEl: HTMLDivElement | undefined = $state();
  let rawBySlug = $state<Record<string, string>>({});
  let htmlBySlug = $state<Record<string, string>>({});

  let activeTab = $derived.by<string>(() => {
    if (selectedSlug && collection.entries.some((e) => e.slug === selectedSlug)) return selectedSlug;
    return collection.entries[0]?.slug ?? '';
  });

  let commandMatchingTabs = $derived.by(() => {
    if (!commandSearch.trim()) return new Set<string>();
    const tokens = commandSearch
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length > 0);
    const matches = new Set<string>();
    for (const tab of collection.entries) {
      const haystack = ((rawBySlug[tab.slug] || '') + ' ' + tab.name).toLowerCase();
      if (tokens.every((t) => haystack.includes(t))) {
        matches.add(tab.slug);
      }
    }
    return matches;
  });

  function selectTab(slug: string) {
    onnavigate(slug);
  }

  // The tab filter box wins while it has text. Otherwise the search handoff
  // query highlights the active tab. An empty query removes all marks.
  $effect(() => {
    const el = commandContentEl;
    const query = commandSearch.trim() ? commandSearch : highlightQuery;
    if (!el) return;
    applyCommandHighlight(el, query);
  });

  onMount(async () => {
    const responses = await Promise.all(collection.entries.map((e) => fetchContent(`codex/${collection.id}/${e.slug}.md`)));
    const raw: Record<string, string> = {};
    const html: Record<string, string> = {};
    await Promise.all(
      responses.map(async (res, i) => {
        const entry = collection.entries[i];
        if (!res.ok) return;
        const text = await res.text();
        raw[entry.slug] = text;
        html[entry.slug] = await parse(text, { wikiLinks });
      })
    );
    rawBySlug = raw;
    htmlBySlug = html;
  });
</script>

<div class="flex items-center justify-end gap-3 mb-3">
  <div class="relative max-w-60 w-full">
    <i class="mdi mdi-magnify absolute left-2.5 top-1/2 -translate-y-1/2 text-tprimary-600 pointer-events-none text-lg"></i>
    <input
      type="text"
      bind:value={commandSearch}
      placeholder="Search commands"
      class="w-full pl-9 pr-8 py-1.5 rounded bg-background-800/70 border border-tprimary-900/40 text-sm text-tprimary placeholder:text-tprimary-800 focus:outline-none focus:border-tprimary-600 transition-colors"
    />
    {#if commandSearch}
      <button
        type="button"
        aria-label="Clear search"
        onclick={() => (commandSearch = '')}
        class="absolute right-2 top-1/2 -translate-y-1/2 text-tprimary-700 hover:text-tprimary cursor-pointer"
      >
        <i class="mdi mdi-close text-base"></i>
      </button>
    {/if}
  </div>
</div>

<div class="grid grid-cols-1 md:grid-cols-[150px_1fr] gap-3 items-start">
  <div class="flex md:flex-col gap-0.5 overflow-x-auto scrollbar-hidden md:overflow-visible pb-2 md:pb-0 md:border-r md:border-tprimary-900/30 md:pr-1.5">
    {#each collection.entries as tab (tab.slug)}
      <button
        onclick={() => selectTab(tab.slug)}
        class="flex items-center gap-2 w-full px-2.5 py-1.5 rounded text-left whitespace-nowrap text-sm font-cinzel transition-colors cursor-pointer border-l-2 {activeTab ===
        tab.slug
          ? 'bg-background-700/60 text-tprimary font-bold border-tprimary-400'
          : 'text-tprimary-500 hover:bg-background-800/40 hover:text-tprimary-100 border-transparent'} {commandSearch.trim()
          ? commandMatchingTabs.has(tab.slug)
            ? 'bg-orange-900/60! text-orange-200! font-semibold'
            : 'opacity-30 hover:opacity-60'
          : ''}"
      >
        {tab.name}
      </button>
    {/each}
  </div>

  <div class="min-w-0">
    {#each collection.entries as tab (tab.slug)}
      {#if activeTab === tab.slug}
        <div class="scroll-mt-8 rounded-lg border border-tprimary-900/30 bg-background-800/40 px-2 py-3">
          {#if htmlBySlug[tab.slug]}
            <div bind:this={commandContentEl} class="marked text-[0.925rem]">{@html htmlBySlug[tab.slug]}</div>
          {:else}
            <div class="text-tprimary-500 italic">Commands coming soon.</div>
          {/if}
        </div>
      {/if}
    {/each}
  </div>
</div>
