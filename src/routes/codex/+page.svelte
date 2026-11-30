<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import ScrollIndicator from '$lib/components/ScrollIndicator.svelte';
  import { fetchContent } from '$lib/fetchContent';
  import { useMarked } from '$lib/useMarked';
  import { loadManifest } from '$lib/codex/manifest';
  import { openSearch } from '$lib/codex/search.svelte';
  import Sidebar from './Sidebar.svelte';
  import HomeView from './HomeView.svelte';
  import CollectionView from './CollectionView.svelte';
  import EntryArticle from './EntryArticle.svelte';
  import PickerLayout from './PickerLayout.svelte';
  import TabsLayout from './TabsLayout.svelte';
  import type { CodexCollection, CodexEntry, CodexManifest } from '$lib/codex/types';

  // Single wiki style page. The left sidebar picks the content, the content
  // panel swaps in place, and the query string carries the selection so every
  // view stays shareable and back and forward work.
  //
  // URL scheme:
  //   /codex                              home view
  //   ?page=<collection>                  collection view
  //   ?page=<collection>/<slug>            entry, specialty, or command tab
  //   &tab=leveling                       leveling tab of a specialty
  //   &q=<query>                          search handoff, highlights matches
  const { parse } = useMarked();

  let loading = $state(true);
  let manifest = $state<CodexManifest | null>(null);
  let hubHtml = $state('');
  let scrollElement = $state<HTMLElement | null>(null);
  let sidebarOpen = $state(false);

  let selection = $derived.by(() => {
    const raw = page.url.searchParams.get('page')?.trim() ?? '';
    if (!raw) return { collectionId: undefined, entrySlug: undefined };
    const slash = raw.indexOf('/');
    const collectionId = slash === -1 ? raw : raw.slice(0, slash);
    const entrySlug = slash === -1 || slash === raw.length - 1 ? undefined : raw.slice(slash + 1);
    if (!collectionId) return { collectionId: undefined, entrySlug: undefined };
    return { collectionId, entrySlug };
  });

  // Search handoff from the search modal. The content views highlight these
  // terms. Any sidebar or tab navigation builds a fresh URL without q, so the
  // marks clear when you navigate on.
  let highlightQuery = $derived(page.url.searchParams.get('q')?.trim() ?? '');

  let tabParam = $derived(page.url.searchParams.get('tab') === 'leveling' ? ('leveling' as const) : ('description' as const));

  let collection = $derived.by<CodexCollection | null>(() => {
    if (!manifest || !selection.collectionId) return null;
    return manifest.collections.find((c) => c.id === selection.collectionId) ?? null;
  });

  let entry = $derived.by<CodexEntry | null>(() => {
    if (!collection || !selection.entrySlug) return null;
    return collection.entries.find((e) => e.slug === selection.entrySlug) ?? null;
  });

  let layout = $derived(collection?.layout ?? 'grid');
  let loadFailed = $derived(!loading && manifest === null);
  let collectionNotFound = $derived(!loading && manifest !== null && selection.collectionId !== undefined && collection === null);
  let entryNotFound = $derived(!loading && collection !== null && selection.entrySlug !== undefined && entry === null);

  function navigateToHome() {
    goto(resolve('/codex'));
  }

  function navigateToCollection(c: CodexCollection) {
    goto(`${resolve('/codex')}?page=${c.id}`);
  }

  function navigateToEntry(c: CodexCollection, e: CodexEntry) {
    goto(`${resolve('/codex')}?page=${c.id}/${e.slug}`);
  }

  function navigateToSpec(c: CodexCollection, slug: string, tab: 'description' | 'leveling') {
    goto(`${resolve('/codex')}?page=${c.id}/${slug}${tab === 'leveling' ? '&tab=leveling' : ''}`);
  }

  // Opens a random entry from any collection.
  function navigateToRandom() {
    if (!manifest) return;
    const pool: { c: CodexCollection; e: CodexEntry }[] = [];
    for (const c of manifest.collections) {
      for (const e of c.entries) pool.push({ c, e });
    }
    if (pool.length === 0) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    navigateToEntry(pick.c, pick.e);
  }

  // Reset the content scroll and close the mobile drawer whenever the
  // selection changes, including through back and forward navigation.
  let lastSelection = '';
  $effect(() => {
    const sel = page.url.searchParams.get('page') ?? '';
    const el = scrollElement;
    const changed = sel !== lastSelection;
    lastSelection = sel;
    if (!changed) return;
    sidebarOpen = false;
    if (el) el.scrollTop = 0;
  });

  onMount(async () => {
    const [m, hubRes] = await Promise.all([loadManifest(), fetchContent('codex/_hub.md')]);
    manifest = m;
    if (hubRes.ok) hubHtml = await parse(await hubRes.text());
    loading = false;
  });
</script>

<div class="flex flex-col h-full w-full bg-background-900/50 overflow-hidden">
  <!-- Top strip: navigation toggle, the search bar, and page utilities. -->
  <div class="flex items-center gap-3 pl-3 pr-8 max-md:pr-4 pt-3 pb-3 shrink-0 border-b border-tprimary-900/20">
    <button
      onclick={() => (sidebarOpen = !sidebarOpen)}
      class="lg:hidden text-tprimary hover:text-tprimary-200 hover:bg-background-800/50 rounded-md p-1.5 cursor-pointer transition-colors"
      aria-label="Toggle Codex navigation"
    >
      <i class="mdi mdi-menu text-2xl"></i>
    </button>
    <div class="relative w-full max-w-3xl">
      <i class="mdi mdi-magnify absolute left-2.5 top-1/2 -translate-y-1/2 text-tprimary-600 pointer-events-none"></i>
      <!-- Read only focus target. Focus or click opens the global search modal. -->
      <input
        type="text"
        readonly
        onfocus={() => openSearch()}
        onclick={() => openSearch()}
        placeholder="Search the Codex"
        aria-label="Search the Codex"
        class="w-full pl-9 pr-16 py-1.5 text-sm rounded bg-background-900/70 border border-tprimary-900/50 text-tprimary placeholder:text-tprimary-700 cursor-pointer hover:border-tprimary-700 focus:outline-none transition-colors"
      />
      <span class="hidden md:flex absolute right-2 top-1/2 -translate-y-1/2 items-center gap-1 pointer-events-none select-none">
        <kbd class="px-1.5 py-0.5 rounded-sm border border-tprimary-900/50 bg-background-800/60 text-[0.65rem] leading-none font-mono text-tprimary-500">Ctrl</kbd>
        <kbd class="px-1.5 py-0.5 rounded-sm border border-tprimary-900/50 bg-background-800/60 text-[0.65rem] leading-none font-mono text-tprimary-500">K</kbd>
      </span>
    </div>

    <div class="grow"></div>

    <!-- Page utilities. -->
    <button
      onclick={navigateToRandom}
      class="flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-tprimary-900/40 bg-background-900/70 hover:bg-tprimary-900/50 text-tprimary-300 text-sm font-cinzel uppercase tracking-wider hover:text-tprimary transition-colors cursor-pointer"
      aria-label="Open a random Codex entry"
      title="Open a random Codex entry"
    >
      <i class="mdi mdi-dice-d20 text-base"></i>
      <span class="max-md:hidden">Random</span>
    </button>
  </div>

  <div class="flex flex-1 min-h-0 overflow-hidden">
    {#if sidebarOpen}
      <button class="lg:hidden fixed inset-0 z-40 bg-black/70 cursor-pointer" onclick={() => (sidebarOpen = false)} aria-label="Close navigation"></button>
    {/if}

    {#if manifest}
      <Sidebar
        {manifest}
        activeCollection={collection}
        activeEntry={entry}
        open={sidebarOpen}
        onhome={navigateToHome}
        oncollection={navigateToCollection}
        onentry={navigateToEntry}
      />
    {/if}

    <main class="flex flex-col relative flex-1 min-w-0">
      {#if scrollElement}
        <ScrollIndicator {scrollElement} direction="up" />
      {/if}

      <div bind:this={scrollElement} class="overflow-y-auto flex-1 p-8 max-md:p-4 scrollbar-hidden marked">
        {#if loading}
          <div class="flex items-center justify-center h-64">
            <div class="text-tprimary-500 font-cinzel text-lg animate-pulse">Loading Codex...</div>
          </div>
        {:else if loadFailed}
          <div class="flex items-center justify-center h-64">
            <div class="text-tprimary-500 italic">The Codex could not load. Check the console for details.</div>
          </div>
        {:else if collectionNotFound || entryNotFound}
          <div class="flex flex-col items-center justify-center h-64 gap-4">
            <i class="mdi mdi-book-open-page-variant text-4xl text-tprimary-700"></i>
            <div class="text-tprimary-500 italic">No Codex page lives at this address.</div>
            <button
              onclick={navigateToHome}
              class="px-4 py-2 rounded-lg border border-tprimary-900/40 bg-background-800/60 text-tprimary-300 font-cinzel uppercase tracking-wider text-sm hover:bg-background-700/60 transition-colors cursor-pointer"
            >
              Back to the Codex
            </button>
          </div>
        {:else if collection}
          {@const col = collection}
          {#if layout === 'picker'}
            {#key col.id}
              <PickerLayout collection={col} selectedSlug={entry?.slug} tab={tabParam} {highlightQuery} onnavigate={(slug, tab) => navigateToSpec(col, slug, tab)} />
            {/key}
          {:else if layout === 'tabs'}
            {#key col.id}
              <TabsLayout collection={col} selectedSlug={entry?.slug} {highlightQuery} onnavigate={(slug) => goto(`${resolve('/codex')}?page=${col.id}/${slug}`)} />
            {/key}
          {:else if entry}
            {@const ent = entry}
            <EntryArticle collection={col} entry={ent} {highlightQuery} onhome={navigateToHome} oncollection={navigateToCollection} />
          {:else}
            {#key col.id}
              <CollectionView collection={col} onentry={navigateToEntry} />
            {/key}
          {/if}
        {:else if manifest}
          <HomeView {manifest} {hubHtml} oncollection={navigateToCollection} />
        {/if}
      </div>

      {#if scrollElement}
        <ScrollIndicator {scrollElement} direction="down" />
      {/if}
    </main>
  </div>
</div>

<style>
  /* Marks from the shared helpers in $lib/codex/highlight.ts. Used by the search
     handoff and by the commands tab filter. */
  :global(.search-highlight) {
    background-color: color-mix(in srgb, var(--color-teal-700) 35%, transparent);
    color: inherit;
    border-radius: 0.15rem;
    padding: 0 0.1rem;
  }
</style>
