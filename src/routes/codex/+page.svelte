<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import ScrollIndicator from '$lib/components/ScrollIndicator.svelte';
  import { fetchContent } from '$lib/fetchContent';
  import { useMarked } from '$lib/useMarked';
  import { loadManifest } from '$lib/codex/manifest';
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
  <!-- Top strip: navigation toggle plus the search bar. Phase 2 wires the input. -->
  <div class="flex items-center gap-3 px-8 max-md:px-4 pt-4 shrink-0">
    <button onclick={() => (sidebarOpen = !sidebarOpen)} class="lg:hidden text-tprimary hover:text-tprimary-200 cursor-pointer p-1" aria-label="Toggle Codex navigation">
      <i class="mdi mdi-menu text-2xl"></i>
    </button>
    <div class="relative flex-1 max-w-3xl">
      <i class="mdi mdi-magnify absolute left-3 top-1/2 -translate-y-1/2 text-tprimary-600 pointer-events-none text-lg"></i>
      <!-- Phase 2 wires this stub into the global search modal. It is disabled on purpose. -->
      <input
        type="text"
        disabled
        placeholder="Search the Codex (coming soon)"
        class="w-full pl-10 pr-4 py-2 rounded-lg bg-background-800/70 border border-tprimary-900/40 text-tprimary placeholder:text-tprimary-800 cursor-not-allowed opacity-70 focus:outline-none"
      />
    </div>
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
              <PickerLayout collection={col} selectedSlug={entry?.slug} tab={tabParam} onnavigate={(slug, tab) => navigateToSpec(col, slug, tab)} />
            {/key}
          {:else if layout === 'tabs'}
            {#key col.id}
              <TabsLayout collection={col} selectedSlug={entry?.slug} onnavigate={(slug) => goto(`${resolve('/codex')}?page=${col.id}/${slug}`)} />
            {/key}
          {:else if entry}
            {@const ent = entry}
            <EntryArticle collection={col} entry={ent} onhome={navigateToHome} oncollection={navigateToCollection} />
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
