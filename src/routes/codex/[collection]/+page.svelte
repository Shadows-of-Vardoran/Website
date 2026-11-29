<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import ScrollIndicator from '$lib/components/ScrollIndicator.svelte';
  import { fetchContent } from '$lib/fetchContent';
  import { useMarked } from '$lib/useMarked';
  import { findCollection, loadManifest } from '$lib/codex/manifest';
  import EntryCard from '$lib/codex/components/EntryCard.svelte';
  import PickerLayout from './PickerLayout.svelte';
  import TabsLayout from './TabsLayout.svelte';
  import type { CodexCollection, CodexEntry, CodexManifest } from '$lib/codex/types';

  const { parse } = useMarked();

  let loading = $state(true);
  let manifest = $state<CodexManifest | null>(null);
  let descriptionHtml = $state('');
  let introHtml = $state('');
  let scrollElement = $state<HTMLElement | null>(null);

  let collection = $derived.by<CodexCollection | null>(() => {
    if (!manifest) return null;
    const id = page.params.collection;
    return (id ? findCollection(manifest, id) : undefined) ?? null;
  });

  let layout = $derived(collection?.layout ?? 'grid');
  let loadFailed = $derived(!loading && manifest === null);

  // Loads the collection description and the optional collection level intro
  // file (_intro.md) whenever the collection changes.
  let introToken = 0;
  $effect(() => {
    const c = collection;
    const token = ++introToken;
    descriptionHtml = '';
    introHtml = '';
    if (!c) return;
    (async () => {
      const [description, intro] = await Promise.all([
        c.description ? parse(c.description) : Promise.resolve(''),
        fetchContent(`codex/${c.id}/_intro.md`).then(async (res) => (res.ok ? await parse(await res.text()) : '')),
      ]);
      if (token !== introToken) return;
      descriptionHtml = description;
      introHtml = intro;
    })();
  });

  function openEntry(c: CodexCollection, entry: CodexEntry) {
    goto(resolve('/codex/[collection]/[slug]', { collection: c.id, slug: entry.slug }));
  }

  onMount(async () => {
    manifest = await loadManifest();
    loading = false;
  });
</script>

<div class="flex w-full h-full bg-background-900/50 overflow-hidden">
  <main class="flex flex-col relative w-full">
    {#if scrollElement}
      <ScrollIndicator {scrollElement} direction="up" />
    {/if}

    <div bind:this={scrollElement} class="flex flex-col overflow-y-auto p-8 max-md:p-4 scrollbar-hidden marked">
      {#if loading}
        <div class="flex items-center justify-center h-64">
          <div class="text-tprimary-500 font-cinzel text-lg animate-pulse">Loading Codex...</div>
        </div>
      {:else if collection}
        {@const col = collection}
        <section class="mb-12 scroll-mt-8">
          <div class="fade-background-up p-4 rounded-lg">
            <h1 class="text-3xl max-md:text-2xl font-cinzel font-bold text-tprimary mb-4">{col.name}</h1>
            {#if descriptionHtml}
              <div class="mb-6">{@html descriptionHtml}</div>
            {/if}
            {#if introHtml}
              <div class="mb-6">{@html introHtml}</div>
            {/if}

            {#if layout === 'grid'}
              {@const featured = col.entries.filter((e) => e.featured)}
              {@const wide = col.entries.filter((e) => e.wide)}
              {@const rest = col.entries.filter((e) => !e.featured && !e.wide)}
              {#each featured as entry (entry.slug)}
                <EntryCard {entry} featured onclick={() => openEntry(col, entry)} />
              {/each}
              {#if rest.length > 0}
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {#each rest as entry (entry.slug)}
                    <EntryCard {entry} onclick={() => openEntry(col, entry)} />
                  {/each}
                </div>
              {/if}
              {#each wide as entry (entry.slug)}
                <div class="mt-4">
                  <EntryCard {entry} onclick={() => openEntry(col, entry)} />
                </div>
              {/each}
              {#if col.entries.length === 0}
                <div class="text-tprimary-500 italic p-4">Nothing has been written for this collection yet.</div>
              {/if}
            {:else if layout === 'picker'}
              {#key col.id}
                <PickerLayout collection={col} />
              {/key}
            {:else if layout === 'tabs'}
              {#key col.id}
                <TabsLayout collection={col} />
              {/key}
            {/if}
          </div>
        </section>
      {:else if loadFailed}
        <div class="flex items-center justify-center h-64">
          <div class="text-tprimary-500 italic">The Codex could not load. Check the console for details.</div>
        </div>
      {:else}
        <div class="flex flex-col items-center justify-center h-64 gap-4">
          <i class="mdi mdi-book-open-page-variant text-4xl text-tprimary-700"></i>
          <div class="text-tprimary-500 italic">No Codex collection lives at this address.</div>
          <button
            onclick={() => goto(resolve('/codex'))}
            class="px-4 py-2 rounded-lg border border-tprimary-900/40 bg-background-800/60 text-tprimary-300 font-cinzel uppercase tracking-wider text-sm hover:bg-background-700/60 transition-colors cursor-pointer"
          >
            Back to the Codex
          </button>
        </div>
      {/if}
    </div>

    {#if scrollElement}
      <ScrollIndicator {scrollElement} direction="down" />
    {/if}
  </main>
</div>

<style>
  .fade-background-up {
    background: linear-gradient(to top, var(--color-background-900), transparent 100%);
    border-radius: 20px;
  }
</style>
